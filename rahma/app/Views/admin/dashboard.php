<dl class="stats">
    <?php foreach ($stats as [$label, $value, $path]): ?><a href="<?= e(url("/admin/$path")) ?>"><dt><?= e($label) ?></dt><dd><?= e($value) ?></dd></a><?php endforeach ?>
</dl>
<div class="two">
<section class="panel"><h2>رحلة رحمة</h2>
    <p>الرسائل اللي اكتشفتها: <?= (int) $found ?></p>
    <?php if (!$progress): ?><p class="muted">ما زارت العالم إلى الآن.</p><?php endif ?>
    <ul class="log"><?php foreach ($progress as $p): ?><li><span><?= e($p['title']) ?> (<?= (int) $p['visits'] ?>)</span><time dir="ltr"><?= e(local_time($p['last_visited_at'])) ?></time></li><?php endforeach ?></ul>
    <form method="post" action="<?= e(url('/admin/progress/reset')) ?>" data-confirm="ترجع كل الأسرار مخفية من جديد؟"><?= csrf_field() ?><button class="small danger">رجّع الرحلة للبداية</button></form>
</section>
<section class="panel"><h2>آخر التعديلات</h2>
    <?php if (!$activity): ?><p class="muted">ما فيه تعديلات إلى الآن.</p><?php endif ?>
    <ul class="log"><?php foreach ($activity as $a): ?><li><span><?= e($a['action']) ?></span><time dir="ltr"><?= e(local_time($a['created_at'])) ?></time></li><?php endforeach ?></ul>
    <h2>آخر عمليات الدخول</h2><?php require __DIR__ . '/logins.php' ?>
</section>
</div>
