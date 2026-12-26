<section class="panel">
    <h2>ارفع صورًا</h2>
    <form method="post" action="<?= e(url('/admin/gallery/upload')) ?>" enctype="multipart/form-data" class="stack" data-upload>
        <?= csrf_field() ?>
        <div class="cols">
            <label>الصور<input type="file" name="photos[]" multiple required accept="image/jpeg,image/png,image/webp"><small>تقدر تختار عدة صور. الموقع يحذف بيانات الموقع الجغرافي من الصورة.</small></label>
            <label>التصنيف (اختياري)<input name="category" list="cats" maxlength="60"></label>
        </div>
        <button class="btn">ارفع الصور</button>
    </form>
    <datalist id="cats"><?php foreach ($categories as $c): ?><option value="<?= e($c['name']) ?>"><?php endforeach ?></datalist>
</section>
<?php if ($starter): ?>
<section class="panel">
    <h2>صور جاهزة لعالمها</h2>
    <p>صور طبيعة حقيقية ومجانية، مع تعليقاتها. ما فيها أشخاص. تقدر تعدّلها أو تحذفها مثل أي صورة.</p>
    <form method="post" action="<?= e(url('/admin/gallery/starter')) ?>"><?= csrf_field() ?><button class="btn">أضف الصور الجاهزة (<?= $starter ?>)</button></form>
</section>
<?php endif ?>
<?php if (!$photos): ?><p class="blank">ما فيه صور في المعرض. ارفع أول صورة من الأعلى.</p><?php endif ?>
<div class="photo-list">
<?php foreach ($photos as $p): $id = (int) $p['id']; ?>
<article class="panel photo-row" id="photo-<?= $id ?>">
    <img src="<?= e(url('/media/' . $p['public_id'] . '?thumb=1')) ?>" alt="<?= e($p['caption'] ?: $p['title']) ?>" loading="lazy" width="<?= (int) $p['width'] ?>" height="<?= (int) $p['height'] ?>">
    <div>
        <form method="post" action="<?= e(url("/admin/gallery/$id/save")) ?>" class="stack" data-dirty>
            <?= csrf_field() ?>
            <label>التعليق<input name="caption" value="<?= e($p['caption']) ?>" maxlength="300"></label>
            <label>كلمة خاصة تظهر لما تفتح الصورة (اختياري)<textarea name="note" rows="2" maxlength="3000"><?= e($p['note']) ?></textarea></label>
            <div class="cols">
                <label>التصنيف<input name="category" list="cats" value="<?= e($p['category']) ?>" maxlength="60"></label>
                <label>التاريخ (اختياري)<input type="date" name="happened_on" value="<?= e($p['happened_on']) ?>"></label>
            </div>
            <div class="row">
                <label class="check"><input type="checkbox" name="is_active" value="1" <?= $p['is_active'] ? 'checked' : '' ?>> ظاهرة</label>
                <label class="check"><input type="checkbox" name="is_favorite" value="1" <?= $p['is_favorite'] ? 'checked' : '' ?>> مفضلة</label>
                <button class="btn">احفظ</button>
            </div>
        </form>
        <div class="row row-end">
            <?php $moveUrl = "/admin/gallery/$id/move"; require __DIR__ . '/move.php' ?>
            <form method="post" action="<?= e(url("/admin/gallery/$id/remove")) ?>"><?= csrf_field() ?><button class="small">أزلها من المعرض</button></form>
            <form method="post" action="<?= e(url("/admin/gallery/$id/remove")) ?>" data-confirm="تحذف الصورة وملفها نهائيًا؟"><?= csrf_field() ?><input type="hidden" name="with_file" value="1"><button class="small danger">احذفها نهائيًا</button></form>
        </div>
    </div>
</article>
<?php endforeach ?>
</div>
