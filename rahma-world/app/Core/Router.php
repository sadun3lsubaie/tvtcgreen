<?php
declare(strict_types=1);

namespace App\Core;

final class Router
{
    private array $routes = [];

    public function get(string $pattern, array $handler, string ...$middleware): void
    {
        $this->routes[] = ['GET', $pattern, $handler, $middleware];
    }

    public function post(string $pattern, array $handler, string ...$middleware): void
    {
        $this->routes[] = ['POST', $pattern, $handler, $middleware];
    }

    /** @return array{0: array, 1: array, 2: array} handler, params, middleware */
    public function match(string $method, string $path): array
    {
        $allowed = false;
        foreach ($this->routes as [$m, $pattern, $handler, $middleware]) {
            $regex = '#^' . strtr($pattern, ['{id}' => '(\d{1,10})', '{key}' => '([a-f0-9]{32})', '{slug}' => '([a-z-]{1,40})']) . '$#D';
            if (preg_match($regex, $path, $p)) {
                if ($m === $method) {
                    return [$handler, array_map(static fn ($v) => ctype_digit($v) && strlen($v) <= 10 ? (int) $v : $v, array_slice($p, 1)), $middleware];
                }
                $allowed = true;
            }
        }
        throw new HttpException($allowed ? 405 : 404);
    }
}
