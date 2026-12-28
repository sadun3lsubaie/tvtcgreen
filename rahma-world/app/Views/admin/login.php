<?php use App\Core\Session; ?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>دخول المشرف</title>
<link rel="stylesheet" href="<?= e(asset('css/fonts.css')) ?>"><link rel="stylesheet" href="<?= e(asset('css/admin.css')) ?>">
</head>
<body class="center-page">
<main class="login-card">
    <h1>لوحة التحكم</h1>
    <?php foreach (Session::takeFlash() as [$type, $msg]): ?><p class="flash flash-<?= e($type) ?>"><?= e($msg) ?></p><?php endforeach ?>
    <?php if ($error): ?><p class="flash flash-error" role="alert"><?= e($error) ?></p><?php endif ?>
    <form method="post" action="<?= e(url('/admin/login')) ?>" class="stack">
        <?= csrf_field() ?>
        <label>اسم المستخدم<input name="username" value="<?= e($username) ?>" required dir="ltr" autocomplete="username" autocapitalize="none"></label>
        <label>كلمة المرور<input name="password" type="password" required dir="ltr" autocomplete="current-password"></label>
        <button class="btn">تسجيل الدخول</button>
    </form>
</main>
</body></html>
