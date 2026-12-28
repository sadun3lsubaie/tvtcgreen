<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Request;
use App\Core\Response;
use App\Core\View;
use App\Services\Activity;
use App\Services\Auth;

final class AuthController extends Controller
{
    public function form(?string $error = null, int $status = 200): void
    {
        if (Auth::admin()) {
            Response::redirect('/admin');
            return;
        }
        Response::html(View::render('admin/login', ['error' => $error, 'username' => Request::str('username', 60)]), $status);
    }

    public function login(): void
    {
        $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
        $result = Auth::attempt('admin', Request::str('username', 60), $password);
        if ($result === 'ok') {
            Activity::log('تسجيل دخول المشرف');
            Response::redirect('/admin');
            return;
        }
        $this->form($result === 'locked'
            ? 'محاولات كثيرة. انتظر 15 دقيقة ثم حاول مرة ثانية.'
            : 'بيانات الدخول غير صحيحة.', $result === 'locked' ? 429 : 422);
    }

    public function logout(): void
    {
        Activity::log('تسجيل خروج المشرف');
        Auth::logout('admin');
        Response::redirect('/admin/login');
    }
}
