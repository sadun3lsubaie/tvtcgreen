<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><?php require __DIR__ . '/head.php' ?></head>
<body><noscript><p class="plain">فعّلي JavaScript في المتصفح عشان يفتح العالم.</p></noscript>
<script type="application/json" id="config"><?= json_encode($config, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_THROW_ON_ERROR) ?></script>
<script type="module" src="<?= e(asset('world/main.js')) ?>"></script></body></html>
