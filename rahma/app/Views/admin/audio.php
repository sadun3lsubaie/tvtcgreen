<p>إذا ما اخترت ملفًا، العالم يعزف صوته الخاص من نفسه. ارفع الملفات من <a href="<?= e(url('/admin/media')) ?>">الوسائط</a>، ثم اخترها هنا. استخدم فقط ملفات تملك حق استخدامها.</p>
<form method="post" class="panel stack"><?= csrf_field() ?>
<?php foreach ([['id' => 0, 'title' => 'كل العالم'], ...$environments] as $v): $id = (int) $v['id']; $t = $tracks[$id] ?? null; ?>
    <fieldset><legend><?= e($v['title']) ?></legend><div class="cols">
        <label>الملف<select name="tracks[<?= $id ?>][media]"><option value="0">الصوت الأصلي</option><?php foreach ($files as $f): ?><option value="<?= (int) $f['id'] ?>" <?= $t && (int) $f['id'] === (int) $t['media_id'] ? 'selected' : '' ?>><?= e($f['title'] ?: 'ملف ' . $f['id']) ?></option><?php endforeach ?></select></label>
        <label>مستوى الصوت<input type="range" name="tracks[<?= $id ?>][volume]" min="0" max="100" value="<?= (int) ($t['volume'] ?? 60) ?>"></label>
    </div></fieldset>
<?php endforeach ?>
<button class="btn">احفظ الأصوات</button></form>
