<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Settings
{
    public const COLORS = ['color_night' => '#1a1030', 'color_pearl' => '#fff1e6', 'color_rose' => '#ffb3b0', 'color_gold' => '#ffd9a0'];
    public const DEFAULTS = self::COLORS + [
        'site_title' => 'رحمة ♡',
        'name_ar' => 'رحمة',
        'name_en' => 'RAHMA',
        'gate_line' => 'رحمة… أنتِ أجمل من أن يحتويكِ عالم واحد.',
        'gate_support' => 'RAHMA. A Universe Written for You.',
        // One line for each step of the opening.
        'opening' => "رحمة…\nهناك عالم صغير، لم يعرف أحد بوجوده…\nإلى أن أصبحتِ أنتِ حكايته.",
        'start_button' => 'ابدئي رحلتك ♡',
        'wishes' => '',
        'motion' => 'full',
        'quality' => 'auto',
        'sound' => 'on',
        'font' => 'ruqaa',
    ];

    private static ?array $cache = null;

    public static function all(): array
    {
        if (self::$cache === null) {
            $rows = DB::all('SELECT setting_key, setting_value FROM site_settings');
            self::$cache = array_intersect_key(array_column($rows, 'setting_value', 'setting_key'), self::DEFAULTS) + self::DEFAULTS;
        }
        return self::$cache;
    }

    public static function get(string $key): string
    {
        return self::all()[$key];
    }

    /** One text for each line. Empty lines are left out. @return list<string> */
    public static function lines(string $text): array
    {
        return array_values(array_filter(array_map('trim', explode("\n", $text)), static fn ($l) => $l !== ''));
    }

    public static function save(array $values): void
    {
        DB::transaction(static function () use ($values): void {
            foreach (array_intersect_key($values, self::DEFAULTS) as $k => $v) {
                DB::run('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)', [$k, (string) $v]);
            }
        });
        self::$cache = null;
    }
}
