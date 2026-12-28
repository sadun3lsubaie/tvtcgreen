<?php foreach (['world' => 'العوالم', 'room' => 'الغرف السرية'] as $kind => $heading): ?>
<h2><?= $heading ?></h2>
<?php foreach ($all as $v): if ($v['kind'] !== $kind) { continue; } ?>
<article class="panel section-row"><div>
    <h2><a href="<?= e(url('/admin/environments/' . $v['id'])) ?>"><?= e($v['title']) ?></a></h2>
    <p class="muted"><?= $v['is_enabled'] ? 'ظاهر' : 'مخفي' ?>، <?= (int) $v['places'] ?> أماكن.
    <?= match ($v['rule']) { 'count' => 'ينفتح بعد ' . (int) $v['needed'] . ' اكتشاف.', 'location' => 'ينفتح من: ' . e($names[$v['rule_location_id']] ?? 'مكان محذوف') . '.', default => 'مفتوح دايم.' } ?></p></div>
    <?php $moveUrl = '/admin/environments/' . $v['id'] . '/move'; require __DIR__ . '/move.php' ?>
</article>
<?php endforeach; endforeach ?>
