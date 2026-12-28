<form method="post" class="stack" data-dirty><?= csrf_field() ?>
<section class="panel stack">
    <label class="check"><input type="checkbox" name="is_enabled" value="1" <?= $env['is_enabled'] ? 'checked' : '' ?>> ظاهر لها</label>
    <label>الاسم<input name="title" value="<?= e($env['title']) ?>" maxlength="120" required></label>
    <label>جملة الترحيب<input name="welcome" value="<?= e($env['welcome']) ?>" maxlength="400"></label>
    <label>الوصف (يظهر في الخريطة)<input name="description" value="<?= e($env['description']) ?>" maxlength="400"></label>
    <label>الهمسات أثناء الرحلة<textarea name="whispers" rows="7"><?= e($env['whispers']) ?></textarea><small>كل همسة في سطر. تطلع لها وحدة بعد الثانية.</small></label>
</section>
<section class="panel stack"><h2>متى ينفتح</h2>
    <div class="cols">
    <label>الشرط<select name="rule"><option value="none">مفتوح دايم</option><option value="count" <?= $env['rule'] === 'count' ? 'selected' : '' ?>>بعد عدد من الاكتشافات</option><option value="location" <?= $env['rule'] === 'location' ? 'selected' : '' ?>>بعد ما تلقى مكان معين</option></select></label>
    <label>العدد<input type="number" name="needed" min="0" max="500" value="<?= (int) $env['needed'] ?>"></label>
    <label>المكان<select name="rule_location_id"><option value="0">اختر</option><?php $locations = $allPlaces; $selected = $env['rule_location_id']; require __DIR__ . '/place_options.php' ?></select></label>
    </div>
    <?php if ($env['slug'] === 'palace'): ?><p class="muted">في القصر، الشرط يقفل باب الرسالة الأخيرة فقط.</p><?php endif ?>
</section>
<section class="panel stack"><h2>الأماكن المخفية هنا</h2>
<?php foreach ($places as $p): $n = 'places[' . (int) $p['id'] . ']'; ?>
    <fieldset><legend><?= e($p['name']) ?></legend><div class="cols">
        <label>الاسم<input name="<?= $n ?>[name]" value="<?= e($p['name']) ?>" maxlength="120"></label>
        <label>الشكل<select name="<?= $n ?>[object_type]"><?php foreach ($objects as $k => $o): ?><option value="<?= $k ?>" <?= $k === $p['object_type'] ? 'selected' : '' ?>><?= $o ?></option><?php endforeach ?></select></label>
        <label>وقت الظهور (10 إلى 145)<input type="number" name="<?= $n ?>[travel_at]" min="10" max="145" value="<?= (int) $p['travel_at'] ?>"></label>
        <label>يسار أو يمين (-90 إلى 90)<input type="number" name="<?= $n ?>[pos_x]" min="-90" max="90" value="<?= (int) $p['pos_x'] ?>"></label>
        <label>تحت أو فوق (-90 إلى 90)<input type="number" name="<?= $n ?>[pos_y]" min="-90" max="90" value="<?= (int) $p['pos_y'] ?>"></label>
        <label class="check"><input type="checkbox" name="<?= $n ?>[is_enabled]" value="1" <?= $p['is_enabled'] ? 'checked' : '' ?>> ظاهر</label>
    </div><a href="<?= e(url('/admin/messages/new?location=' . $p['id'])) ?>">اكتب رسالة لهذا المكان</a></fieldset>
<?php endforeach ?>
    <label>أضف مكانًا جديدًا<input name="new_place" maxlength="120" placeholder="اسم المكان"></label>
</section>
<div class="row"><button class="btn">احفظ</button><a href="<?= e(url('/admin/environments')) ?>">رجوع</a></div>
</form>
