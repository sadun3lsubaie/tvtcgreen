<form method="post" enctype="multipart/form-data" class="panel stack" data-dirty data-upload>
    <?= csrf_field() ?>
    <label class="check"><input type="checkbox" name="is_enabled" value="1" <?= $s['is_enabled'] ? 'checked' : '' ?>> المفاجأة مفعّلة</label>
    <p class="muted">إذا ما كتبت محتوى، ما تظهر المفاجأة لفطوم. في المعاينة تكون مفتوحة لك دائمًا.</p>
    <fieldset><legend>متى تنفتح؟</legend>
        <label class="check"><input type="radio" name="unlock_mode" value="explore" <?= $s['unlock_mode'] === 'explore' ? 'checked' : '' ?>> بعد ما تزور الأقسام</label>
        <label>عدد الأقسام المطلوبة<input type="number" name="required_sections" min="1" max="6" value="<?= (int) $s['required_sections'] ?>"><small>الأقسام الظاهرة الآن: <?= $enabled ?>. إذا كان العدد أكبر من الظاهر، يكفي الظاهر.</small></label>
        <label class="check"><input type="radio" name="unlock_mode" value="date" <?= $s['unlock_mode'] === 'date' ? 'checked' : '' ?>> في تاريخ محدد (توقيت الرياض)</label>
        <label><span class="sr">تاريخ الفتح</span><input type="datetime-local" name="unlock_at" value="<?= e(local_time($s['unlock_at'], 'Y-m-d\TH:i')) ?>"></label>
        <label class="check"><input type="radio" name="unlock_mode" value="always" <?= $s['unlock_mode'] === 'always' ? 'checked' : '' ?>> مفتوحة دائمًا</label>
    </fieldset>
    <label>العنوان<input name="title" value="<?= e($s['title']) ?>" maxlength="160"></label>
    <?php $field = 'message'; $value = $s['message']; $label = 'الرسالة السرية'; $rows = 8; $max = 8000; require __DIR__ . '/editor.php' ?>
    <div class="cols">
        <?php $field = 'photo_media_id'; $kind = 'image'; $current = $s['photo_media_id']; $label = 'صورة خاصة (اختياري)'; require __DIR__ . '/media_field.php' ?>
        <?php $field = 'audio_media_id'; $kind = 'audio'; $current = $s['audio_media_id']; $label = 'رسالة صوتية (اختياري)'; require __DIR__ . '/media_field.php' ?>
    </div>
    <div class="row"><button class="btn">احفظ المفاجأة</button><a href="<?= e(url('/#surprise')) ?>" target="_blank" rel="noopener">معاينة</a></div>
</form>
<form method="post" action="<?= e(url('/admin/surprise/reset')) ?>" class="panel" data-confirm="ترجع تقدم فطوم إلى البداية؟"><?= csrf_field() ?><p>جرّبت الموقع بكلمة مرور فطوم؟ رجّع التقدم إلى الصفر قبل ما ترسله لها.</p><button class="small">ابدأ التقدم من الصفر</button></form>
