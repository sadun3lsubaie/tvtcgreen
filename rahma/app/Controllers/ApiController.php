<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Models\World;

final class ApiController
{
    public function world(): void
    {
        Response::json(['ok' => true] + World::content());
    }

    public function open(): void
    {
        Response::json(['ok' => true] + World::open(Request::int('location')));
    }

    public function kept(): void
    {
        Response::json(['ok' => true, 'messages' => World::kept()]);
    }

    public function letter(): void
    {
        Response::json(['ok' => true, 'letter' => World::letter()]);
    }

    public function visit(): void
    {
        World::visit(Request::str('environment', 30));
        Response::json(['ok' => true]);
    }
}
