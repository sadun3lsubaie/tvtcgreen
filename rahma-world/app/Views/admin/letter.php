<form method="post" enctype="multipart/form-data" class="panel stack" data-dirty data-upload>
    <?= csrf_field() ?>
    <label>العنوان<input name="title" value="<?= e($letter['title']) ?>" maxlength="160"></label>
    <?php $field = 'body'; $value = $letter['body']; $label = 'نص الرسالة'; $rows = 16; $max = 15000; require __DIR__ . '/editor.php' ?>
    <label>التوقيع<input name="signature" value="<?= e($letter['signature']) ?>" maxlength="160"></label>
    <label>الجملة بعد ما تختم الرسالة<input name="letter_seal" value="<?= e(\App\Models\Settings::get('letter_seal')) ?>" maxlength="200"></label>
    <div class="cols">
        <?php $field = 'photo_media_id'; $kind = 'image'; $current = $letter['photo_media_id']; $label = 'صورة مع الرسالة (اختياري)'; require __DIR__ . '/media_field.php' ?>
    </div>
    <div class="row"><button class="btn">احفظ الرسالة</button><a href="<?= e(url('/#letter')) ?>" target="_blank" rel="noopener">معاينة</a></div>
</form>
