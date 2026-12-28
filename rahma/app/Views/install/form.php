<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>تثبيت RAHMA</title>
<link rel="stylesheet" href="<?= e(asset('css/fonts.css')) ?>"><link rel="stylesheet" href="<?= e(asset('css/admin.css')) ?>">
</head>
<body class="center-page">
<main class="login-card wide">
    <h1>تثبيت RAHMA</h1>
    <p class="muted">خطوة واحدة: بيانات قاعدة البيانات، ثم كلمتا المرور.</p>
    <?php if ($error): ?><p class="flash flash-error" role="alert"><?= e($error) ?></p><?php endif ?>
    <ul class="checks">
        <?php foreach ($requirements as $label => [$ok, $hint]): ?>
        <li class="<?= $ok ? 'ok' : 'no' ?>"><span><?= $ok ? 'جاهز' : 'ناقص' ?></span> <?= e($label) ?><?php if (!$ok): ?><small><?= e($hint) ?></small><?php endif ?></li>
        <?php endforeach ?>
    </ul>
    <form method="post" action="<?= e(url('/install')) ?>" class="stack">
        <?= csrf_field() ?>
        <?php if ($needsKey): ?>
        <label>مفتاح التثبيت<input name="install_key" required dir="ltr" autocomplete="off"><small>افتح الملف storage/private/install-key.txt في الخادم وانسخ المفتاح.</small></label>
        <?php endif ?>
        <fieldset><legend>قاعدة البيانات</legend>
            <div class="cols">
                <label>الخادم<input name="db_host" dir="ltr" value="<?= e($old['db_host'] ?? '127.0.0.1') ?>" required></label>
                <label>المنفذ<input name="db_port" type="number" dir="ltr" value="<?= e($old['db_port'] ?? '3306') ?>" required></label>
                <label>اسم القاعدة<input name="db_name" dir="ltr" value="<?= e($old['db_name'] ?? 'rahma_universe') ?>" required></label>
                <label>المستخدم<input name="db_user" dir="ltr" value="<?= e($old['db_user'] ?? 'root') ?>" required></label>
                <label>كلمة المرور<input name="db_pass" type="password" dir="ltr" autocomplete="off"><small>في XAMPP تكون فارغة عادةً. في الاستضافة، انسخ البيانات من صفحة MySQL Databases.</small></label>
            </div>
        </fieldset>
        <fieldset><legend>حساب المشرف (أنت)</legend>
            <div class="cols">
                <label>اسم المستخدم<input name="admin_user" dir="ltr" value="<?= e($old['admin_user'] ?? '') ?>" required minlength="3" maxlength="40" autocomplete="username"></label>
                <label>كلمة المرور<input name="admin_password" type="password" dir="ltr" required minlength="10" autocomplete="new-password"><small>10 أحرف على الأقل.</small></label>
                <label>كلمة المرور مرة ثانية<input name="admin_password_2" type="password" dir="ltr" required minlength="10" autocomplete="new-password"></label>
            </div>
        </fieldset>
        <fieldset><legend>كلمة مرور رحمة</legend>
            <label>الكلمة اللي تدخل بها عالمها<input name="access_password" type="text" dir="auto" required minlength="6" autocomplete="off"><small>6 أحرف على الأقل، ومختلفة عن كلمة مرورك.</small></label>
        </fieldset>
        <button class="btn">ثبّت الموقع</button>
    </form>
</main>
</body></html>
