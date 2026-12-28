<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?= (int) $status ?></title>
<link rel="stylesheet" href="<?= e(asset('css/fonts.css')) ?>"><link rel="stylesheet" href="<?= e(asset('css/admin.css')) ?>">
</head>
<body class="center-page"><main class="login-card">
<h1><?= $status === 404 ? 'الصفحة غير موجودة' : 'ما اكتمل الطلب' ?></h1>
<p><?= e($message) ?></p>
<p><a class="btn" href="<?= e(url('/')) ?>">الرجوع إلى البداية</a></p>
<?php if ($debug): ?><pre dir="ltr"><?= e($debug) ?></pre><?php endif ?>
</main></body></html>
