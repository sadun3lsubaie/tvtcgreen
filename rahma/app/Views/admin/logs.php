<div class="two">
<section class="panel"><h2>التعديلات</h2><ul class="log"><?php foreach ($activity as $a): ?><li><span><?= e($a['action']) ?></span><time dir="ltr"><?= e(local_time($a['created_at'])) ?></time></li><?php endforeach ?></ul></section>
<section class="panel"><h2>عمليات الدخول</h2><?php require __DIR__ . '/logins.php' ?></section>
</div>
<nav class="pager" aria-label="صفحات السجل"><?php if ($pageNo > 1): ?><a href="?page=<?= $pageNo - 1 ?>">الأحدث</a><?php endif ?><?php if (count($activity) === 50 || count($logins) === 50): ?><a href="?page=<?= $pageNo + 1 ?>">الأقدم</a><?php endif ?></nav>
