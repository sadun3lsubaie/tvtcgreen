<section class="panel">
    <h2>ارفع ملفات</h2>
    <div class="cols">
        <form method="post" action="<?= e(url('/admin/media/upload')) ?>" enctype="multipart/form-data" class="stack" data-upload>
            <?= csrf_field() ?><input type="hidden" name="kind" value="image">
            <label>صور<input type="file" name="files[]" multiple required accept="image/jpeg,image/png,image/webp"></label><button class="btn">ارفع الصور</button>
        </form>
        <form method="post" action="<?= e(url('/admin/media/upload')) ?>" enctype="multipart/form-data" class="stack" data-upload>
            <?= csrf_field() ?><input type="hidden" name="kind" value="audio">
            <label>ملفات موسيقى<input type="file" name="files[]" multiple required accept=".m4a,.mp3,.aac,.wav,audio/mp4,audio/mpeg"></label><button class="btn">ارفع الموسيقى</button>
        </form>
    </div>
    <p class="muted">الملفات خاصة. ما يفتحها إلا شخص مسجل الدخول، ورحمة تشوف المستخدم منها فقط.</p>
</section>
<?php foreach (['الصور' => $images, 'الموسيقى' => $audio] as $heading => $items): ?>
<h2><?= $heading ?></h2>
<?php if (!$items): ?><p class="blank">ما فيه ملفات هنا.</p><?php endif ?>
<div class="media-grid">
<?php foreach ($items as $m): $id = (int) $m['id']; $src = url('/media/' . $m['public_id']); ?>
<article class="panel media-item" id="media-<?= $id ?>">
    <?php if ($m['kind'] === 'image'): ?><a href="<?= e($src) ?>" target="_blank" rel="noopener"><img src="<?= e($src . '?thumb=1') ?>" alt="<?= e($m['title']) ?>" loading="lazy"></a>
    <?php else: ?><audio controls preload="none" src="<?= e($src) ?>"></audio><?php endif ?>
    <form method="post" action="<?= e(url("/admin/media/$id/rename")) ?>" class="inline-form"><?= csrf_field() ?><label><span class="sr">الاسم</span><input name="title" value="<?= e($m['title']) ?>" maxlength="160"></label><button class="small">غيّر الاسم</button></form>
    <p class="muted"><?= e(human_size((int) $m['size_bytes'])) ?><?= $m['width'] ? '، ' . (int) $m['width'] . '×' . (int) $m['height'] : '' ?>. <?= $m['usage'] ? 'مستخدم في: ' . e(implode('، ', $m['usage'])) : 'غير مستخدم' ?></p>
    <div class="row row-end">
        <?php if ($m['kind'] === 'image' && !in_array('المعرض', $m['usage'], true)): ?><form method="post" action="<?= e(url("/admin/media/$id/to-gallery")) ?>"><?= csrf_field() ?><button class="small">أضفها للمعرض</button></form><?php endif ?>
        <form method="post" action="<?= e(url("/admin/media/$id/delete")) ?>" data-confirm="<?= e($m['usage'] ? 'الملف مستخدم في: ' . implode('، ', $m['usage']) . '. تحذفه نهائيًا؟' : 'تحذف الملف نهائيًا؟') ?>"><?= csrf_field() ?><button class="small danger">احذف</button></form>
    </div>
</article>
<?php endforeach ?>
</div>
<?php endforeach ?>
