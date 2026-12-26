<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Services\Auth;

/** Route guards. A guard returns false when it has already sent a response. */
final class Gate
{
    public static function csrf(): void
    {
        $limit = ini_parse_quantity((string) ini_get('post_max_size'));
        if ($limit > 0 && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) {
            throw new HttpException(413, 'حجم الملفات أكبر من الحد المسموح في الخادم (' . human_size($limit) . '). ارفعها على دفعات.');
        }
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? $_POST['_csrf'] ?? '';
        if (!is_string($sent) || !hash_equals(Session::csrf(), $sent)) {
            throw new HttpException(403, 'انتهت صلاحية الصفحة. حدّثيها وجربي مرة ثانية.');
        }
    }

    public static function admin(): bool
    {
        if (Auth::admin()) {
            return true;
        }
        if (Request::isApi()) {
            throw new HttpException(401, 'سجّل الدخول أولًا.');
        }
        Response::redirect('/admin/login');
        return false;
    }

    /** The visitor, or the administrator in preview mode. */
    public static function access(): bool
    {
        if (Auth::visitor() || Auth::admin()) {
            return true;
        }
        if (Request::isApi()) {
            throw new HttpException(401, 'انتهت الجلسة. ادخلي كلمة المرور من جديد.');
        }
        Response::redirect('/login');
        return false;
    }
}
