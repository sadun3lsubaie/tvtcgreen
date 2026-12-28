<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Models\Media;
use App\Services\Auth;
use App\Services\MediaStore;

final class MediaController
{
    public function show(string $key): void
    {
        $m = Media::byKey($key);
        // The answer is 404 in both cases, so it does not show that a hidden file exists.
        if (!$m || (!Auth::admin() && !Media::visitorMayOpen($m))) {
            throw new HttpException(404);
        }
        MediaStore::send($m, isset($_GET['thumb']));
    }
}
