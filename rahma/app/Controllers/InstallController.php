<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Core\View;
use App\Services\Installer;

final class InstallController
{
    public function form(?string $error = null): void
    {
        if (Installer::isInstalled()) {
            throw new HttpException(404);
        }
        if (Installer::needsKey()) {
            Installer::key();
        }
        Response::html(View::render('install/form', [
            'error' => $error,
            'requirements' => Installer::requirements(),
            'needsKey' => Installer::needsKey(),
            'old' => $error ? array_map(static fn ($v) => is_string($v) ? $v : '', $_POST) : [],
        ]), $error ? 422 : 200);
    }

    public function submit(): void
    {
        if (Installer::isInstalled()) {
            throw new HttpException(404);
        }
        if (Installer::needsKey() && !hash_equals(Installer::key(), Request::str('install_key'))) {
            $this->form('مفتاح التثبيت غير صحيح. انسخه من الملف storage/private/install-key.txt.');
            return;
        }
        $adminPass = (string) ($_POST['admin_password'] ?? '');
        $accessPass = (string) ($_POST['access_password'] ?? '');
        try {
            if ($adminPass !== (string) ($_POST['admin_password_2'] ?? '')) {
                throw new HttpException(422, 'كلمتا مرور المشرف غير متطابقتين.');
            }
            Installer::install([
                'host' => Request::str('db_host') ?: '127.0.0.1',
                'port' => Request::int('db_port') ?: 3306,
                'name' => Request::str('db_name'),
                'user' => Request::str('db_user'),
                'pass' => (string) ($_POST['db_pass'] ?? ''),
            ], Request::str('admin_user'), $adminPass, $accessPass);
        } catch (HttpException $e) {
            $this->form($e->getMessage());
            return;
        }
        Session::regenerate();
        Session::flash('ok', 'اكتمل التثبيت. سجّل الدخول باسم المشرف وكلمة المرور.');
        Response::redirect('/admin/login');
    }
}
