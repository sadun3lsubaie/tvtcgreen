<?php use App\Models\Settings; ?>
<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><?php require __DIR__ . '/head.php' ?></head>
<body><main><form id="gate" method="post" action="<?= e(url('/login')) ?>"><?= csrf_field() ?>
    <h1><?= e(Settings::get('gate_line')) ?></h1><p dir="auto"><?= e(Settings::get('gate_support')) ?></p>
    <label for="pass">كلمة السر</label>
    <input id="pass" type="password" name="password" required maxlength="200" autocomplete="current-password" autocapitalize="off" dir="ltr" <?= $error ? 'aria-invalid="true" aria-describedby="wrong"' : '' ?>>
    <button class="pill">ادخلي</button><p id="wrong" role="alert"><?= e($error) ?></p>
</form></main></body></html>
