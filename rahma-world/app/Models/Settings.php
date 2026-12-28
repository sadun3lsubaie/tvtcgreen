<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Settings
{
    public const DEFAULTS = [
        'site_title' => 'RAHMA ♡',
        'display_name' => 'رحمة',
        'tagline_ar' => 'سما كاملة، ومالها إلا اسم واحد',
        'tagline_en' => 'A whole sky with one name in it.',
        'gate_message_ar' => 'هذا الباب ما يفتح إلا لوحدة',
        'gate_message_en' => 'This door opens for one person only.',
        'gate_support_ar' => 'اسمها رحمة. اكتبي كلمتك، وخلي الباقي علي.',
        'gate_support_en' => 'Her name is Rahma. Type your word and come in.',
        'welcome_ar' => 'تأخرتي على سماك',
        'welcome_en' => 'Your sky was waiting for you.',
        'color_midnight' => '#16060F',
        'color_plum' => '#3A1025',
        'color_rose' => '#F07F9C',
        'color_blush' => '#FFDCE0',
        'color_gold' => '#EDBB7A',
        'color_ivory' => '#FFF6EF',
        'color_lavender' => '#F2A68F',
        'motion' => 'full',
        'music_mode' => 'synth',
        'music_media_id' => '',
        'birthday_date' => '',
        'birthday_name' => 'رحمة',
        'birthday_title' => 'كل عام وأنتِ أحلى ما في العام.',
        'birthday_message' => '',
        'birthday_cake_text' => 'رحمة',
        'birthday_candles' => '5',
        'birthday_confetti' => '1',
        'birthday_fireworks' => '1',
        'birthday_balloons' => '1',
        'birthday_balloon_lines' => "هذي البالونة كانت تبغى تطير لك أصلًا.\nلا تكبرين على الدلع. الدلع ما له عمر.\nعمرك سر دولة، ما راح يطلع مني.\nأكبر قطعة كيك لك، والباقي… برضو لك.\nخلصت البالونات، وما خلص الفرح فيك.",
        // One line for each rose.
        'garden_lines' => "الأولى لعيونك، لأنها تقول قبل ما تقولين.\nوالثانية لصوتك، لأنه أهدى مكان أروح له.\nوالثالثة لصبرك، ترى أشوفه حتى لو ما قلت.\nوالرابعة لزعلك، حتى هو له ورد.\nوالخامسة لضحكتك، وهذي أكبر وحدة. طبيعي.\nوالسادسة لأحلامك، أسقيها معك لين تكبر.\nوالسابعة لاسمك: رحمة. وما بعده كلام.",
        'garden_final' => "سبع وردات تفتحت من يدك، والثامنة هي اللي تقرا الحين.",
        'countdown_target' => '2027-01-01 00:00',
        'newyear_label' => '2027',
        'newyear_title' => 'سنة جديدة، ونفس القلب، ونفس الاسم.',
        'newyear_wishes' => '',
        'newyear_final' => '',
        // One line for each stage: days are left, the last day, the last hour, the last minute.
        'newyear_stages' => "كل ثانية تنقص، تقربني لسنة كاملة فيها أنتِ.\nآخر يوم في السنة، وأحلى ما فيها كان أنتِ.\nآخر ساعة. جهزي أمنيتك، وخلي مكان لأمنيتي جنبها.\nقربي… الحين الحين.",
        'game_msg_low' => 'نتيجتك خفيفة، بس عذرك ضحكتك.',
        'game_msg_mid' => 'قريبة من الكمال. عيديها، وأنا أغششك.',
        'game_msg_high' => 'كاملة! متوقع، مين اللي يعرف العالم أكثر من صاحبته؟',
        'game_reward' => '',
        'level_1' => 'فنجال مضبوط مثلك: لا زايد ولا ناقص.',
        'level_2' => 'وصّلتي النجوم، وطلع لك تاج. ما استغربت.',
        'level_3' => 'هذا بيتنا. ناقصه بس نتفق على لون الكنب.',
        'level_4' => 'الجهاز احترق من كثر الصدق.',
        'level_5' => 'نبضك ونبضي على نفس الإيقاع. رسميًا فرقة.',
        'level_6' => 'أنتِ المختلفة في كل زحمة، وما احتجت أدور.',
        'level_7' => 'وصلت! والزحمة كلها كانت تستاهل.',
        'level_8' => 'وصل قلبي بالسلامة. تراه حساس، لا يطيح.',
        'level_9' => 'هذي أول محادثة تنتهي بدون «أوكي».',
        'level_10' => 'أحلى قلب انرسم، حتى لو مال شوي. مثلي لما أشوفك.',
        'levels_final' => "خلصتي العشرة كلها، والقلب صار لك رسميًا.\nالجائزة: أنا. بدون استبدال وبدون استرجاع.\nصوّري الشاشة قبل لا أغير رايي. أمزح، ما راح أغيره.",
        'reasons_final' => '',
        // The lines appear after 10, 25, 50, 75 and 90 cards.
        'reasons_notes' => "عشرة! والبداية دايم هي الأصعب.\nخمسة وعشرين، والقلب بدا يضوي.\nخمسين! خذي نفس. أو خذي قلبي، أقرب.\nخمسة وسبعين. لو كنتِ مسلسل كان صرتي الموسم الثالث.\nباقي عشرة، ويكتمل القلب.",
        'letter_seal' => 'انختمت. من اليوم هالكلام في ذمتك.',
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

    /** One text for each line. Empty lines are left out. @return list<string> */
    public static function lines(string $key): array
    {
        return array_values(array_filter(array_map('trim', explode("\n", self::get($key))), static fn ($l) => $l !== ''));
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
