<?php
declare(strict_types=1);

use App\Core\Request;
use App\Core\Session;

function config(string $key): mixed
{
    static $cache = [];
    [$file, $item] = explode('.', $key . '.', 3);
    $cache[$file] ??= require BASE_PATH . "/config/$file.php";
    return $item === '' ? $cache[$file] : ($cache[$file][$item] ?? null);
}

function e(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function url(string $path = '/'): string
{
    $base = config('app.url') ?: Request::basePath();
    return $base . '/' . ltrim($path, '/');
}

function asset(string $path): string
{
    $file = BASE_PATH . '/public/assets/' . $path;
    return Request::basePath() . '/' . ASSET_PREFIX . 'assets/' . $path . (is_file($file) ? '?v=' . filemtime($file) : '');
}

function csrf_field(): string
{
    return '<input type="hidden" name="_csrf" value="' . e(Session::csrf()) . '">';
}

/** UTC database time to a readable Riyadh time. */
function local_time(?string $utc, string $format = 'Y/m/d H:i'): string
{
    if (!$utc) {
        return '';
    }
    return (new DateTimeImmutable($utc, new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('Asia/Riyadh'))->format($format);
}

function utc_now(): string
{
    return gmdate('Y-m-d H:i:s');
}

function human_size(int $bytes): string
{
    return $bytes >= 1048576 ? round($bytes / 1048576, 1) . ' MB' : max(1, (int) round($bytes / 1024)) . ' KB';
}

function locale(): string
{
    return ($_COOKIE['fatoom_lang'] ?? '') === 'en' ? 'en' : 'ar';
}

/** Interface text for the public experience. */
function t(string $key, array $vars = []): string
{
    static $lang = [];
    $l = locale();
    $lang[$l] ??= require BASE_PATH . "/app/Lang/$l.php";
    $text = $lang[$l][$key] ?? $key;
    foreach ($vars as $k => $v) {
        $text = str_replace('{' . $k . '}', (string) $v, $text);
    }
    return $text;
}
