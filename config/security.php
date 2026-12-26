<?php
use App\Core\Env;

return [
    'trust_proxy' => Env::bool('TRUST_PROXY'),
    'force_secure_cookies' => Env::bool('FORCE_SECURE_COOKIES'),
    'session_name' => 'fatoom_sid',
    'visitor_idle' => 86400,        // 24 hours
    'admin_idle' => 7200,           // 2 hours
    'throttle_window' => 900,       // 15 minutes
    'throttle_per_ip' => 5,         // failed attempts per address
    'throttle_global' => 60,        // failed attempts from all addresses
    'min_admin_password' => 10,
    'min_access_password' => 6,
    'image_max_bytes' => 30 * 1024 * 1024,
    'audio_max_bytes' => 30 * 1024 * 1024,
    'image_max_pixels' => 50_000_000,
];
