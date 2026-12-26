<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database as DB;

final class Activity
{
    public static function log(string $action): void
    {
        DB::insert('activity_logs', [
            'user_id' => Auth::admin()['id'] ?? null,
            'action' => mb_substr($action, 0, 200),
            'created_at' => utc_now(),
        ]);
    }
}
