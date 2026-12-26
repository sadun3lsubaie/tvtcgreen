<p>مكتوب <strong><?= $counts['written'] ?></strong> من <?= $counts['total'] ?>، والظاهر لها <strong><?= $counts['live'] ?></strong>. البطاقة الفارغة ما تظهر. <a href="<?= e(url('/#reasons')) ?>" target="_blank" rel="noopener">معاينة</a></p>
<details class="panel" <?= $counts['written'] < 5 ? 'open' : '' ?>><summary>أضف أسبابًا كثيرة مرة وحدة</summary>
    <form method="post" action="<?= e(url('/admin/reasons/fill')) ?>" class="stack" data-dirty><?= csrf_field() ?>
        <label>كل سبب في سطر<textarea name="lines" rows="8" required></textarea><small>تنكتب في أول البطاقات الفارغة بالترتيب.</small></label><button class="btn">أضف الأسباب</button>
    </form>
</details>
<form method="post" action="<?= e(url('/admin/reasons')) ?>" id="reasons-form" data-dirty>
    <?= csrf_field() ?><input type="hidden" name="page" value="<?= $pageNo ?>">
    <?php foreach ($reasons as $i => $r): $id = (int) $r['id']; $n = $offset + $i + 1; ?>
    <div class="reason-row<?= $r['is_milestone'] ? ' gold' : '' ?>" id="reason-<?= $id ?>">
        <b><?= $n ?></b>
        <textarea name="reasons[<?= $id ?>][body]" rows="2" maxlength="600" aria-label="السبب <?= $n ?>"><?= e($r['body']) ?></textarea>
        <div class="reason-tools">
            <label class="check"><input type="checkbox" name="reasons[<?= $id ?>][is_active]" value="1" <?= $r['is_active'] ? 'checked' : '' ?>> ظاهر</label>
            <label class="check"><input type="checkbox" name="reasons[<?= $id ?>][is_milestone]" value="1" <?= $r['is_milestone'] ? 'checked' : '' ?>> ذهبية</label>
            <label class="pos"><span class="sr">موضع السبب <?= $n ?></span><input type="number" form="move-<?= $id ?>" name="position" value="<?= $n ?>" min="1" max="<?= $counts['total'] ?>"></label>
            <button class="small" form="move-<?= $id ?>">انقل</button>
            <button class="small danger" form="delete-<?= $id ?>">احذف</button>
        </div>
    </div>
    <?php endforeach ?>
    <div class="save-bar"><button class="btn">احفظ هذي الصفحة</button></div>
</form>
<?php foreach ($reasons as $r): $id = (int) $r['id']; ?>
<form method="post" id="move-<?= $id ?>" action="<?= e(url("/admin/reasons/$id/move")) ?>" data-leave-check><?= csrf_field() ?></form>
<form method="post" id="delete-<?= $id ?>" action="<?= e(url("/admin/reasons/$id/delete")) ?>" data-confirm="تحذف البطاقة؟" data-leave-check><?= csrf_field() ?><input type="hidden" name="page" value="<?= $pageNo ?>"></form>
<?php endforeach ?>
<nav class="pager" aria-label="صفحات الأسباب"><?php for ($p = 1; $p <= $pages; $p++): ?><a href="?page=<?= $p ?>" <?= $p === $pageNo ? 'aria-current="page"' : '' ?>><?= $p ?></a><?php endfor ?></nav>
<form method="post" action="<?= e(url('/admin/reasons/add')) ?>"><?= csrf_field() ?><button class="small">أضف بطاقة فارغة</button></form>
<section class="panel"><h2>رسائل الطريق والختام</h2>
<form method="post" action="<?= e(url('/admin/reasons/final')) ?>" class="stack" data-dirty><?= csrf_field() ?><label>تظهر لما تكتشف كل الأسباب<textarea name="reasons_final" rows="3" maxlength="1000"><?= e($final) ?></textarea></label><label>رسائل الطريق (كل رسالة في سطر)<textarea name="reasons_notes" rows="5" maxlength="1500"><?= e($notes) ?></textarea><small>تظهر بالترتيب بعد 10 و25 و50 و75 و90 بطاقة.</small></label><button class="btn">احفظ الرسائل</button></form></section>
