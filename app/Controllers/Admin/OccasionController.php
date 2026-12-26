<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Request;
use App\Models\Settings;
use App\Services\Clock;

final class OccasionController extends Controller
{
    public function birthday(): void
    {
        $this->page('birthday', 'يوم الميلاد', ['s' => Settings::all(), 'days' => Clock::daysToBirthday(Settings::get('birthday_date'))]);
    }

    public function saveBirthday(): void
    {
        $date = Request::str('birthday_date', 10);
        $values = [
            'birthday_name' => Request::str('birthday_name', 60),
            'birthday_title' => Request::str('birthday_title', 160) ?: Settings::DEFAULTS['birthday_title'],
            'birthday_message' => Request::str('birthday_message', 3000),
            'birthday_cake_text' => Request::str('birthday_cake_text', 24),
            'birthday_candles' => max(1, min(12, Request::int('birthday_candles'))),
            'birthday_confetti' => (int) Request::bool('birthday_confetti'),
            'birthday_fireworks' => (int) Request::bool('birthday_fireworks'),
            'birthday_balloons' => (int) Request::bool('birthday_balloons'),
        ];
        $valid = $date === '' || Clock::daysToBirthday($date) !== null;
        Settings::save($values + ($valid ? ['birthday_date' => $date] : []));
        Settings::save(['birthday_audio_id' => (string) $this->mediaField('birthday_audio_id', 'audio')]);
        $valid ? $this->done('/admin/birthday', 'حُفظت إعدادات يوم الميلاد.')
            : $this->fail('/admin/birthday', 'حُفظ النص، لكن التاريخ غير صالح.');
    }

    public function newYear(): void
    {
        $this->page('new_year', 'السنة الجديدة', ['s' => Settings::all(), 'target' => Clock::countdownTarget()]);
    }

    public function saveNewYear(): void
    {
        $target = Clock::parse(Request::str('countdown_target', 16));
        Settings::save([
            'newyear_label' => Request::str('newyear_label', 12) ?: '2027',
            'newyear_title' => Request::str('newyear_title', 160) ?: Settings::DEFAULTS['newyear_title'],
            'newyear_wishes' => Request::str('newyear_wishes', 3000),
            'newyear_final' => Request::str('newyear_final', 2000),
        ] + ($target ? ['countdown_target' => $target->format('Y-m-d H:i')] : []));
        Settings::save(['newyear_audio_id' => (string) $this->mediaField('newyear_audio_id', 'audio')]);
        $target ? $this->done('/admin/new-year', 'حُفظت إعدادات السنة الجديدة.')
            : $this->fail('/admin/new-year', 'حُفظ النص، لكن موعد العد التنازلي غير صالح.');
    }
}
