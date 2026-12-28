<?php
use App\Core\Request;
use App\Core\Session;

$menu = ['' => 'الرئيسية', 'gallery' => 'المعرض', 'game' => 'اللعبة', 'reasons' => 'الأسباب', 'garden' => 'البستان', 'letter' => 'الرسالة', 'birthday' => 'يوم الميلاد', 'new-year' => 'السنة الجديدة', 'surprise' => 'المفاجأة الأخيرة', 'media' => 'الوسائط', 'sections' => 'الأقسام', 'settings' => 'الإعدادات', 'passwords' => 'كلمات المرور', 'logs' => 'السجلات'];
$here = explode('/', trim(substr(Request::path(), 6), '/'))[0];
?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title><?= e($title) ?> | لوحة تحكم RAHMA</title>
<link rel="icon" type="image/svg+xml" href="<?= e(asset('images/icon.svg')) ?>">
<link rel="stylesheet" href="<?= e(asset('css/fonts.css')) ?>"><link rel="stylesheet" href="<?= e(asset('css/admin.css')) ?>">
</head>
<body>
<a class="skip" href="#content">انتقل إلى المحتوى</a>
<header class="side">
    <div class="side-head"><a class="side-brand" href="<?= e(url('/admin')) ?>" dir="ltr">RAHMA</a><button type="button" class="side-toggle" aria-expanded="false" aria-controls="menu">القائمة</button></div>
    <nav id="menu" aria-label="لوحة التحكم">
        <?php foreach ($menu as $path => $label): ?><a href="<?= e(url("/admin/$path")) ?>" <?= $here === $path ? 'aria-current="page"' : '' ?>><?= e($label) ?></a><?php endforeach ?>
        <a class="side-preview" href="<?= e(url('/')) ?>" target="_blank" rel="noopener">معاينة الموقع</a>
        <form method="post" action="<?= e(url('/admin/logout')) ?>"><?= csrf_field() ?><button>تسجيل الخروج</button></form>
    </nav>
</header>
<main id="content">
    <h1><?= e($title) ?></h1>
    <div role="status"><?php foreach (Session::takeFlash() as [$type, $msg]): ?><p class="flash flash-<?= e($type) ?>"><?= e($msg) ?></p><?php endforeach ?></div>
    <?= $content ?>
</main>
<script type="module" src="<?= e(asset('js/admin.js')) ?>"></script>
</body></html>
