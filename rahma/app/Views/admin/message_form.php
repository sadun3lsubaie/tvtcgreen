<?php if ($error): ?><p class="flash flash-error" role="alert"><?= e($error) ?></p><?php endif ?>
<form method="post" class="panel stack" data-dirty><?= csrf_field() ?>
    <label>العنوان (اختياري)<input name="title" value="<?= e($m['title']) ?>" maxlength="160" data-preview="title"></label>
    <label>نص الرسالة<textarea name="body" rows="9" maxlength="8000" required data-preview="body"><?= e($m['body']) ?></textarea><small>سطر فارغ يبدأ فقرة جديدة.</small></label>
    <div class="cols">
        <label>التصنيف<select name="category_id"><option value="0">بدون</option><?php foreach ($categories as $c): ?><option value="<?= (int) $c['id'] ?>" <?= (int) $c['id'] === (int) $m['category_id'] ? 'selected' : '' ?>><?= e($c['name']) ?></option><?php endforeach ?></select></label>
        <label>وين تلقاها رحمة<select name="location_id"><option value="0">بدون مكان (ما تظهر)</option><?php $selected = $m['location_id']; require __DIR__ . '/place_options.php' ?></select><small>المكان الواحد يشيل رسائل كثيرة، وكل زيارة تطلع وحدة جديدة.</small></label>
        <label>شكل الظهور<select name="presentation"><option value="whisper">همسة وسط العالم</option><option value="letter" <?= $m['presentation'] === 'letter' ? 'selected' : '' ?>>رسالة طويلة</option></select></label>
        <label>تظهر بعد كم اكتشاف<input type="number" name="unlock_after" min="0" max="1000" value="<?= (int) $m['unlock_after'] ?>"><small>0 يعني من البداية.</small></label>
    </div>
    <label class="check"><input type="checkbox" name="is_active" value="1" <?= $m['is_active'] ? 'checked' : '' ?>> الرسالة فعالة</label>
    <div class="row"><button class="btn">احفظ</button><a href="<?= e(url('/admin/messages')) ?>">رجوع</a></div>
</form>
<section class="phone" aria-label="معاينة الرسالة"><h2 data-show="title"></h2><p data-show="body"></p></section>
