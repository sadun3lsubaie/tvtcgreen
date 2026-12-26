<form method="post" action="<?= e(url($id ? "/admin/game/$id" : '/admin/game/new')) ?>" class="panel stack" data-dirty>
    <?= csrf_field() ?>
    <?php if ($error): ?><p class="flash flash-error" role="alert"><?= e($error) ?></p><?php endif ?>
    <?php if ($q['is_placeholder']): ?><p class="flash flash-warn">هذي مسودة. غيّر النص، ثم احفظ حتى تظهر لفطوم.</p><?php endif ?>
    <label>السؤال<textarea name="question" rows="2" maxlength="300" required><?= e($q['question']) ?></textarea></label>
    <fieldset><legend>الخيارات (حدد الصحيح)</legend>
        <?php for ($i = 0; $i < 4; $i++): $a = $q['answers'][$i] ?? ['answer' => '', 'is_correct' => 0]; ?>
        <div class="answer-row"><input type="radio" name="correct" value="<?= $i ?>" aria-label="الخيار <?= $i + 1 ?> هو الصحيح" <?= $a['is_correct'] ? 'checked' : '' ?>><input name="answers[<?= $i ?>]" value="<?= e($a['answer']) ?>" maxlength="200" aria-label="نص الخيار <?= $i + 1 ?>" placeholder="الخيار <?= $i + 1 ?><?= $i > 1 ? ' (اختياري)' : '' ?>"></div>
        <?php endfor ?>
        <small>يتغير ترتيب الخيارات في كل جولة.</small>
    </fieldset>
    <label class="check"><input type="checkbox" name="is_active" value="1" <?= $q['is_active'] || $q['is_placeholder'] ? 'checked' : '' ?>> ظاهر لفطوم</label>
    <div class="row"><button class="btn">احفظ السؤال</button><a href="<?= e(url('/admin/game')) ?>">رجوع</a></div>
</form>
