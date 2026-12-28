<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;
use App\Core\Response;
use App\Models\Section;
use App\Models\Settings;
use App\Services\Auth;
use App\Services\Order;

final class SettingsController extends Controller
{
    private const COLORS = ['color_midnight', 'color_plum', 'color_rose', 'color_blush', 'color_gold', 'color_ivory', 'color_lavender'];

    public function sections(): void
    {
        $this->page('sections', 'الأقسام', ['sections' => Section::all()]);
    }

    public function saveSections(): void
    {
        $rows = Request::arr('sections');
        foreach (Section::all() as $s) {
            $r = $rows[$s['id']] ?? null;
            if (is_array($r)) {
                DB::update('sections', (int) $s['id'], [
                    'title_ar' => Request::clean($r['title_ar'] ?? '', 120) ?: $s['title_ar'],
                    'title_en' => Request::clean($r['title_en'] ?? '', 120) ?: $s['title_en'],
                    'is_enabled' => (int) !empty($r['is_enabled']),
                ]);
            }
        }
        $this->done('/admin/sections', 'حُفظت الأقسام.');
    }

    public function moveSection(int $id): void
    {
        Order::shift('sections', $id, Request::str('direction'));
        Response::redirect('/admin/sections');
    }

    public function settings(): void
    {
        $this->page('settings', 'الإعدادات', ['s' => Settings::all()]);
    }

    public function saveSettings(): void
    {
        $values = [];
        foreach (['site_title', 'display_name', 'tagline_ar', 'tagline_en', 'gate_message_ar', 'gate_message_en', 'gate_support_ar', 'gate_support_en', 'welcome_ar', 'welcome_en'] as $k) {
            $values[$k] = Request::str($k, 200) ?: Settings::DEFAULTS[$k];
        }
        foreach (self::COLORS as $k) {
            $c = Request::str($k, 7);
            $values[$k] = preg_match('/^#[0-9a-f]{6}$/iD', $c) ? strtoupper($c) : Settings::get($k);
        }
        $motion = Request::str('motion');
        $values['motion'] = in_array($motion, ['full', 'light', 'off'], true) ? $motion : 'full';
        $values['music_media_id'] = (string) $this->mediaField('music_media_id', 'audio');
        $mode = Request::str('music_mode');
        $values['music_mode'] = in_array($mode, ['synth', 'upload', 'off'], true) ? $mode : 'synth';
        Settings::save($values);
        if ($mode === 'upload' && $values['music_media_id'] === '') {
            $this->fail('/admin/settings', 'حُفظت الإعدادات، لكن اختر ملف موسيقى أو ارفع ملفًا.');
            return;
        }
        $this->done('/admin/settings', 'حُفظت الإعدادات.');
    }

    public function resetColors(): void
    {
        Settings::save(array_intersect_key(Settings::DEFAULTS, array_flip(self::COLORS)));
        $this->done('/admin/settings', 'رجعت الألوان الأصلية.');
    }

    public function passwords(): void
    {
        $this->page('passwords', 'كلمات المرور');
    }

    public function savePassword(): void
    {
        $role = Request::str('role') === 'admin' ? 'admin' : 'visitor';
        $get = static fn (string $k) => is_string($_POST[$k] ?? null) ? $_POST[$k] : '';
        $new = $get('new_password');
        $error = match (true) {
            !Auth::checkAdminPassword($get('current_password')) => 'كلمة مرور المشرف الحالية غير صحيحة.',
            $new !== $get('new_password_2') => 'كلمتا المرور غير متطابقتين.',
            default => Auth::passwordError($new, config($role === 'admin' ? 'security.min_admin_password' : 'security.min_access_password')),
        };
        if ($error) {
            $this->fail('/admin/passwords', $error);
            return;
        }
        Auth::setPassword($role, $new);
        $this->done('/admin/passwords', $role === 'admin' ? 'تغيّرت كلمة مرور المشرف.' : 'تغيّرت كلمة مرور رحمة. لازم تدخل بالكلمة الجديدة.');
    }
}
