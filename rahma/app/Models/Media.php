<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Media
{
    public static function byKey(string $key): ?array
    {
        return DB::one('SELECT * FROM media WHERE public_id=?', [$key]);
    }

    public static function key(mixed $id): ?string
    {
        return $id ? DB::value('SELECT public_id FROM media WHERE id=?', [(int) $id]) : null;
    }

    public static function ofKind(string $kind): array
    {
        return DB::all('SELECT * FROM media WHERE kind=? ORDER BY id DESC', [$kind]);
    }

    /** Returns the id only when it exists and has the correct kind. */
    public static function validId(int $id, string $kind): ?int
    {
        return $id && DB::value('SELECT 1 FROM media WHERE id=? AND kind=?', [$id, $kind]) ? $id : null;
    }

    /** Where a file is in use. The administrator sees this before a deletion. */
    public static function usage(int $id): array
    {
        $u = [];
        if (DB::value('SELECT 1 FROM letters WHERE photo_media_id=? OR voice_media_id=?', [$id, $id])) {
            $u[] = 'الرسالة الأخيرة';
        }
        if (DB::value('SELECT 1 FROM audio_tracks WHERE media_id=?', [$id])) {
            $u[] = 'أصوات العالم';
        }
        return $u;
    }

    /** The visitor can open only files that the world uses now. */
    public static function visitorMayOpen(array $m): bool
    {
        $id = (int) $m['id'];
        if (DB::value('SELECT 1 FROM audio_tracks WHERE media_id=?', [$id])) {
            return true;
        }
        return DB::value('SELECT 1 FROM letters WHERE photo_media_id=? OR voice_media_id=?', [$id, $id]) && World::letterOpen();
    }
}
