<?php
declare(strict_types=1);

// Entry point when the project folder itself is inside htdocs (XAMPP).
define('ASSET_PREFIX', 'public/');
require __DIR__ . '/public/index.php';
