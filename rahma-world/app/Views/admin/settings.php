<form method="post" enctype="multipart/form-data" class="stack" data-dirty data-upload><?= csrf_field() ?>
<section class="panel stack"><h2>الاسم والنصوص</h2>
    <div class="cols">
        <label>عنوان الموقع<input name="site_title" value="<?= e($s['site_title']) ?>" maxlength="200"></label>
        <label>اسم العرض<input name="display_name" value="<?= e($s['display_name']) ?>" maxlength="200"><small>أول حرف منه يظهر على ختم الرسالة.</small></label>
    </div>
    <?php foreach (['tagline' => 'الشعار', 'gate_message' => 'رسالة شاشة الدخول', 'gate_support' => 'السطر الثاني في شاشة الدخول', 'welcome' => 'رسالة الترحيب'] as $k => $l): ?>
    <div class="cols"><label><?= $l ?> (عربي)<input name="<?= $k ?>_ar" value="<?= e($s[$k . '_ar']) ?>" maxlength="200"></label><label><?= $l ?> (إنجليزي)<input name="<?= $k ?>_en" value="<?= e($s[$k . '_en']) ?>" maxlength="200" dir="ltr"></label></div>
    <?php endforeach ?>
</section>
<section class="panel stack"><h2>الحركة والموسيقى</h2>
    <label>الحركة<select name="motion"><?php foreach (['full' => 'كاملة', 'light' => 'خفيفة (جوالات قديمة)', 'off' => 'بدون حركة'] as $k => $l): ?><option value="<?= $k ?>" <?= $s['motion'] === $k ? 'selected' : '' ?>><?= $l ?></option><?php endforeach ?></select><small>إذا كان «تقليل الحركة» مفعّلًا في جوالها، يوقف الموقع الحركة تلقائيًا.</small></label>
    <label>الموسيقى<select name="music_mode"><?php foreach (['synth' => 'نغمة هادئة جاهزة', 'upload' => 'ملف من عندي', 'off' => 'بدون موسيقى'] as $k => $l): ?><option value="<?= $k ?>" <?= $s['music_mode'] === $k ? 'selected' : '' ?>><?= $l ?></option><?php endforeach ?></select><small>ما تبدأ الموسيقى إلا بعد ما تضغط رحمة زر البداية.</small></label>
    <?php $field = 'music_media_id'; $kind = 'audio'; $current = $s['music_media_id']; $label = 'ملف الموسيقى'; require __DIR__ . '/media_field.php' ?>
</section>
<section class="panel stack"><h2>الألوان</h2><div class="swatches">
    <?php foreach (['midnight' => 'الليل', 'plum' => 'البرقوقي', 'rose' => 'الوردي', 'blush' => 'الوردي الفاتح', 'gold' => 'الذهبي', 'ivory' => 'العاجي', 'lavender' => 'اللافندر'] as $k => $l): ?><label><?= $l ?><input type="color" name="color_<?= $k ?>" value="<?= e(strtolower($s["color_$k"])) ?>"></label><?php endforeach ?>
</div><small>خلّ الليل والبرقوقي غامقين والباقي فاتحًا حتى يبقى النص واضحًا.</small></section>
<div class="save-bar"><button class="btn">احفظ الإعدادات</button></div>
</form>
<form method="post" action="<?= e(url('/admin/settings/colors-reset')) ?>" data-confirm="ترجع الألوان الأصلية؟"><?= csrf_field() ?><button class="small">رجّع الألوان الأصلية</button></form>
