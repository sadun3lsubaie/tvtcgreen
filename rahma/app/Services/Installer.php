<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database as DB;
use App\Core\Env;
use App\Core\HttpException;
use App\Core\Request;

final class Installer
{
    public static function lockFile(): string
    {
        return config('app.storage') . '/private/installed.lock';
    }

    public static function isInstalled(): bool
    {
        return is_file(self::lockFile());
    }

    /** @return array<string, array{0: bool, 1: string}> */
    public static function requirements(): array
    {
        $s = config('app.storage');
        $w = is_writable("$s/private") && is_writable("$s/images") && is_writable("$s/audio");
        return [
            'PHP 8.2 أو أحدث' => [PHP_VERSION_ID >= 80200, PHP_VERSION],
            'إضافة pdo_mysql' => [extension_loaded('pdo_mysql'), 'فعّل extension=pdo_mysql في php.ini'],
            'إضافة mbstring' => [extension_loaded('mbstring'), 'فعّل extension=mbstring في php.ini'],
            'إضافة fileinfo' => [extension_loaded('fileinfo'), 'فعّل extension=fileinfo في php.ini'],
            'إضافة GD (للصور)' => [extension_loaded('gd') && function_exists('imagecreatefromwebp'), 'فعّل extension=gd في php.ini ثم أعد تشغيل Apache'],
            'مجلد storage قابل للكتابة' => [$w, 'أعط Apache صلاحية الكتابة على storage'],
        ];
    }

    /**
     * On the same computer the installer opens directly. From another address it needs the key
     * in storage/private/install-key.txt, so a stranger cannot claim a new installation.
     */
    public static function needsKey(): bool
    {
        $local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
        $proxied = isset($_SERVER['HTTP_X_FORWARDED_FOR']) || isset($_SERVER['HTTP_FORWARDED']) || isset($_SERVER['HTTP_X_REAL_IP']);
        return !$local || $proxied;
    }

    public static function key(): string
    {
        $file = config('app.storage') . '/private/install-key.txt';
        if (!is_file($file)) {
            file_put_contents($file, bin2hex(random_bytes(16)));
            @chmod($file, 0600);
        }
        return trim((string) file_get_contents($file));
    }

    /** @param array{host:string,port:int,name:string,user:string,pass:string} $db */
    public static function install(array $db, string $admin, string $adminPass, string $accessPass): void
    {
        if (self::isInstalled()) {
            throw new HttpException(404);
        }
        foreach (self::requirements() as $label => [$ok, $hint]) {
            if (!$ok) {
                throw new HttpException(422, "المتطلب ناقص: $label. $hint");
            }
        }
        if (!preg_match('/^[A-Za-z0-9_]{1,64}$/D', $db['name'])) {
            throw new HttpException(422, 'اسم قاعدة البيانات: حروف إنجليزية وأرقام و _ فقط.');
        }
        if (!preg_match('/^[A-Za-z0-9.\-]{1,190}$/D', $db['host'])) {
            throw new HttpException(422, 'عنوان خادم قاعدة البيانات غير صالح.');
        }
        if (!preg_match('/^[A-Za-z0-9_.\-]{3,40}$/D', $admin)) {
            throw new HttpException(422, 'اسم المشرف: من 3 إلى 40 حرفًا إنجليزيًا أو رقمًا.');
        }
        if ($err = Auth::passwordError($adminPass, config('security.min_admin_password'))) {
            throw new HttpException(422, "المشرف: $err");
        }
        if ($err = Auth::passwordError($accessPass, config('security.min_access_password'))) {
            throw new HttpException(422, "دخول رحمة: $err");
        }
        if ($adminPass === $accessPass) {
            throw new HttpException(422, 'استخدم كلمة مرور للمشرف مختلفة عن كلمة مرور رحمة.');
        }

        try {
            try {
                $pdo = DB::connect($db);
            } catch (\PDOException $e) {
                if ((int) $e->getCode() !== 1049) { // 1049: the database does not exist
                    throw $e;
                }
                DB::connect($db, false)->exec("CREATE DATABASE `{$db['name']}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                $pdo = DB::connect($db);
            }
        } catch (\PDOException $e) {
            error_log('[rahma] install: ' . $e->getMessage());
            throw new HttpException(422, 'تعذّر الاتصال بقاعدة البيانات. تأكد أن MySQL يعمل، وأن البيانات صحيحة.');
        }
        if ($pdo->query('SHOW TABLES')->fetch()) {
            throw new HttpException(422, "قاعدة البيانات {$db['name']} فيها جداول. استخدم قاعدة فارغة أو اسمًا آخر.");
        }

        DB::use($pdo);
        try {
            self::runFile($pdo, BASE_PATH . '/database/schema.sql');
            self::runFile($pdo, BASE_PATH . '/database/seed.sql');
            $words = BASE_PATH . '/database/content.json';
            \App\Models\World::import(json_decode((string) file_get_contents(is_file($words) ? $words : BASE_PATH . '/database/content.example.json'), true, 32, JSON_THROW_ON_ERROR));
            DB::insert('users', ['role' => 'admin', 'username' => $admin, 'password_hash' => password_hash($adminPass, PASSWORD_DEFAULT)]);
            DB::insert('users', ['role' => 'visitor', 'username' => '@visitor', 'password_hash' => password_hash($accessPass, PASSWORD_DEFAULT)]);
            self::writeEnv($db);
            if (file_put_contents(self::lockFile(), date('c')) === false) {
                throw new \RuntimeException('Cannot write the lock file');
            }
        } catch (\Throwable $e) {
            // The database was empty before. Leave it empty, so the user can try again.
            $pdo->exec('SET FOREIGN_KEY_CHECKS=0');
            foreach ($pdo->query('SHOW TABLES')->fetchAll(\PDO::FETCH_COLUMN) as $t) {
                $pdo->exec("DROP TABLE `$t`");
            }
            $pdo->exec('SET FOREIGN_KEY_CHECKS=1');
            throw $e;
        }
        @unlink(config('app.storage') . '/private/install-key.txt');
    }

    private static function runFile(\PDO $pdo, string $file): void
    {
        $sql = preg_replace('/^\s*--.*$/m', '', (string) file_get_contents($file));
        foreach (preg_split('/;\s*(?:\n|$)/', $sql) ?: [] as $statement) {
            if (trim($statement) !== '') {
                $pdo->exec($statement);
            }
        }
    }

    private static function writeEnv(array $db): void
    {
        $lines = [
            'APP_ENV=production', 'APP_DEBUG=false', 'APP_URL=' . Env::get('APP_URL', ''),
            'TRUST_PROXY=' . (Env::bool('TRUST_PROXY') ? 'true' : 'false'),
            'FORCE_SECURE_COOKIES=' . (Env::bool('FORCE_SECURE_COOKIES') ? 'true' : 'false'),
            '', 'DB_HOST=' . $db['host'], 'DB_PORT=' . $db['port'], 'DB_NAME=' . $db['name'],
            'DB_USER=' . Env::quote($db['user']), 'DB_PASS=' . Env::quote($db['pass']), '',
            'STORAGE_PATH=' . Env::quote((string) Env::get('STORAGE_PATH', '')),
        ];
        if (@file_put_contents(BASE_PATH . '/.env', implode("\n", $lines) . "\n") === false) {
            throw new HttpException(422, 'تعذّر حفظ ملف .env. أعط Apache صلاحية الكتابة على مجلد المشروع مؤقتًا.');
        }
        @chmod(BASE_PATH . '/.env', 0600);
    }
}
