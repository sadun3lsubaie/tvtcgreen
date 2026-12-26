<?php use App\Models\Section; $left = count(array_filter($todo, static fn ($t) => !$t[1])); ?>
<section class="panel">
    <h2><?= $left ? "باقي $left خطوات قبل ما ترسله لها" : 'كل شيء جاهز. أرسله لها.' ?></h2>
    <ul class="todo">
        <?php foreach ($todo as [$label, $done, $path, $slug]): ?>
        <li class="<?= $done ? 'done' : '' ?>"><a href="<?= e(url("/admin/$path")) ?>"><?= e($label) ?></a><span><?= $done ? 'جاهز' : 'ناقص' ?><?= $slug && !Section::isEnabled($slug) ? '، والقسم مخفي' : '' ?></span></li>
        <?php endforeach ?>
    </ul>
    <p class="muted">القسم الفارغ يظهر لها برسالة لطيفة. تقدر تخفي أي قسم من <a href="<?= e(url('/admin/sections')) ?>">الأقسام</a>.</p>
</section>
<dl class="stats">
    <?php foreach ($stats as [$label, $value, $path]): ?><a href="<?= e(url("/admin/$path")) ?>"><dt><?= e($label) ?></dt><dd><?= e($value) ?></dd></a><?php endforeach ?>
</dl>
<div class="two">
<section class="panel"><h2>آخر التعديلات</h2>
    <?php if (!$activity): ?><p class="muted">ما فيه تعديلات إلى الآن.</p><?php endif ?>
    <ul class="log"><?php foreach ($activity as $a): ?><li><span><?= e($a['action']) ?></span><time dir="ltr"><?= e(local_time($a['created_at'])) ?></time></li><?php endforeach ?></ul>
</section>
<section class="panel"><h2>آخر عمليات الدخول</h2>
    <p class="muted">الأقسام اللي زارتها فطوم: <?= $visited ?></p>
    <?php require __DIR__ . '/logins.php' ?>
</section>
</div>
