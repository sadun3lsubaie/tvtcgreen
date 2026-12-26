<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;
use App\Models\Section;
use App\Models\Surprise;
use App\Services\Clock;

final class SurpriseController extends Controller
{
    public function edit(): void
    {
        $this->page('surprise', 'المفاجأة الأخيرة', ['s' => Surprise::get(), 'enabled' => count(Section::enabled())]);
    }

    public function save(): void
    {
        $mode = Request::str('unlock_mode');
        $at = Clock::parse(Request::str('unlock_at', 16));
        DB::update('surprise_settings', 1, [
            'title' => Request::str('title', 160) ?: 'One Last Little Surprise.',
            'message' => Request::str('message', 8000),
            'is_enabled' => (int) Request::bool('is_enabled'),
            'unlock_mode' => in_array($mode, ['explore', 'date', 'always'], true) ? $mode : 'explore',
            'required_sections' => max(1, min(6, Request::int('required_sections'))),
            'unlock_at' => $at?->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d H:i:s'),
        ]);
        DB::update('surprise_settings', 1, [
            'photo_media_id' => $this->mediaField('photo_media_id', 'image'),
            'audio_media_id' => $this->mediaField('audio_media_id', 'audio'),
        ]);
        if ($mode === 'date' && !$at) {
            $this->fail('/admin/surprise', 'حُفظت المفاجأة، لكن ما فيه تاريخ. بدون تاريخ تكون المفاجأة مفتوحة.');
            return;
        }
        $this->done('/admin/surprise', 'حُفظت المفاجأة.');
    }

    public function reset(): void
    {
        Section::resetVisits();
        $this->done('/admin/surprise', 'رجع تقدم فطوم إلى البداية.');
    }
}
