<section class="panel"><h2>المستويات العشرة</h2>
<p>جملة تظهر لفطوم بعد كل مستوى. إذا تركت خانة فارغة ترجع الجملة الأصلية.</p>
<form method="post" action="<?= e(url('/admin/game/levels')) ?>" class="stack" data-dirty><?= csrf_field() ?>
    <?php foreach (['صيد القلوب', 'السؤال الصعب', 'ذاكرة القلب', 'صحّيه من النوم', 'فقّعي الزعل', 'رتّبي الاعتراف', 'وين قلبي؟', 'مقياس الحب', 'طيارتي لك', 'القلب الأخير'] as $i => $name): $k = 'level_' . ($i + 1); ?>
    <label><?= $i + 1 ?>. <?= e($name) ?><input name="<?= $k ?>" value="<?= e($settings[$k]) ?>" maxlength="300"></label>
    <?php endforeach ?>
    <label>رسالة النهاية بعد المستوى العاشر<textarea name="levels_final" rows="4" maxlength="1000"><?= e($settings['levels_final']) ?></textarea></label>
    <button class="btn">احفظ المستويات</button>
</form></section>
<h2>جولة الأسئلة</h2>
<p><a class="btn" href="<?= e(url('/admin/game/new')) ?>">أضف سؤالًا</a></p>
<?php if (!$questions): ?><p class="blank">ما فيه أسئلة. أضف أول سؤال.</p><?php endif ?>
<?php foreach ($questions as $q): $id = (int) $q['id']; ?>
<article class="panel" id="q-<?= $id ?>">
    <h2><?= e($q['question']) ?></h2>
    <p><?php if ($q['is_placeholder']): ?><span class="tag tag-draft">مسودة، لازم تكتبها</span><?php elseif (!$q['is_active']): ?><span class="tag">مخفي</span><?php else: ?><span class="tag tag-ok">ظاهر</span><?php endif ?></p>
    <ol class="answers"><?php foreach ($q['answers'] as $a): ?><li class="<?= $a['is_correct'] ? 'correct' : '' ?>"><?= e($a['answer']) ?><?= $a['is_correct'] ? ' (الصحيحة)' : '' ?></li><?php endforeach ?></ol>
    <div class="row row-end">
        <a class="small" href="<?= e(url("/admin/game/$id")) ?>">عدّل</a>
        <?php $moveUrl = "/admin/game/$id/move"; require __DIR__ . '/move.php' ?>
        <form method="post" action="<?= e(url("/admin/game/$id/delete")) ?>" data-confirm="تحذف السؤال؟"><?= csrf_field() ?><button class="small danger">احذف</button></form>
    </div>
</article>
<?php endforeach ?>
<section class="panel"><h2>رسائل النتيجة</h2>
<form method="post" action="<?= e(url('/admin/game/messages')) ?>" class="stack" data-dirty><?= csrf_field() ?>
    <label>أقل من النصف<input name="game_msg_low" value="<?= e($settings['game_msg_low']) ?>" maxlength="300"></label>
    <label>النصف أو أكثر<input name="game_msg_mid" value="<?= e($settings['game_msg_mid']) ?>" maxlength="300"></label>
    <label>كل الإجابات صحيحة<input name="game_msg_high" value="<?= e($settings['game_msg_high']) ?>" maxlength="300"></label>
    <label>المفاجأة بعد نهاية اللعبة<textarea name="game_reward" rows="3" maxlength="2000"><?= e($settings['game_reward']) ?></textarea><small>تظهر بعد إكمال اللعبة، مهما كانت النتيجة. إذا تركتها فارغة ما يظهر زر المفاجأة.</small></label>
    <button class="btn">احفظ الرسائل</button>
</form></section>
<?php if ($rounds): ?><section class="panel"><h2>آخر الجولات</h2><ul class="log"><?php foreach ($rounds as $r): ?><li><span><?= (int) $r['score'] ?> من <?= (int) $r['total'] ?></span><time dir="ltr"><?= e(local_time($r['completed_at'])) ?></time></li><?php endforeach ?></ul></section><?php endif ?>
