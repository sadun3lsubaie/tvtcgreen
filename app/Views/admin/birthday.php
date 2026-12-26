<form method="post" enctype="multipart/form-data" class="panel stack" data-dirty data-upload>
    <?= csrf_field() ?>
    <div class="cols">
        <label>تاريخ الميلاد<input type="date" name="birthday_date" value="<?= e($s['birthday_date']) ?>"><small><?= $days === null ? 'غير محدد. الصفحة تشتغل بدون تاريخ، لكن ما يظهر العد.' : ($days === 0 ? 'اليوم يوم ميلادها.' : "باقي $days يوم.") ?></small></label>
        <label>الاسم<input name="birthday_name" value="<?= e($s['birthday_name']) ?>" maxlength="60"></label>
        <label>الكلام على الكيكة<input name="birthday_cake_text" value="<?= e($s['birthday_cake_text']) ?>" maxlength="24"></label>
        <label>عدد الشموع<input type="number" name="birthday_candles" value="<?= e($s['birthday_candles']) ?>" min="1" max="12"></label>
    </div>
    <label>العنوان<input name="birthday_title" value="<?= e($s['birthday_title']) ?>" maxlength="160"></label>
    <?php $field = 'birthday_message'; $value = $s['birthday_message']; $label = 'الرسالة بعد إطفاء الشموع'; $rows = 6; $max = 3000; require __DIR__ . '/editor.php' ?>
    <?php $field = 'birthday_audio_id'; $kind = 'audio'; $current = $s['birthday_audio_id']; $label = 'تهنئتك بصوتك (اختياري)'; require __DIR__ . '/media_field.php' ?>
    <fieldset class="row"><legend>المؤثرات</legend>
        <?php foreach (['confetti' => 'قصاصات ملونة', 'fireworks' => 'ألعاب نارية', 'balloons' => 'بالونات'] as $k => $l): ?><label class="check"><input type="checkbox" name="birthday_<?= $k ?>" value="1" <?= $s["birthday_$k"] === '1' ? 'checked' : '' ?>> <?= $l ?></label><?php endforeach ?>
    </fieldset>
    <div class="row"><button class="btn">احفظ</button><a href="<?= e(url('/#birthday')) ?>" target="_blank" rel="noopener">معاينة</a></div>
</form>
