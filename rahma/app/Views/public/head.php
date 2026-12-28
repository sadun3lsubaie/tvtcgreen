<?php use App\Core\Response; use App\Models\Settings; ?>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="format-detection" content="telephone=no"><meta name="theme-color" content="<?= e(Settings::get('color_night')) ?>">
<title><?= e(Settings::get('site_title')) ?></title>
<link rel="icon" type="image/svg+xml" href="<?= e(asset('images/icon.svg')) ?>"><link rel="apple-touch-icon" href="<?= e(asset('images/icon-180.png')) ?>">
<link rel="stylesheet" href="<?= e(asset('css/fonts.css')) ?>"><link rel="stylesheet" href="<?= e(asset('css/world.css')) ?>">
<style nonce="<?= e(Response::nonce()) ?>">:root{<?php foreach (['night', 'pearl', 'rose', 'gold'] as $c): ?>--<?= $c ?>:<?= e(Settings::get("color_$c")) ?>;<?php endforeach ?><?= Settings::get('font') === 'plex' ? '--voice:"IBM Plex Sans Arabic",sans-serif' : '' ?>}</style>
