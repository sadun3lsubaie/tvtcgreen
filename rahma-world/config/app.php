<?php
use App\Core\Env;

return [
    'env' => Env::get('APP_ENV', 'production'),
    'debug' => Env::bool('APP_DEBUG'),
    'url' => rtrim((string) Env::get('APP_URL', ''), '/'),
    'timezone' => 'Asia/Riyadh',
    'storage' => Env::get('STORAGE_PATH') ?: BASE_PATH . '/storage',
];
