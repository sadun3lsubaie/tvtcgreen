<?php
declare(strict_types=1);

/**
 * Command line installer. The browser installer is at /install.
 *
 * FATOOM_ADMIN_PASSWORD=... FATOOM_ACCESS_PASSWORD=... php install.php --admin=saad --db-user=root [--db-host= --db-port= --db-name= --db-pass=]
 *
 * Passwords come from environment variables or a prompt, so they do not stay in the shell history.
 */
if (PHP_SAPI !== 'cli') {
    header('Location: install');
    exit;
}
require __DIR__ . '/app/bootstrap.php';

use App\Core\HttpException;
use App\Services\Installer;

$o = getopt('', ['db-host:', 'db-port:', 'db-name:', 'db-user:', 'db-pass:', 'admin:']);
$ask = static function (string $env, string $label): string {
    $v = getenv($env);
    if ($v === false) {
        fwrite(STDOUT, "$label: ");
        $v = rtrim((string) fgets(STDIN), "\r\n");
    }
    return $v;
};
if (Installer::isInstalled()) {
    fwrite(STDERR, "Already installed. Delete storage/private/installed.lock and use an empty database to install again.\n");
    exit(1);
}
try {
    Installer::install([
        'host' => $o['db-host'] ?? '127.0.0.1', 'port' => (int) ($o['db-port'] ?? 3306),
        'name' => $o['db-name'] ?? 'fatoom_gift', 'user' => $o['db-user'] ?? 'root',
        'pass' => $o['db-pass'] ?? (getenv('FATOOM_DB_PASSWORD') ?: ''),
    ], $o['admin'] ?? 'admin', $ask('FATOOM_ADMIN_PASSWORD', 'Admin password'), $ask('FATOOM_ACCESS_PASSWORD', 'Fatoom access password'));
    echo "Installed.\n";
} catch (HttpException $e) {
    fwrite(STDERR, $e->getMessage() . "\n");
    exit(1);
}
