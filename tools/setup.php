<?php
declare(strict_types=1);
/**
 * Upload this file and fatoom.zip to the empty web folder (htdocs), then open /setup.php.
 * It unpacks the site next to itself, makes the installation key, and deletes itself and the zip.
 * It needs only zlib, so it also works where ZipArchive is not available.
 */
ini_set('display_errors', '0');
@set_time_limit(120);
$root = __DIR__;
$zip = $root . '/fatoom.zip';

function page(string $title, string $html)
{
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    echo '<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>FATOOM</title>'
        . '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#171329;color:#FFF8F1;font:1.1rem/1.9 system-ui,sans-serif}main{max-width:26rem;padding:2rem 1.25rem;text-align:center}a{display:inline-block;margin-top:1rem;padding:.7rem 1.75rem;border-radius:99px;background:#D9B979;color:#171329;font-weight:600;text-decoration:none}code{display:block;margin:.75rem 0;padding:.75rem;border:1px solid #D9B979;border-radius:.75rem;direction:ltr;word-break:break-all;user-select:all;-webkit-user-select:all}</style>'
        . "<main><h1>$title</h1>$html</main></html>";
    exit;
}
if (PHP_VERSION_ID < 80200) {
    page('إصدار PHP قديم', '<p>الموقع يحتاج PHP 8.2 أو أحدث. الموجود الآن: ' . PHP_VERSION . '. غيّره من لوحة الاستضافة، ثم حدّث الصفحة.</p>');
}
if (is_file("$root/storage/private/installed.lock")) {
    page('الموقع مثبّت', '<p>ما تغيّر شيء. احذف <b>setup.php</b> من مدير الملفات.</p>');
}
$data = is_file($zip) ? (string) file_get_contents($zip) : '';
$end = strrpos($data, "PK\x05\x06");
if ($end === false) {
    page('ملف fatoom.zip ناقص', '<p>ارفع <b>fatoom.zip</b> كاملًا في نفس مجلد <b>setup.php</b>، ثم حدّث الصفحة.</p>');
}
['n' => $count, 'at' => $at] = unpack('vn/Vsize/Vat', $data, $end + 10);
$written = 0;
for ($i = 0; $i < $count; $i++) {
    $h = unpack('vmethod/x4/Vcrc/Vpacked/Vsize/vname/vextra/vcomment/x8/Voffset', $data, $at + 10);
    $name = substr($data, $at + 46, $h['name']);
    $at += 46 + $h['name'] + $h['extra'] + $h['comment'];
    if ($name === '' || $name[0] === '/' || str_contains($name, '..') || str_contains($name, '\\')) {
        page('ملف غير متوقع', '<p>fatoom.zip فيه اسم ملف غير صالح.</p>');
    }
    $local = unpack('vname/vextra', $data, $h['offset'] + 26);
    $raw = substr($data, $h['offset'] + 30 + $local['name'] + $local['extra'], $h['packed']);
    $body = $h['method'] === 8 ? gzinflate($raw) : $raw;
    if ($body === false || strlen($body) !== $h['size'] || crc32($body) !== $h['crc']) {
        page('الملف تالف', '<p>fatoom.zip ما انرفع كاملًا. ارفعه مرة ثانية، ثم حدّث الصفحة.</p>');
    }
    is_dir(dirname("$root/$name")) || mkdir(dirname("$root/$name"), 0755, true);
    if (@file_put_contents("$root/$name", $body) !== strlen($body)) {
        page('تعذّرت الكتابة', '<p>ما قدرت أكتب الملف ' . htmlspecialchars($name) . '. تأكد من المساحة، ثم حدّث الصفحة.</p>');
    }
    $written++;
}
$key = bin2hex(random_bytes(16));
file_put_contents("$root/storage/private/install-key.txt", $key);
@chmod("$root/storage/private/install-key.txt", 0600);
@unlink($zip);
@unlink(__FILE__);
page('الملفات جاهزة', "<p>فكّيت $written ملف. انسخ مفتاح التثبيت، وألصقه في الصفحة الجاية:</p><code>$key</code><a href=\"install\">كمّل التثبيت</a>");
