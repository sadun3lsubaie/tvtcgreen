<form method="post" enctype="multipart/form-data" class="panel stack" data-dirty data-upload>
    <?= csrf_field() ?>
    <div class="cols">
        <label>موعد العد التنازلي (توقيت الرياض)<input type="datetime-local" name="countdown_target" value="<?= e($target->format('Y-m-d\TH:i')) ?>" required></label>
        <label>الرقم الكبير<input name="newyear_label" value="<?= e($s['newyear_label']) ?>" maxlength="12" dir="ltr"></label>
    </div>
    <label>العنوان<input name="newyear_title" value="<?= e($s['newyear_title']) ?>" maxlength="160"></label>
    <label>الأمنيات (كل أمنية في سطر)<textarea name="newyear_wishes" rows="6" maxlength="3000"><?= e($s['newyear_wishes']) ?></textarea></label>
    <?php $field = 'newyear_final'; $value = $s['newyear_final']; $label = 'الرسالة الأخيرة'; $rows = 5; $max = 2000; require __DIR__ . '/editor.php' ?>
    <?php $field = 'newyear_audio_id'; $kind = 'audio'; $current = $s['newyear_audio_id']; $label = 'أمنيتك بصوتك (اختياري)'; require __DIR__ . '/media_field.php' ?>
    <div class="row"><button class="btn">احفظ</button><a href="<?= e(url('/#newyear')) ?>" target="_blank" rel="noopener">معاينة قبل الموعد</a><a href="<?= e(url('/?newyear=after#newyear')) ?>" target="_blank" rel="noopener">معاينة بعد الموعد</a></div>
</form>
