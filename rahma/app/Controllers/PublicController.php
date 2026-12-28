<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Response;
use App\Core\Session;
use App\Core\View;
use App\Services\Auth;

final class PublicController
{
    public function loginForm(?string $error = null, int $status = 200): void
    {
        if (Auth::visitor() || Auth::admin()) {
            Response::redirect('/');
            return;
        }
        Response::html(View::render('public/gate', ['error' => $error]), $status);
    }

    public function login(): void
    {
        $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
        $result = Auth::attempt('visitor', '', $password);
        if ($result === 'ok') {
            Response::redirect('/');
            return;
        }
        $locked = $result === 'locked';
        $this->loginForm($locked ? 'محاولات كثيرة. ارتاحي ربع ساعة وجربي مرة ثانية.' : 'مو هذي الكلمة. جربي مرة ثانية.', $locked ? 429 : 422);
    }

    public function logout(): void
    {
        Auth::logout('visitor');
        Response::redirect('/login');
    }

    public function world(): void
    {
        Response::html(View::render('public/world', ['config' => ['base' => rtrim(url('/'), '/'), 'csrf' => Session::csrf(), 'preview' => Auth::isPreview()]]));
    }
}
