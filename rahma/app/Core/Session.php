<?php
declare(strict_types=1);

namespace App\Core;

final class Session
{
    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $dir = config('app.storage') . '/private/sessions';
        if (!is_dir($dir)) {
            @mkdir($dir, 0700, true);
        }
        if (is_dir($dir) && is_writable($dir)) {
            session_save_path($dir);
            ini_set('session.gc_probability', '1');
            ini_set('session.gc_divisor', '100');
        }
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.gc_maxlifetime', (string) config('security.visitor_idle'));
        session_name(config('security.session_name'));
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => Request::basePath() . '/',
            'secure' => Request::isHttps() || config('security.force_secure_cookies'),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        return $_SESSION[$key] ?? $default;
    }

    public static function set(string $key, mixed $value): void
    {
        $_SESSION[$key] = $value;
    }

    public static function forget(string ...$keys): void
    {
        foreach ($keys as $k) {
            unset($_SESSION[$k]);
        }
    }

    public static function regenerate(): void
    {
        session_regenerate_id(true);
        unset($_SESSION['csrf']);
    }

    public static function csrf(): string
    {
        return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    }

    public static function flash(string $type, string $message): void
    {
        $_SESSION['flash'][] = [$type, $message];
    }

    public static function takeFlash(): array
    {
        if (isset($_SERVER['HTTP_X_UPLOAD'])) {
            return []; // the upload script loads the page once more, and shows the message then
        }
        $f = $_SESSION['flash'] ?? [];
        unset($_SESSION['flash']);
        return $f;
    }
}
