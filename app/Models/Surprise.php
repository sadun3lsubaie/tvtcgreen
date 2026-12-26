<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;
use App\Services\Auth;

final class Surprise
{
    public static function get(): array
    {
        return DB::one('SELECT * FROM surprise_settings WHERE id=1');
    }

    public static function hasContent(array $s): bool
    {
        return trim($s['message']) !== '' || $s['photo_media_id'] || $s['audio_media_id'];
    }

    /** @return array{enabled: bool, unlocked: bool, mode: string, visited: int, required: int, at: ?string} */
    public static function state(): array
    {
        $s = self::get();
        $visitor = Auth::visitor();
        $visited = $visitor ? count(Section::visited($visitor['id'])) : 0;
        // A disabled section can never block the surprise.
        $required = min((int) $s['required_sections'], count(Section::enabled()));
        $open = match ($s['unlock_mode']) {
            'always' => true,
            'date' => $s['unlock_at'] === null || utc_now() >= $s['unlock_at'],
            default => $visited >= $required,
        };
        return [
            'enabled' => (bool) $s['is_enabled'] && (self::hasContent($s) || Auth::isPreview()),
            'unlocked' => $open || Auth::isPreview(),
            'mode' => $s['unlock_mode'],
            'visited' => $visited,
            'required' => $required,
            'at' => $s['unlock_mode'] === 'date' ? local_time($s['unlock_at']) : null,
        ];
    }
}
