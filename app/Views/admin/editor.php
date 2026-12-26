<?php /* Needs: $field, $value, $label, $rows, $max */ ?>
<div class="editor"><label for="<?= e($field) ?>"><?= e($label) ?></label>
    <div class="editor-bar" data-editor="<?= e($field) ?>" hidden><button type="button" class="small" data-wrap="**"><strong>عريض</strong></button><button type="button" class="small" data-wrap="*"><em>مائل</em></button><button type="button" class="small" data-line="> ">اقتباس</button><button type="button" class="small" data-insert="&#10;&#10;---&#10;&#10;">فاصل</button></div>
    <textarea id="<?= e($field) ?>" name="<?= e($field) ?>" rows="<?= (int) $rows ?>" maxlength="<?= (int) $max ?>"><?= e($value) ?></textarea>
    <small>سطر فارغ يبدأ فقرة جديدة. **عريض** و *مائل*. أكواد HTML تظهر كنص عادي.</small></div>
