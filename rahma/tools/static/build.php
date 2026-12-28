<?php
declare(strict_types=1);

/**
 * Makes the version without a server (for example for Netlify) from this installation.
 * PASS="her password" OUT=/empty/folder php tools/static/build.php
 * All words, the photo, the voice and the music go in one locked file: AES-256-GCM, PBKDF2 with 600000 rounds.
 * The password is not saved in any file.
 */
if (PHP_SAPI !== 'cli') {
    exit;
}
$root = dirname(__DIR__, 2);
require $root . '/app/bootstrap.php';

use App\Core\Database as DB;
use App\Models\Environment;
use App\Models\Settings;
use App\Services\MediaStore;
use App\Services\RichText;

$stop = static function (string $m): never {
    fwrite(STDERR, "$m\n");
    exit(1);
};
$pass = trim((string) getenv('PASS'));
$out = rtrim((string) getenv('OUT'), '/');
mb_strlen($pass) >= 8 || $stop('PASS: 8 characters or more.');
$out !== '' || $stop('OUT: the folder for the new files.');
is_dir($out) && count(scandir($out)) > 2 && $stop("$out is not empty.");

$copy = static function (string $from, string $to) use (&$copy): void {
    if (is_dir($from)) {
        is_dir($to) || mkdir($to, 0755, true);
        foreach (array_diff(scandir($from), ['.', '..', '.htaccess', 'admin.css']) as $f) {
            $copy("$from/$f", "$to/$f");
        }
        return;
    }
    copy($from, $to);
};
foreach (['css', 'fonts', 'images', 'world'] as $d) {
    $copy("$root/public/assets/$d", "$out/$d");
}

$inside = static function (?int $id): ?string {
    $m = $id ? DB::one('SELECT * FROM media WHERE id=?', [$id]) : null;
    return $m ? 'data:' . $m['mime'] . ';base64,' . base64_encode((string) file_get_contents(MediaStore::dir($m['kind']) . '/' . $m['storage_name'])) : null;
};
$s = Settings::all();
$places = [];
$slugs = array_column(DB::all('SELECT id, slug FROM locations'), 'slug', 'id');
foreach (DB::all('SELECT * FROM locations WHERE is_enabled=1 ORDER BY travel_at') as $l) {
    $words = array_map(static fn ($m) => ['h' => $m['title'], 't' => $m['body'], 'as' => $m['presentation'], 'after' => (int) $m['unlock_after']], DB::all('SELECT * FROM romantic_messages WHERE location_id=? AND is_active=1 ORDER BY sort_order, id', [$l['id']]));
    if ($words) {
        $places[$l['environment_id']][] = ['slug' => $l['slug'], 'name' => $l['name'], 'type' => $l['object_type'], 'at' => (int) $l['travel_at'], 'x' => (int) $l['pos_x'], 'y' => (int) $l['pos_y'], 'messages' => $words];
    }
}
$letter = DB::one('SELECT * FROM letters WHERE id=1');
$audio = [];
foreach (DB::all('SELECT t.*, e.slug FROM audio_tracks t LEFT JOIN environments e ON e.id=t.environment_id') as $t) {
    $audio[$t['slug'] ?? 'all'] = ['url' => $inside((int) $t['media_id']), 'volume' => (int) $t['volume'] / 100];
}
$world = [
    'settings' => ['opening' => Settings::lines($s['opening'])] + array_intersect_key($s, array_flip(['name_ar', 'name_en', 'start_button', 'motion', 'quality', 'sound'])),
    'wishes' => Settings::lines($s['wishes']),
    'audio' => (object) $audio,
    'letter' => ['title' => $letter['title'], 'html' => RichText::render($letter['body']), 'signature' => $letter['signature'], 'hidden' => $letter['hidden_message'], 'photo' => $inside((int) $letter['photo_media_id']), 'voice' => $inside((int) $letter['voice_media_id'])],
    'environments' => array_map(static fn ($e) => ['slug' => $e['slug'], 'kind' => $e['kind'], 'title' => $e['title'], 'welcome' => $e['welcome'], 'description' => $e['description'], 'whispers' => Settings::lines($e['whispers']), 'locations' => $places[$e['id']] ?? [],
        'rule' => match ($e['rule']) { 'count' => ['count' => (int) $e['needed']], 'location' => ['location' => $slugs[$e['rule_location_id']] ?? ''], default => null }], Environment::enabled()),
];
$salt = random_bytes(16);
$iv = random_bytes(12);
$key = hash_pbkdf2('sha256', $pass, $salt, 600000, 32, true);
$data = openssl_encrypt(json_encode($world, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
file_put_contents("$out/world.json", json_encode(['salt' => base64_encode($salt), 'iv' => base64_encode($iv), 'rounds' => 600000, 'data' => base64_encode($data . $tag)]));

file_put_contents("$out/css/theme.css", ':root{' . implode('', array_map(static fn ($c) => "--$c:{$s["color_$c"]};", ['night', 'pearl', 'rose', 'gold'])) . ($s['font'] === 'plex' ? '--voice:"IBM Plex Sans Arabic",sans-serif' : '') . '}');
$v = substr(hash_file('sha256', "$out/world/main.js") . hash_file('sha256', "$out/css/world.css"), 0, 8);
$h = static fn (string $x) => htmlspecialchars($x, ENT_QUOTES);
file_put_contents("$out/index.html", <<<HTML
<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="format-detection" content="telephone=no"><meta name="theme-color" content="{$h($s['color_night'])}">
<title>{$h($s['site_title'])}</title><meta property="og:title" content="{$h($s['site_title'])}">
<link rel="icon" type="image/svg+xml" href="images/icon.svg"><link rel="apple-touch-icon" href="images/icon-180.png">
<link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/world.css?v=$v"><link rel="stylesheet" href="css/theme.css"></head>
<body><form id="gate"><h1>{$h($s['gate_line'])}</h1><p dir="auto">{$h($s['gate_support'])}</p><label for="pass">كلمة السر</label>
<input id="pass" type="password" required maxlength="200" autocomplete="current-password" autocapitalize="off" dir="ltr" aria-describedby="wrong"><button class="pill">ادخلي</button><p id="wrong" role="alert"></p></form>
<noscript><p class="plain">فعّلي JavaScript في المتصفح عشان يفتح العالم.</p></noscript>
<script type="application/json" id="config">{"base":"","csrf":"","locked":"world.json"}</script><script type="module" src="world/main.js?v=$v"></script></body></html>
HTML);
file_put_contents("$out/robots.txt", "User-agent: *\nDisallow: /\n");
file_put_contents("$out/_headers", <<<'TXT'
/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'

TXT);
$n = array_sum(array_map(static fn ($e) => array_sum(array_map(static fn ($l) => count($l['messages']), $e['locations'])), $world['environments']));
echo count($world['environments']), " places, $n messages, ", round(filesize("$out/world.json") / 1024), " KB locked\n";
