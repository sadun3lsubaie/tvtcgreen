<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Core\View;
use App\Models\Media;
use App\Services\Activity;
use App\Services\MediaStore;

abstract class Controller
{
    protected function page(string $view, string $title, array $data = [], int $status = 200): void
    {
        Response::html(View::render("admin/$view", $data + ['title' => $title], 'admin/layout'), $status);
    }

    /** Confirms a change, records it, and returns to the page. */
    protected function done(string $path, string $message, ?string $log = null): void
    {
        Activity::log($log ?? $message);
        Session::flash('ok', $message);
        Response::redirect($path);
    }

    protected function fail(string $path, string $message): void
    {
        Session::flash('error', $message);
        Response::redirect($path);
    }

    /**
     * Reads a media field: a new file wins, then the selected library item.
     * An upload error becomes a message, so the text of the same form is still saved.
     */
    protected function mediaField(string $name, string $kind): ?int
    {
        $files = MediaStore::files($name . '_file');
        if ($files) {
            try {
                return MediaStore::store($files[0], $kind);
            } catch (HttpException $e) {
                Session::flash('error', $files[0]['name'] . ': ' . $e->getMessage());
            }
        }
        return Media::validId(Request::int($name), $kind);
    }
}
