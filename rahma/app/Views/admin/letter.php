<form method="post" enctype="multipart/form-data" class="panel stack" data-dirty data-upload>
    <?= csrf_field() ?>
    <label>العنوان<input name="title" value="<?= e($letter['title']) ?>" maxlength="160"></label>
    <?php $field = 'body'; $value = $letter['body']; $label = 'نص الرسالة'; $rows = 18; $max = 30000; require __DIR__ . '/editor.php' ?>
    <label>التوقيع<input name="signature" value="<?= e($letter['signature']) ?>" maxlength="160"></label>
    <label>الرسالة المخفية بعد النهاية<textarea name="hidden_message" rows="3" maxlength="2000"><?= e($letter['hidden_message']) ?></textarea></label>
    <div class="cols">
        <?php $field = 'photo_media_id'; $kind = 'image'; $current = $letter['photo_media_id']; $label = 'صورة (اختياري)'; require __DIR__ . '/media_field.php' ?>
        <?php $field = 'voice_media_id'; $kind = 'audio'; $current = $letter['voice_media_id']; $label = 'تسجيل صوتك (اختياري)'; require __DIR__ . '/media_field.php' ?>
    </div>
    <div class="row"><button class="btn">احفظ الرسالة</button><a href="<?= e(url('/#letter')) ?>" target="_blank" rel="noopener">معاينة القصر</a></div>
</form>
