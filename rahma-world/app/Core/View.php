<?php
declare(strict_types=1);

namespace App\Core;

final class View
{
    public static function render(string $view, array $data = [], ?string $layout = null): string
    {
        $content = self::capture($view, $data);
        return $layout === null ? $content : self::capture($layout, $data + ['content' => $content]);
    }

    private static function capture(string $__view, array $__data): string
    {
        extract($__data, EXTR_SKIP);
        ob_start();
        try {
            require BASE_PATH . '/app/Views/' . $__view . '.php';
            return (string) ob_get_clean();
        } catch (\Throwable $e) {
            ob_end_clean();
            throw $e;
        }
    }
}
