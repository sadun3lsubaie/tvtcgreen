<form method="post" class="panel" id="sections-form" data-dirty><?= csrf_field() ?>
    <?php foreach ($sections as $s): $id = (int) $s['id']; ?>
    <div class="section-row">
        <label class="check"><input type="checkbox" name="sections[<?= $id ?>][is_enabled]" value="1" <?= $s['is_enabled'] ? 'checked' : '' ?>> ظاهر</label>
        <label>العنوان بالعربي<input name="sections[<?= $id ?>][title_ar]" value="<?= e($s['title_ar']) ?>" maxlength="120"></label>
        <label>العنوان بالإنجليزي<input name="sections[<?= $id ?>][title_en]" value="<?= e($s['title_en']) ?>" maxlength="120" dir="ltr"></label>
        <span class="move"><button class="small" form="ms-<?= $id ?>" name="direction" value="up" aria-label="نقل <?= e($s['title_ar']) ?> إلى الأعلى">أعلى</button><button class="small" form="ms-<?= $id ?>" name="direction" value="down" aria-label="نقل <?= e($s['title_ar']) ?> إلى الأسفل">أسفل</button></span>
    </div>
    <?php endforeach ?>
    <button class="btn">احفظ الأقسام</button>
</form>
<?php foreach ($sections as $s): ?><form method="post" id="ms-<?= (int) $s['id'] ?>" action="<?= e(url('/admin/sections/' . (int) $s['id'] . '/move')) ?>" data-leave-check><?= csrf_field() ?></form><?php endforeach ?>
