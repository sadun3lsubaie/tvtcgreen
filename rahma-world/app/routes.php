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

    // Public experience
    $r->get('/login', [PublicController::class, 'loginForm']);
    $r->post('/login', [PublicController::class, 'login']);
    $r->post('/logout', [PublicController::class, 'logout']);
    $r->post('/language', [PublicController::class, 'language']);
    $r->get('/', [PublicController::class, 'world'], 'access');
    $r->get('/media/{key}', [MediaController::class, 'show'], 'access');

    $r->get('/api/time', [ApiController::class, 'time'], 'access');
    $r->post('/api/visit', [ApiController::class, 'visit'], 'access');
    $r->get('/api/reasons', [ApiController::class, 'reasons'], 'access');
    $r->post('/api/game/start', [ApiController::class, 'gameStart'], 'access');
    $r->post('/api/game/answer', [ApiController::class, 'gameAnswer'], 'access');
    $r->post('/api/game/finish', [ApiController::class, 'gameFinish'], 'access');
    $r->get('/api/surprise', [ApiController::class, 'surprise'], 'access');

    // Administration
    $r->get('/admin/login', [Admin\AuthController::class, 'form']);
    $r->post('/admin/login', [Admin\AuthController::class, 'login']);
    $r->post('/admin/logout', [Admin\AuthController::class, 'logout'], 'admin');

    $r->get('/admin', [Admin\DashboardController::class, 'index'], 'admin');
    $r->get('/admin/logs', [Admin\DashboardController::class, 'logs'], 'admin');

    $r->get('/admin/gallery', [Admin\GalleryController::class, 'index'], 'admin');
    $r->post('/admin/gallery/upload', [Admin\GalleryController::class, 'upload'], 'admin');
    $r->post('/admin/gallery/starter', [Admin\GalleryController::class, 'starter'], 'admin');
    $r->post('/admin/gallery/{id}/save', [Admin\GalleryController::class, 'save'], 'admin');
    $r->post('/admin/gallery/{id}/move', [Admin\GalleryController::class, 'move'], 'admin');
    $r->post('/admin/gallery/{id}/remove', [Admin\GalleryController::class, 'remove'], 'admin');

    $r->get('/admin/media', [Admin\MediaLibraryController::class, 'index'], 'admin');
    $r->post('/admin/media/upload', [Admin\MediaLibraryController::class, 'upload'], 'admin');
    $r->post('/admin/media/{id}/rename', [Admin\MediaLibraryController::class, 'rename'], 'admin');
    $r->post('/admin/media/{id}/to-gallery', [Admin\MediaLibraryController::class, 'toGallery'], 'admin');
    $r->post('/admin/media/{id}/delete', [Admin\MediaLibraryController::class, 'delete'], 'admin');

    $r->get('/admin/game', [Admin\GameController::class, 'index'], 'admin');
    $r->get('/admin/game/new', [Admin\GameController::class, 'create'], 'admin');
    $r->post('/admin/game/new', [Admin\GameController::class, 'store'], 'admin');
    $r->post('/admin/game/levels', [Admin\GameController::class, 'levels'], 'admin');
    $r->post('/admin/game/messages', [Admin\GameController::class, 'messages'], 'admin');
    $r->get('/admin/game/{id}', [Admin\GameController::class, 'edit'], 'admin');
    $r->post('/admin/game/{id}', [Admin\GameController::class, 'update'], 'admin');
    $r->post('/admin/game/{id}/move', [Admin\GameController::class, 'move'], 'admin');
    $r->post('/admin/game/{id}/delete', [Admin\GameController::class, 'delete'], 'admin');

    $r->get('/admin/reasons', [Admin\ReasonController::class, 'index'], 'admin');
    $r->post('/admin/reasons', [Admin\ReasonController::class, 'save'], 'admin');
    $r->post('/admin/reasons/fill', [Admin\ReasonController::class, 'fill'], 'admin');
    $r->post('/admin/reasons/add', [Admin\ReasonController::class, 'add'], 'admin');
    $r->post('/admin/reasons/final', [Admin\ReasonController::class, 'final'], 'admin');
    $r->post('/admin/reasons/{id}/move', [Admin\ReasonController::class, 'move'], 'admin');
    $r->post('/admin/reasons/{id}/delete', [Admin\ReasonController::class, 'delete'], 'admin');

    $r->get('/admin/letter', [Admin\LetterController::class, 'edit'], 'admin');
    $r->post('/admin/letter', [Admin\LetterController::class, 'save'], 'admin');
    $r->get('/admin/garden', [Admin\OccasionController::class, 'garden'], 'admin');
    $r->post('/admin/garden', [Admin\OccasionController::class, 'saveGarden'], 'admin');
    $r->get('/admin/birthday', [Admin\OccasionController::class, 'birthday'], 'admin');
    $r->post('/admin/birthday', [Admin\OccasionController::class, 'saveBirthday'], 'admin');
    $r->get('/admin/new-year', [Admin\OccasionController::class, 'newYear'], 'admin');
    $r->post('/admin/new-year', [Admin\OccasionController::class, 'saveNewYear'], 'admin');
    $r->get('/admin/surprise', [Admin\SurpriseController::class, 'edit'], 'admin');
    $r->post('/admin/surprise', [Admin\SurpriseController::class, 'save'], 'admin');
    $r->post('/admin/surprise/reset', [Admin\SurpriseController::class, 'reset'], 'admin');

    $r->get('/admin/sections', [Admin\SettingsController::class, 'sections'], 'admin');
    $r->post('/admin/sections', [Admin\SettingsController::class, 'saveSections'], 'admin');
    $r->post('/admin/sections/{id}/move', [Admin\SettingsController::class, 'moveSection'], 'admin');
    $r->get('/admin/settings', [Admin\SettingsController::class, 'settings'], 'admin');
    $r->post('/admin/settings', [Admin\SettingsController::class, 'saveSettings'], 'admin');
    $r->post('/admin/settings/colors-reset', [Admin\SettingsController::class, 'resetColors'], 'admin');
    $r->get('/admin/passwords', [Admin\SettingsController::class, 'passwords'], 'admin');
    $r->post('/admin/passwords', [Admin\SettingsController::class, 'savePassword'], 'admin');
};
