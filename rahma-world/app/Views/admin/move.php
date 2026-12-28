<?php /* Needs: $moveUrl */ ?>
<form method="post" action="<?= e(url($moveUrl)) ?>" class="move"><?= csrf_field() ?><button name="direction" value="up" class="small" aria-label="نقل إلى الأعلى">أعلى</button><button name="direction" value="down" class="small" aria-label="نقل إلى الأسفل">أسفل</button></form>
