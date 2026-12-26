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
        if (DB::value('SELECT 1 FROM gallery WHERE media_id=?', [$id])) {
            $u[] = 'المعرض';
        }
        if (DB::value('SELECT 1 FROM letters WHERE photo_media_id=? OR audio_media_id=?', [$id, $id])) {
            $u[] = 'الرسالة';
        }
        if (DB::value('SELECT 1 FROM surprise_settings WHERE photo_media_id=? OR audio_media_id=?', [$id, $id])) {
            $u[] = 'المفاجأة';
        }
        if (Settings::get('music_media_id') === (string) $id) {
            $u[] = 'الموسيقى';
        }
        foreach (['birthday_audio_id' => 'يوم الميلاد', 'newyear_audio_id' => 'السنة الجديدة'] as $setting => $place) {
            if (Settings::get($setting) === (string) $id) {
                $u[] = $place;
            }
        }
        return $u;
    }

    /** The visitor can open only files that a visible section uses now. */
    public static function visitorMayOpen(array $m): bool
    {
        $id = (int) $m['id'];
        if (Section::isEnabled('gallery') && DB::value('SELECT 1 FROM gallery WHERE media_id=? AND is_active=1', [$id])) {
            return true;
        }
        if (Section::isEnabled('letter') && DB::value('SELECT 1 FROM letters WHERE photo_media_id=? OR audio_media_id=?', [$id, $id])) {
            return true;
        }
        foreach (['birthday' => 'birthday_audio_id', 'newyear' => 'newyear_audio_id'] as $slug => $setting) {
            if (Settings::get($setting) === (string) $id && Section::isEnabled($slug)) {
                return true;
            }
        }
        if (Settings::get('music_mode') === 'upload' && Settings::get('music_media_id') === (string) $id) {
            return true;
        }
        if (DB::value('SELECT 1 FROM surprise_settings WHERE photo_media_id=? OR audio_media_id=?', [$id, $id])) {
            $state = Surprise::state();
            return $state['enabled'] && $state['unlocked'];
        }
        return false;
    }
}
