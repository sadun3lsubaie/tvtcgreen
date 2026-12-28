<p><a class="btn" href="<?= e(url('/admin/messages/new')) ?>">اكتب رسالة جديدة</a> <span class="muted"><?= (int) $counts['active'] ?> رسالة فعالة من <?= (int) $counts['total'] ?>.</span></p>
<form method="get" class="panel cols">
    <label>التصنيف<select name="category"><option value="0">الكل</option><?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>" <?= (int) $c['id'] === $filter['category'] ? 'selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach ?></select></label>
    <label>المكان<select name="environment"><option value="0">الكل</option><?php foreach ($environments as $v): ?><option value="<?= (int) $v['id'] ?>" <?= (int) $v['id'] === $filter['environment'] ? 'selected' : '' ?>><?= e($v['title']) ?></option><?php endforeach ?></select></label>
    <label>كلمة في الرسالة<input name="q" value="<?= e($filter['q']) ?>" maxlength="100"></label>
    <div class="row"><button class="btn">ابحث</button></div>
</form>
<?php if (!$rows): ?><p class="blank">ما فيه رسائل بهذا البحث.</p><?php endif ?>
<?php foreach ($rows as $m): $id = (int) $m['id']; ?>
<article class="panel" id="m-<?= $id ?>">
    <?php if ($m['title'] !== ''): ?><h2><?= e($m['title']) ?></h2><?php endif ?>
    <p><?= e(mb_strimwidth($m['body'], 0, 220, '…')) ?></p>
    <p class="muted"><?= e($m['category'] ?? 'بدون تصنيف') ?>، <?= $m['place'] ? e($m['environment'] . ': ' . $m['place']) : 'بدون مكان، فما تظهر لها' ?><?= $m['unlock_after'] ? '، بعد ' . (int) $m['unlock_after'] . ' اكتشاف' : '' ?><?= $m['is_active'] ? '' : '، متوقفة' ?></p>
    <div class="row row-end">
        <a class="small" href="<?= e(url("/admin/messages/$id")) ?>">عدّل</a>
        <form method="post" action="<?= e(url("/admin/messages/$id/move")) ?>" class="move"><?= csrf_field() ?><input type="hidden" name="page" value="<?= $pageNo ?>"><button name="direction" value="up" class="small" aria-label="نقل إلى الأعلى">أعلى</button><button name="direction" value="down" class="small" aria-label="نقل إلى الأسفل">أسفل</button></form>
        <form method="post" action="<?= e(url("/admin/messages/$id/delete")) ?>" data-confirm="تحذف الرسالة نهائيًا؟"><?= csrf_field() ?><button class="small danger">احذف</button></form>
    </div>
</article>
<?php endforeach ?>
<nav class="pager" aria-label="الصفحات"><?php $q = http_build_query(array_filter($filter)); if ($pageNo > 1): ?><a href="?<?= e($q) ?>&amp;page=<?= $pageNo - 1 ?>">السابق</a><?php endif ?><span><?= $pageNo ?> من <?= $pages ?></span><?php if ($pageNo < $pages): ?><a href="?<?= e($q) ?>&amp;page=<?= $pageNo + 1 ?>">التالي</a><?php endif ?></nav>
<form method="post" action="<?= e(url('/admin/messages/many')) ?>" class="panel stack" data-dirty><?= csrf_field() ?>
    <h2>أضف رسائل كثيرة مرة وحدة</h2>
    <label>كل رسالة في سطر<textarea name="lines" rows="6" required></textarea></label>
    <div class="cols"><label>التصنيف<select name="category_id"><?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>"><?= e($c['name']) ?></option><?php endforeach ?></select></label>
    <label>المكان<select name="location_id"><option value="0">بدون مكان</option><?php $selected = 0; require __DIR__ . '/place_options.php' ?></select></label></div>
    <button class="btn">أضف الرسائل</button>
</form>
