<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Section
{
    private static ?array $cache = null;

    public static function all(): array
    {
        return self::$cache ??= DB::all('SELECT * FROM sections ORDER BY sort_order, id');
    }

    public static function enabled(): array
    {
        return array_values(array_filter(self::all(), static fn ($s) => $s['is_enabled']));
    }

    public static function isEnabled(string $slug): bool
    {
        return in_array($slug, array_column(self::enabled(), 'slug'), true);
    }

    public static function title(array $s): string
    {
        return locale() === 'en' ? $s['title_en'] : $s['title_ar'];
    }

    public static function visit(int $userId, string $slug): void
    {
        DB::run('INSERT IGNORE INTO section_visits (user_id, section_id, first_visited_at) SELECT ?, id, ? FROM sections WHERE slug=? AND is_enabled=1', [$userId, utc_now(), $slug]);
    }

    /** @return string[] slugs of the enabled sections that she has opened */
    public static function visited(int $userId): array
    {
        return array_column(DB::all('SELECT s.slug FROM section_visits v JOIN sections s ON s.id=v.section_id WHERE v.user_id=? AND s.is_enabled=1', [$userId]), 'slug');
    }

    public static function resetVisits(): void
    {
        DB::run('DELETE FROM section_visits');
    }
}
