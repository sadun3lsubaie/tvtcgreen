<div class="two">
<?php foreach (['visitor' => ['كلمة مرور فطوم', 'بعد التغيير تحتاج تدخل بالكلمة الجديدة.', 6], 'admin' => ['كلمة مرور المشرف', 'بعد التغيير تنتهي جلساتك في الأجهزة الثانية.', 10]] as $role => [$h, $hint, $min]): ?>
<form method="post" class="panel stack" autocomplete="off"><?= csrf_field() ?><input type="hidden" name="role" value="<?= $role ?>">
    <h2><?= $h ?></h2><p class="muted"><?= $hint ?></p>
    <label>كلمة مرورك الحالية (المشرف)<input type="password" name="current_password" required autocomplete="current-password" dir="ltr"></label>
    <label>الكلمة الجديدة<input type="password" name="new_password" required minlength="<?= $min ?>" autocomplete="new-password" dir="ltr"><small><?= $min ?> أحرف على الأقل.</small></label>
    <label>الكلمة الجديدة مرة ثانية<input type="password" name="new_password_2" required minlength="<?= $min ?>" autocomplete="new-password" dir="ltr"></label>
    <button class="btn">غيّر الكلمة</button>
</form>
<?php endforeach ?>
</div>
