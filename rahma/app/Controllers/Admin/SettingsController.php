<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Request;
use App\Models\Settings;
use App\Services\Auth;

final class SettingsController extends Controller
{
    private const CHOICES = ['motion' => ['full', 'light'], 'quality' => ['auto', 'high', 'light', 'still'], 'sound' => ['on', 'off'], 'font' => ['ruqaa', 'plex']];

    public function theme(): void
    {
        $this->page('theme', 'المظهر والنصوص', ['s' => Settings::all()]);
    }

    public function saveTheme(): void
    {
        if (Request::bool('reset_colors')) {
            Settings::save(Settings::COLORS);
            $this->done('/admin/theme', 'رجعت الألوان الأصلية.');
            return;
        }
        $v = [];
        foreach (['site_title' => 80, 'name_ar' => 40, 'name_en' => 40, 'gate_line' => 300, 'gate_support' => 300, 'opening' => 2000, 'start_button' => 60, 'wishes' => 6000] as $k => $max) {
            $v[$k] = Request::str($k, $max);
        }
        foreach (array_keys(Settings::COLORS) as $k) {
            $c = Request::str($k, 7);
            $v[$k] = preg_match('/^#[0-9a-f]{6}$/iD', $c) ? $c : Settings::COLORS[$k];
        }
        foreach (self::CHOICES as $k => $allowed) {
            $v[$k] = in_array(Request::str($k), $allowed, true) ? Request::str($k) : $allowed[0];
        }
        $v['name_ar'] = $v['name_ar'] ?: 'رحمة';
        Settings::save($v);
        $this->done('/admin/theme', 'حُفظ المظهر.');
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
