<?php use App\Models\Settings; use App\Core\Response; ?>
<style nonce="<?= e(Response::nonce()) ?>">:root{<?php foreach (['midnight', 'plum', 'rose', 'blush', 'gold', 'ivory', 'lavender'] as $c): ?>--<?= $c ?>:<?= e(Settings::get("color_$c")) ?>;<?php endforeach ?>}</style>
