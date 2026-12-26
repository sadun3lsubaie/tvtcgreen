<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Models\Gallery;
use App\Models\Settings;

/** Validates uploads, stores them with random names, and sends them back with access control. */
final class MediaStore
{
    private const IMAGES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

    /** extension => [detected types that are correct, type to send] */
    private const AUDIO = [
        'mp3' => [['audio/mpeg', 'audio/mp3'], 'audio/mpeg'],
        'm4a' => [['audio/mp4', 'audio/x-m4a', 'video/mp4', 'audio/m4a'], 'audio/mp4'],
        'aac' => [['audio/aac', 'audio/x-hx-aac-adts', 'audio/x-aac'], 'audio/aac'],
        'wav' => [['audio/wav', 'audio/x-wav', 'audio/vnd.wave'], 'audio/wav'],
    ];

    public static function dir(string $kind): string
    {
        return config('app.storage') . ($kind === 'image' ? '/images' : '/audio');
    }

    /** Converts the PHP array of a "multiple" file input to a list. */
    public static function files(string $field): array
    {
        $f = $_FILES[$field] ?? null;
        if (!$f) {
            return [];
        }
        $list = [];
        foreach ((array) $f['name'] as $i => $name) {
            $file = ['name' => $name, 'tmp_name' => ((array) $f['tmp_name'])[$i], 'error' => ((array) $f['error'])[$i], 'size' => ((array) $f['size'])[$i]];
            if ($file['error'] !== UPLOAD_ERR_NO_FILE && is_string($name)) {
                $list[] = $file;
            }
        }
        return $list;
    }

    public static function store(array $file, string $kind): int
    {
        if ($file['error'] !== UPLOAD_ERR_OK) {
            throw new HttpException(422, in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
                ? 'الملف أكبر من حد الخادم (' . ini_get('upload_max_filesize') . ').'
                : 'ما اكتمل رفع الملف. حاول مرة ثانية.');
        }
        if (!is_uploaded_file($file['tmp_name'])) {
            throw new HttpException(422, 'الملف غير صالح.');
        }
        if ($file['size'] > config("security.{$kind}_max_bytes")) {
            throw new HttpException(422, 'الملف كبير. الحد الأعلى ' . human_size(config("security.{$kind}_max_bytes")) . '.');
        }
        $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        $mime = (string) (new \finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $row = $kind === 'image' ? self::image($file, $ext, $mime) : self::audio($file, $ext, $mime);
        $title = mb_substr(preg_replace('/[\x00-\x1F]/', '', mb_scrub(pathinfo($file['name'], PATHINFO_FILENAME))), 0, 160);
        return DB::insert('media', $row + ['public_id' => bin2hex(random_bytes(16)), 'kind' => $kind, 'title' => $title]);
    }

    /** Adds a picture that is part of the project. The same checks and conversion apply as for an upload. */
    public static function import(string $path, string $title): int
    {
        $row = self::image(['tmp_name' => $path], 'jpg', (string) (new \finfo(FILEINFO_MIME_TYPE))->file($path));
        return DB::insert('media', $row + ['public_id' => bin2hex(random_bytes(16)), 'kind' => 'image', 'title' => mb_substr($title, 0, 160)]);
    }

    private static function image(array $file, string $ext, string $mime): array
    {
        if (in_array($mime, ['image/heic', 'image/heif'], true) || in_array($ext, ['heic', 'heif'], true)) {
            throw new HttpException(422, 'صيغة HEIC غير مدعومة. ارفع الصورة من سفاري على الآيفون (يحوّلها تلقائيًا)، أو احفظها JPG.');
        }
        if (!isset(self::IMAGES[$mime]) || !in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            throw new HttpException(422, 'الصيغة غير مسموحة. ارفع JPG أو PNG أو WebP.');
        }
        if (!extension_loaded('gd')) {
            throw new HttpException(422, 'إضافة GD غير مفعّلة في PHP. فعّل extension=gd في php.ini ثم أعد تشغيل Apache.');
        }
        $info = @getimagesize($file['tmp_name']);
        if (!$info || $info[0] < 1 || $info[1] < 1 || $info[0] * $info[1] > config('security.image_max_pixels')) {
            throw new HttpException(422, 'الصورة تالفة أو أبعادها أكبر من المسموح (50 ميجابكسل).');
        }
        @ini_set('memory_limit', '768M');
        @set_time_limit(120);
        $img = @imagecreatefromstring((string) file_get_contents($file['tmp_name']));
        if (!$img) {
            throw new HttpException(422, 'تعذّرت قراءة الصورة.');
        }
        // Re-encoding removes metadata such as the GPS position, and any hidden payload.
        $img = self::orient(self::fit($img, 2200), self::orientation($file['tmp_name'], $mime));
        $thumb = self::fit($img, 800);
        $base = bin2hex(random_bytes(16));
        $out = $mime === 'image/png' ? 'png' : 'jpg';
        $dir = self::dir('image');
        $ok = $out === 'png' ? self::png($img, "$dir/$base.png") : self::jpeg($img, "$dir/$base.jpg", 86);
        $ok = $ok && self::jpeg($thumb, "$dir/{$base}_t.jpg", 80);
        if (!$ok) {
            @unlink("$dir/$base.$out");
            throw new \RuntimeException('Cannot write to the image storage folder');
        }
        return [
            'storage_name' => "$base.$out", 'thumb_name' => "{$base}_t.jpg", 'mime' => $out === 'png' ? 'image/png' : 'image/jpeg',
            'size_bytes' => filesize("$dir/$base.$out"), 'width' => imagesx($img), 'height' => imagesy($img),
        ];
    }

    private static function orientation(string $path, string $mime): int
    {
        if ($mime !== 'image/jpeg' || !function_exists('exif_read_data')) {
            return 1;
        }
        try {
            $exif = @exif_read_data($path);
        } catch (\Throwable) {
            return 1;
        }
        return (int) ($exif['Orientation'] ?? 1);
    }

    private static function orient(\GdImage $img, int $o): \GdImage
    {
        if (in_array($o, [2, 4, 5, 7], true)) {
            imageflip($img, $o === 4 ? IMG_FLIP_VERTICAL : IMG_FLIP_HORIZONTAL);
        }
        $angle = [3 => 180, 5 => 90, 6 => -90, 7 => -90, 8 => 90][$o] ?? 0;
        return $angle ? imagerotate($img, $angle, 0) : $img;
    }

    private static function fit(\GdImage $img, int $max): \GdImage
    {
        $w = imagesx($img);
        $h = imagesy($img);
        $s = min(1, $max / max($w, $h));
        $nw = max(1, (int) round($w * $s));
        $nh = max(1, (int) round($h * $s));
        $new = imagecreatetruecolor($nw, $nh);
        imagealphablending($new, false);
        imagesavealpha($new, true);
        imagecopyresampled($new, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
        return $new;
    }

    private static function jpeg(\GdImage $img, string $path, int $quality): bool
    {
        $w = imagesx($img);
        $h = imagesy($img);
        $flat = imagecreatetruecolor($w, $h);
        imagefill($flat, 0, 0, imagecolorallocate($flat, 255, 248, 241));
        imagecopy($flat, $img, 0, 0, 0, 0, $w, $h);
        imageinterlace($flat, true);
        return imagejpeg($flat, $path, $quality);
    }

    private static function png(\GdImage $img, string $path): bool
    {
        imagesavealpha($img, true);
        return imagepng($img, $path, 7);
    }

    private static function audio(array $file, string $ext, string $mime): array
    {
        // Some MP3 files start with tags that finfo does not recognize.
        if ($ext === 'mp3' && $mime === 'application/octet-stream' && self::looksLikeMp3($file['tmp_name'])) {
            $mime = 'audio/mpeg';
        }
        if (!isset(self::AUDIO[$ext]) || !in_array($mime, self::AUDIO[$ext][0], true)) {
            throw new HttpException(422, 'الملف الصوتي غير مدعوم. ارفع M4A أو MP3 أو AAC أو WAV.');
        }
        $name = bin2hex(random_bytes(16)) . ".$ext";
        if (!move_uploaded_file($file['tmp_name'], self::dir('audio') . "/$name")) {
            throw new \RuntimeException('Cannot write to the audio storage folder');
        }
        return ['storage_name' => $name, 'mime' => self::AUDIO[$ext][1], 'size_bytes' => $file['size']];
    }

    private static function looksLikeMp3(string $path): bool
    {
        $head = (string) file_get_contents($path, false, null, 0, 3);
        return $head === 'ID3' || (strlen($head) > 1 && $head[0] === "\xFF" && (ord($head[1]) & 0xE6) === 0xE2);
    }

    /** Deletes the row first. The foreign keys clean the references. Then it deletes the files. */
    public static function delete(int $id): bool
    {
        $m = DB::one('SELECT * FROM media WHERE id=?', [$id]);
        if (!$m) {
            return false;
        }
        DB::run('DELETE FROM media WHERE id=?', [$id]);
        if (Settings::get('music_media_id') === (string) $id) {
            Settings::save(['music_media_id' => '', 'music_mode' => 'synth']);
        }
        Gallery::pruneCategories();
        foreach ([$m['storage_name'], $m['thumb_name']] as $name) {
            if ($name) {
                @unlink(self::dir($m['kind']) . '/' . basename($name));
            }
        }
        return true;
    }

    /** Sends a file. Safari needs byte ranges to play audio. */
    public static function send(array $m, bool $thumb): void
    {
        $isThumb = $thumb && $m['thumb_name'];
        $path = self::dir($m['kind']) . '/' . basename($isThumb ? $m['thumb_name'] : $m['storage_name']);
        if (!is_file($path)) {
            throw new HttpException(404);
        }
        session_write_close();
        $size = filesize($path);
        [$start, $end] = [0, $size - 1];
        header('Content-Type: ' . ($isThumb ? 'image/jpeg' : $m['mime']));
        header('Accept-Ranges: bytes');
        header('Content-Disposition: inline');
        header("Content-Security-Policy: default-src 'none'");
        // "no-cache": the browser asks again each time, so a logout takes effect.
        $etag = '"' . $m['public_id'] . ($isThumb ? 't' : '') . '"';
        header('Cache-Control: private, no-cache');
        header('ETag: ' . $etag);
        if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag && !isset($_SERVER['HTTP_RANGE'])) {
            http_response_code(304);
            return;
        }
        if (preg_match('/^bytes=(\d*)-(\d*)$/D', $_SERVER['HTTP_RANGE'] ?? '', $r) && ($r[1] !== '' || $r[2] !== '')) {
            if ($r[1] === '') {
                $start = max(0, $size - (int) $r[2]);
            } else {
                $start = (int) $r[1];
                $end = $r[2] === '' ? $end : min($end, (int) $r[2]);
            }
            if ($start > $end || $start >= $size) {
                http_response_code(416);
                header("Content-Range: bytes */$size");
                return;
            }
            http_response_code(206);
            header("Content-Range: bytes $start-$end/$size");
        }
        header('Content-Length: ' . ($end - $start + 1));
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'HEAD') {
            return;
        }
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        $h = fopen($path, 'rb');
        fseek($h, $start);
        for ($left = $end - $start + 1; $left > 0 && !feof($h) && !connection_aborted(); $left -= 65536) {
            echo fread($h, min(65536, $left));
            flush();
        }
        fclose($h);
    }
}
