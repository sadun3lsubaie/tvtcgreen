<?php
declare(strict_types=1);

use App\Controllers\Admin;
use App\Controllers\ApiController;
use App\Controllers\InstallController;
use App\Controllers\MediaController;
use App\Controllers\PublicController;
use App\Core\Router;

return static function (Router $r): void {
    $r->get('/install', [InstallController::class, 'form']);
    $r->get('/install.php', [InstallController::class, 'form']);
    $r->post('/install', [InstallController::class, 'submit']);

    // The world
    $r->get('/login', [PublicController::class, 'loginForm']);
    $r->post('/login', [PublicController::class, 'login']);
    $r->post('/logout', [PublicController::class, 'logout']);
    $r->get('/', [PublicController::class, 'world'], 'access');
    $r->get('/media/{key}', [MediaController::class, 'show'], 'access');
    $r->get('/api/world', [ApiController::class, 'world'], 'access');
    $r->get('/api/kept', [ApiController::class, 'kept'], 'access');
    $r->get('/api/letter', [ApiController::class, 'letter'], 'access');
    $r->post('/api/open', [ApiController::class, 'open'], 'access');
    $r->post('/api/visit', [ApiController::class, 'visit'], 'access');

    // Control panel
    $r->get('/admin/login', [Admin\AuthController::class, 'form']);
    $r->post('/admin/login', [Admin\AuthController::class, 'login']);
    $r->post('/admin/logout', [Admin\AuthController::class, 'logout'], 'admin');
    $r->get('/admin', [Admin\DashboardController::class, 'index'], 'admin');
    $r->get('/admin/logs', [Admin\DashboardController::class, 'logs'], 'admin');
    $r->post('/admin/progress/reset', [Admin\DashboardController::class, 'reset'], 'admin');

    $r->get('/admin/messages', [Admin\MessageController::class, 'index'], 'admin');
    $r->get('/admin/messages/new', [Admin\MessageController::class, 'create'], 'admin');
    $r->post('/admin/messages/new', [Admin\MessageController::class, 'store'], 'admin');
    $r->post('/admin/messages/many', [Admin\MessageController::class, 'many'], 'admin');
    $r->get('/admin/messages/{id}', [Admin\MessageController::class, 'edit'], 'admin');
    $r->post('/admin/messages/{id}', [Admin\MessageController::class, 'update'], 'admin');
    $r->post('/admin/messages/{id}/move', [Admin\MessageController::class, 'move'], 'admin');
    $r->post('/admin/messages/{id}/delete', [Admin\MessageController::class, 'delete'], 'admin');

    $r->get('/admin/environments', [Admin\EnvironmentController::class, 'index'], 'admin');
    $r->get('/admin/environments/{id}', [Admin\EnvironmentController::class, 'edit'], 'admin');
    $r->post('/admin/environments/{id}', [Admin\EnvironmentController::class, 'update'], 'admin');
    $r->post('/admin/environments/{id}/move', [Admin\EnvironmentController::class, 'move'], 'admin');

    $r->get('/admin/letter', [Admin\LetterController::class, 'edit'], 'admin');
    $r->post('/admin/letter', [Admin\LetterController::class, 'save'], 'admin');
    $r->get('/admin/audio', [Admin\AudioController::class, 'index'], 'admin');
    $r->post('/admin/audio', [Admin\AudioController::class, 'save'], 'admin');
    $r->get('/admin/media', [Admin\MediaLibraryController::class, 'index'], 'admin');
    $r->post('/admin/media/upload', [Admin\MediaLibraryController::class, 'upload'], 'admin');
    $r->post('/admin/media/{id}/rename', [Admin\MediaLibraryController::class, 'rename'], 'admin');
    $r->post('/admin/media/{id}/delete', [Admin\MediaLibraryController::class, 'delete'], 'admin');
    $r->get('/admin/theme', [Admin\SettingsController::class, 'theme'], 'admin');
    $r->post('/admin/theme', [Admin\SettingsController::class, 'saveTheme'], 'admin');
    $r->get('/admin/passwords', [Admin\SettingsController::class, 'passwords'], 'admin');
    $r->post('/admin/passwords', [Admin\SettingsController::class, 'savePassword'], 'admin');
};
