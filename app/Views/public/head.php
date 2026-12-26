<?php use App\Models\Settings; ?>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="format-detection" content="telephone=no">
<meta name="theme-color" content="<?= e(Settings::get('color_midnight')) ?>">
<title><?= e(Settings::get('site_title')) ?></title>
<link rel="icon" type="image/svg+xml" href="<?= e(asset('images/icon.svg')) ?>">
<link rel="apple-touch-icon" href="<?= e(asset('images/icon-180.png')) ?>">
<link rel="preload" as="font" type="font/woff2" crossorigin href="<?= e(strtok(asset('fonts/aref-ruqaa-arabic-400-normal.woff2'), '?')) ?>">
<link rel="stylesheet" href="<?= e(asset('css/fonts.css')) ?>">
<link rel="stylesheet" href="<?= e(asset('css/world.css')) ?>">
<?php require BASE_PATH . '/app/Views/partials/colors.php' ?>
