<form method="post" class="stack" data-dirty><?= csrf_field() ?>
<section class="panel stack"><h2>النصوص</h2>
    <div class="cols"><label>الاسم بالعربي<input name="name_ar" value="<?= e($s['name_ar']) ?>" maxlength="40" required></label><label>الاسم بالإنجليزي<input name="name_en" value="<?= e($s['name_en']) ?>" maxlength="40" dir="ltr"></label><label>عنوان الصفحة<input name="site_title" value="<?= e($s['site_title']) ?>" maxlength="80"></label></div>
    <label>جملة صفحة الدخول<input name="gate_line" value="<?= e($s['gate_line']) ?>" maxlength="300"></label>
    <label>السطر الصغير تحتها<input name="gate_support" value="<?= e($s['gate_support']) ?>" maxlength="300" dir="auto"></label>
    <label>كلام البداية<textarea name="opening" rows="4"><?= e($s['opening']) ?></textarea><small>كل سطر يظهر لحاله.</small></label>
    <label>زر البداية<input name="start_button" value="<?= e($s['start_button']) ?>" maxlength="60"></label>
    <label>الأمنيات<textarea name="wishes" rows="6"><?= e($s['wishes']) ?></textarea><small>كل أمنية في سطر. تطلع لا لمست السما في غرفة الفوانيس.</small></label>
</section>
<section class="panel stack"><h2>الألوان والحركة</h2>
    <div class="cols"><?php foreach (['color_night' => 'لون الليل', 'color_pearl' => 'لون الكلام', 'color_rose' => 'الوردي', 'color_gold' => 'الذهبي'] as $k => $l): ?><label><?= $l ?><input type="color" name="<?= $k ?>" value="<?= e($s[$k]) ?>"></label><?php endforeach ?></div>
    <div class="cols"><?php foreach (['font' => ['خط الكلام', ['ruqaa' => 'رقعة', 'plex' => 'عصري']], 'motion' => ['قوة الحركة', ['full' => 'كاملة', 'light' => 'هادية']], 'quality' => ['جودة العالم', ['auto' => 'تلقائي', 'high' => 'أعلى جودة', 'light' => 'خفيف', 'still' => 'بدون ثلاثي الأبعاد']], 'sound' => ['الصوت أول ما تدخل', ['on' => 'شغال بعد ما تضغط', 'off' => 'مقفل']]] as $k => [$l, $opts]): ?><label><?= $l ?><select name="<?= $k ?>"><?php foreach ($opts as $o => $t): ?><option value="<?= $o ?>" <?= $s[$k] === $o ? 'selected' : '' ?>><?= $t ?></option><?php endforeach ?></select></label><?php endforeach ?></div>
</section>
<div class="row"><button class="btn">احفظ</button><button name="reset_colors" value="1" class="small" formnovalidate>رجّع الألوان الأصلية</button></div>
</form>
