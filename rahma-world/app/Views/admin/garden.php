<form method="post" class="panel stack" data-dirty>
    <?= csrf_field() ?>
    <label>كلام الوردات (كل وردة في سطر، وأكثر شي 7)<textarea name="garden_lines" rows="8" maxlength="2000"><?= e($s['garden_lines']) ?></textarea><small>السطر يظهر لما تتفتح الوردة.</small></label>
    <label>الجملة بعد آخر وردة<textarea name="garden_final" rows="2" maxlength="400"><?= e($s['garden_final']) ?></textarea></label>
    <div class="row"><button class="btn">احفظ</button><a href="<?= e(url('/#garden')) ?>" target="_blank" rel="noopener">معاينة</a></div>
</form>
