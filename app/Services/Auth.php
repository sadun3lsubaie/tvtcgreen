<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database as DB;
use App\Core\Request;
use App\Core\Session;

final class Auth
{
    /** A valid hash with an unknown password. It keeps the response time equal for unknown users. */
    private const DUMMY = '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';

    private static array $cache = [];

    public static function admin(): ?array
    {
        return self::current('admin');
    }

    public static function visitor(): ?array
    {
        return self::current('visitor');
    }

    /** The administrator sees the public pages without the visitor session. */
    public static function isPreview(): bool
    {
        return self::admin() !== null;
    }

    private static function current(string $role): ?array
    {
        if (array_key_exists($role, self::$cache)) {
            return self::$cache[$role];
        }
        $s = Session::get("auth_$role");
        $user = null;
        if (is_array($s) && $s['seen'] > time() - config("security.{$role}_idle")) {
            $row = DB::one('SELECT id, username, password_hash FROM users WHERE id=? AND role=?', [$s['id'], $role]);
            // A password change ends all older sessions.
            if ($row && hash_equals($s['mark'], self::mark($row['password_hash']))) {
                $user = ['id' => (int) $row['id'], 'username' => $row['username']];
                $s['seen'] = time();
                Session::set("auth_$role", $s);
            }
        }
        if ($s !== null && $user === null) {
            Session::forget("auth_$role");
        }
        return self::$cache[$role] = $user;
    }

    private static function mark(string $hash): string
    {
        return hash('sha256', $hash);
    }

    /** @return string 'ok', 'invalid' or 'locked' */
    public static function attempt(string $role, string $username, string $password): string
    {
        $ip = Request::ip();
        $since = gmdate('Y-m-d H:i:s', time() - config('security.throttle_window'));
        // The attempt is recorded as failed first, so parallel requests cannot avoid the limit.
        $log = DB::insert('login_logs', [
            'scope' => $role, 'ip' => $ip,
            'user_agent' => mb_substr(mb_scrub($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
            'success' => 0, 'created_at' => utc_now(),
        ]);
        $where = 'FROM login_logs WHERE scope=? AND success=0 AND created_at>=? AND id<=?';
        $byIp = (int) DB::value("SELECT COUNT(*) $where AND ip=?", [$role, $since, $log, $ip]);
        $all = (int) DB::value("SELECT COUNT(*) $where", [$role, $since, $log]);
        if ($byIp > config('security.throttle_per_ip') || $all > config('security.throttle_global')) {
            DB::run('DELETE FROM login_logs WHERE id=?', [$log]); // a blocked request does not extend the block
            return 'locked';
        }

        $user = $role === 'visitor'
            ? DB::one("SELECT * FROM users WHERE role='visitor' ORDER BY id LIMIT 1")
            : DB::one("SELECT * FROM users WHERE role='admin' AND username=?", [$username]);
        $ok = password_verify($password, $user['password_hash'] ?? self::DUMMY);
        if (!$user || !$ok) {
            return 'invalid';
        }

        DB::run('DELETE FROM login_logs WHERE scope=? AND ip=? AND success=0 AND id<>?', [$role, $ip, $log]);
        DB::update('login_logs', $log, ['success' => 1]);
        $data = ['last_login_at' => utc_now()];
        if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
            $user['password_hash'] = $data['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
        }
        DB::update('users', (int) $user['id'], $data);

        Session::regenerate();
        self::remember($role, (int) $user['id'], $user['password_hash']);
        return 'ok';
    }

    private static function remember(string $role, int $id, string $hash): void
    {
        Session::set("auth_$role", ['id' => $id, 'mark' => self::mark($hash), 'seen' => time()]);
        unset(self::$cache[$role]);
    }

    public static function logout(string $role): void
    {
        Session::forget("auth_$role");
        unset(self::$cache[$role]);
        Session::regenerate();
    }

    public static function checkAdminPassword(string $password): bool
    {
        $hash = DB::value('SELECT password_hash FROM users WHERE id=?', [self::admin()['id'] ?? 0]);
        return $hash !== null && password_verify($password, $hash);
    }

    public static function setPassword(string $role, string $password): void
    {
        $id = $role === 'admin' ? self::admin()['id'] : (int) DB::value("SELECT id FROM users WHERE role='visitor' ORDER BY id LIMIT 1");
        $hash = password_hash($password, PASSWORD_DEFAULT);
        DB::update('users', $id, ['password_hash' => $hash]);
        if ($role === 'admin') {
            Session::regenerate();
            self::remember('admin', $id, $hash);
        }
    }

    /** bcrypt uses only the first 72 bytes. A longer password is refused. */
    public static function passwordError(string $password, int $min): ?string
    {
        if (mb_strlen($password) < $min) {
            return "كلمة المرور قصيرة. الحد الأدنى $min أحرف.";
        }
        return strlen($password) > 72 ? 'كلمة المرور طويلة جدًا. الحد الأعلى 72 بايت.' : null;
    }
}
