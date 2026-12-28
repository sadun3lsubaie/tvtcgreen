<?php
declare(strict_types=1);

defined('ASSET_PREFIX') || define('ASSET_PREFIX', '');
require dirname(__DIR__) . '/app/bootstrap.php';

App\Core\App::run();
