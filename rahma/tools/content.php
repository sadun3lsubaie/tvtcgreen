<?php
declare(strict_types=1);

/**
 * Locks the words, so the repository can keep them and nobody can read them.
 * KEY="long key" php tools/content.php lock     database/content.json -> database/content.enc
 * KEY="long key" php tools/content.php unlock   database/content.enc  -> database/content.json
 */
if (PHP_SAPI !== 'cli') {
    exit;
}
$open = dirname(__DIR__) . '/database/content.json';
$locked = dirname(__DIR__) . '/database/content.enc';
$pass = (string) getenv('KEY');
if (strlen($pass) < 20 || !in_array($argv[1] ?? '', ['lock', 'unlock'], true)) {
    fwrite(STDERR, "Set KEY (20 characters or more), then: php tools/content.php lock|unlock\n");
    exit(1);
}
$key = static fn (string $salt): string => hash_pbkdf2('sha256', $pass, $salt, 600000, 32, true);
if ($argv[1] === 'lock') {
    $salt = random_bytes(16);
    $iv = random_bytes(12);
    $data = openssl_encrypt((string) file_get_contents($open), 'aes-256-gcm', $key($salt), OPENSSL_RAW_DATA, $iv, $tag);
    file_put_contents($locked, base64_encode($salt . $iv . $tag . $data));
} else {
    $raw = base64_decode((string) file_get_contents($locked));
    $text = openssl_decrypt(substr($raw, 44), 'aes-256-gcm', $key(substr($raw, 0, 16)), OPENSSL_RAW_DATA, substr($raw, 16, 12), substr($raw, 28, 16));
    if ($text === false) {
        fwrite(STDERR, "The key is wrong.\n");
        exit(1);
    }
    file_put_contents($open, $text);
}
echo "done\n";
