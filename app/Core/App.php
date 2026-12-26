<?php
declare(strict_types=1);

namespace App\Core;

use App\Middleware\Gate;
use App\Services\Installer;

final class App
{
    public static function run(): void
    {
        set_error_handler(static function (int $no, string $msg, string $file, int $line): bool {
            if (!(error_reporting() & $no)) {
                return false;
            }
            throw new \ErrorException($msg, 0, $no, $file, $line);
        });

        try {
            Response::securityHeaders();
            Session::start();
            $path = Request::path();

            if (!Installer::isInstalled() && !str_starts_with($path, '/install')) {
                Response::redirect('/install');
                return;
            }

            $router = new Router();
            (require BASE_PATH . '/app/routes.php')($router);
            [$handler, $params, $middleware] = $router->match(Request::method(), $path);

            if (Request::method() === 'POST') {
                Gate::csrf();
            }
            foreach ($middleware as $name) {
                if (!Gate::$name()) {
                    return;
                }
            }
            [$class, $action] = $handler;
            (new $class())->$action(...$params);
        } catch (\Throwable $e) {
            self::fail($e);
        }
    }

    private static function fail(\Throwable $e): void
    {
        $status = $e instanceof HttpException ? $e->status : 500;
        $message = $e instanceof HttpException ? $e->getMessage() : '';
        if ($status >= 500) {
            $ref = bin2hex(random_bytes(4));
            error_log("[fatoom:$ref] " . $e);
            @error_log(date('c') . " [$ref] $e\n", 3, config('app.storage') . '/private/error.log');
            $message = "حصل خطأ غير متوقع. رقم المرجع: $ref";
        }
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        $defaults = [403 => 'ما عندك صلاحية لهذي الصفحة.', 404 => 'هذي الصفحة مو موجودة.', 405 => 'هذا الطلب غير مسموح.'];
        $message = $message ?: ($defaults[$status] ?? 'تعذر تنفيذ الطلب.');
        if (Request::isApi()) {
            Response::json(['ok' => false, 'error' => $message], $status);
            return;
        }
        Response::html(View::render('errors/error', [
            'status' => $status,
            'message' => $message,
            'debug' => config('app.debug') && $status >= 500 ? (string) $e : null,
        ]), $status);
    }
}
