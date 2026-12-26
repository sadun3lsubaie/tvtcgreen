<?php
declare(strict_types=1);

namespace App\Core;

final class Request
{
    public static function method(): string
    {
        $m = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        return $m === 'HEAD' ? 'GET' : $m;
    }

    /** The folder in which the app is installed. Example: "/fatoom". */
    public static function basePath(): string
    {
        $dir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/index.php'));
        return $dir === '/' || $dir === '.' ? '' : rtrim($dir, '/');
    }

    public static function path(): string
    {
        $path = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
        $base = self::basePath();
        if ($base !== '' && str_starts_with($path, $base)) {
            $path = substr($path, strlen($base));
        }
        $path = '/' . trim($path, '/');
        return $path === '/index.php' ? '/' : $path;
    }

    public static function isHttps(): bool
    {
        if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
            return true;
        }
        return config('security.trust_proxy') && strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    }

    public static function ip(): string
    {
        if (config('security.trust_proxy') && !empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            // The last entry is the one that our own proxy added.
            $parts = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
            $ip = trim(end($parts));
            if (filter_var($ip, FILTER_VALIDATE_IP)) {
                return $ip;
            }
        }
        return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    }

    public static function isApi(): bool
    {
        return str_starts_with(self::path(), '/api/') || str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');
    }

    /** A trimmed string from POST. Arrays and invalid UTF-8 become an empty string. */
    public static function str(string $key, int $max = 1000): string
    {
        return self::clean($_POST[$key] ?? '', $max);
    }

    public static function clean(mixed $value, int $max): string
    {
        if (!is_string($value) || !mb_check_encoding($value, 'UTF-8')) {
            return '';
        }
        $value = str_replace(["\r\n", "\r"], "\n", $value);
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $value);
        return mb_substr(trim($value), 0, $max);
    }

    public static function int(string $key): int
    {
        $v = $_POST[$key] ?? 0;
        return is_scalar($v) ? (int) $v : 0;
    }

    public static function bool(string $key): bool
    {
        return !empty($_POST[$key]);
    }

    public static function arr(string $key): array
    {
        return is_array($_POST[$key] ?? null) ? $_POST[$key] : [];
    }

    public static function query(string $key, string $default = ''): string
    {
        return is_string($_GET[$key] ?? null) ? $_GET[$key] : $default;
    }
}
