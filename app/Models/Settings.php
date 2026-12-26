<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Settings
{
    public const DEFAULTS = [
        'site_title' => 'FATOOM ♡',
        'display_name' => 'فطوم',
        'tagline_ar' => 'العالم اللي انبنى لك وحدك',
        'tagline_en' => 'The World Made Only for You.',
        'gate_message_ar' => 'فطوم… فيه عالم صغير انبنى لك.',
        'gate_message_en' => 'Fatoom… a little world was built for you.',
        'gate_support_ar' => 'كل شيء هنا له سبب، وكل تفصيلة صُنعت عشانك.',
        'gate_support_en' => 'Everything here has a reason. Every detail was made for you.',
        'welcome_ar' => 'أهلًا فطوم، هذا العالم لك.',
        'welcome_en' => 'Welcome to your little universe.',
        'color_midnight' => '#171329',
        'color_plum' => '#30203F',
        'color_rose' => '#E7A7C1',
        'color_blush' => '#F5DCE8',
        'color_gold' => '#D9B979',
        'color_ivory' => '#FFF8F1',
        'color_lavender' => '#BDB0E7',
        'motion' => 'full',
        'music_mode' => 'synth',
        'music_media_id' => '',
        'birthday_date' => '',
        'birthday_name' => 'فطوم',
        'birthday_title' => 'كل عام وأنتِ أجمل حكاية.',
        'birthday_message' => '',
        'birthday_audio_id' => '',
        'birthday_cake_text' => 'فطوم',
        'birthday_candles' => '5',
        'birthday_confetti' => '1',
        'birthday_fireworks' => '1',
        'birthday_balloons' => '1',
        'countdown_target' => '2027-01-01 00:00',
        'newyear_label' => '2027',
        'newyear_title' => 'سنة جديدة، وأمنيات أجمل.',
        'newyear_wishes' => '',
        'newyear_final' => '',
        'newyear_audio_id' => '',
        'game_msg_low' => 'واضح إنك شاطرة… بس فيه مفاجآت لسه ما اكتشفتيها.',
        'game_msg_mid' => 'قربتي من الكمال، بس خلينا نشوف المحاولة الثانية.',
        'game_msg_high' => 'فزتي! تستاهلين المفاجأة.',
        'game_reward' => '',
        'reasons_final' => '',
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

    /** The English text when she uses English and the text exists. If not, the Arabic text. */
    public static function text(string $key): string
    {
        $en = locale() === 'en' ? self::get($key . '_en') : '';
        return $en !== '' ? $en : self::get($key . '_ar');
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
