<?php
declare(strict_types=1);

namespace App\Core;

/** Small .env reader. Real environment variables win over the file. */
final class Env
{
    private static array $values = [];

    public static function load(string $file): void
    {
        self::$values = [];
        if (!is_file($file)) {
            return;
        }
        foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
            if (!preg_match('/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/', $line, $m)) {
                continue;
            }
            $value = $m[2];
            if (strlen($value) >= 2 && $value[0] === '"' && str_ends_with($value, '"')) {
                $value = stripcslashes(substr($value, 1, -1));
            }
            self::$values[$m[1]] = $value;
        }
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        $real = getenv($key);
        if ($real !== false) {
            return $real;
        }
        return self::$values[$key] ?? $default;
    }

    public static function bool(string $key): bool
    {
        return filter_var(self::get($key, 'false'), FILTER_VALIDATE_BOOL);
    }

    public static function quote(string $value): string
    {
        return '"' . addcslashes($value, "\\\"\n\r\0") . '"';
    }
}
