<?php
/** Media picker. Needs: $field, $kind, $current (media id), $label */
use App\Models\Media;
$library = Media::ofKind($kind);
$key = Media::key($current);
?>
<fieldset class="media-field">
    <legend><?= e($label) ?></legend>
    <?php if ($key): ?>
        <?php if ($kind === 'image'): ?><img class="media-now" src="<?= e(url("/media/$key?thumb=1")) ?>" alt="الصورة الحالية">
        <?php else: ?><audio controls preload="none" src="<?= e(url("/media/$key")) ?>"></audio><?php endif ?>
    <?php endif ?>
    <label>من الوسائط
        <select name="<?= e($field) ?>"><option value="0">بدون</option>
        <?php foreach ($library as $m): ?><option value="<?= (int) $m['id'] ?>" <?= (int) $m['id'] === (int) $current ? 'selected' : '' ?>><?= e($m['title'] ?: 'ملف ' . $m['id']) ?></option><?php endforeach ?>
        </select>
    </label>
    <label>أو ارفع ملفًا جديدًا
        <input type="file" name="<?= e($field) ?>_file" accept="<?= $kind === 'image' ? 'image/jpeg,image/png,image/webp' : '.m4a,.mp3,.aac,.wav,audio/mp4,audio/mpeg' ?>">
        <small><?= $kind === 'image' ? 'JPG أو PNG أو WebP.' : 'M4A أو MP3 أو AAC أو WAV. تسجيل «المذكرات الصوتية» في الآيفون يشتغل مباشرة.' ?></small>
    </label>
</fieldset>
