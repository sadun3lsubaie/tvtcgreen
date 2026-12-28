<?php
use App\Models\Section;
use App\Models\Settings;
use App\Services\RichText;

$bySlug = array_column($sections, null, 'slug');
$has = static fn (string $s) => isset($bySlug[$s]);
$title = static fn (string $s) => Section::title($bySlug[$s]);
$name = Settings::get('display_name');
?>
<!DOCTYPE html>
<html lang="<?= locale() ?>" dir="<?= e(t('dir')) ?>" data-motion="<?= e(Settings::get('motion')) ?>">
<head><?php require __DIR__ . '/head.php' ?></head>
<body class="world-body">
<canvas id="stars" aria-hidden="true"></canvas>
<canvas id="sky" aria-hidden="true"></canvas>
<canvas id="sparks" aria-hidden="true"></canvas>
<noscript><p class="noscript"><?= e(t('noscript')) ?></p></noscript>

<?php if ($preview): ?>
<aside class="preview-bar">
    <span><?= e(t('preview')) ?></span>
    <a href="<?= e(url('/?newyear=after#newyear')) ?>"><?= e(t('preview_after')) ?></a>
    <a href="<?= e(url('/admin')) ?>"><?= e(t('preview_back')) ?></a>
</aside>
<?php endif ?>

<header class="top">
    <button type="button" class="quiet icon-btn" id="music" aria-pressed="false" aria-label="<?= e(t('music')) ?>" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/><path class="mute" d="M4 4l16 16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
    </button>
    <span class="top-space"></span>
    <form method="post" action="<?= e(url('/language')) ?>"><?= csrf_field() ?><input type="hidden" name="lang" value="<?= e(t('other_lang_code')) ?>"><button class="quiet" lang="<?= e(t('other_lang_code')) ?>"><?= e(t('other_language')) ?></button></form>
    <?php if (!$preview): ?><form method="post" action="<?= e(url('/logout')) ?>"><?= csrf_field() ?><button class="quiet"><?= e(t('logout')) ?></button></form><?php endif ?>
</header>

<main id="main">
<section class="scene" id="scene-entrance" data-scene="entrance" hidden>
    <div class="form form-entrance" id="form-entrance" data-form="heart" aria-hidden="true"></div>
    <div class="entrance-text">
        <h1 class="sr" tabindex="-1"><?= e($name) ?></h1>
        <p class="entrance-ar" dir="auto"><?= e(Settings::text('welcome')) ?></p>
        <button type="button" class="btn btn-gold" id="discover"><?= e(t('discover')) ?></button>
    </div>
    <button type="button" class="quiet entrance-skip" id="skip"><?= e(t('skip')) ?></button>
</section>

<section class="scene" id="scene-world" data-scene="world" hidden>
    <div class="world-head">
        <p class="world-tagline" dir="auto"><?= e(Settings::text('tagline')) ?></p>
        <?php if ($has('newyear')): ?><a class="year-chip" id="year-chip" href="#newyear" data-go="newyear"><span><?= e(t('chip_label', ['label' => Settings::get('newyear_label')])) ?></span> <b id="chip-time" dir="ltr"></b></a><?php endif ?>
    </div>
    <h1 class="sr" tabindex="-1"><?= e(t('map_title')) ?></h1>
    <nav class="map" id="map" aria-label="<?= e(t('map_title')) ?>" data-count="<?= count($sections) ?>">
<svg viewBox="0 0 100 100" aria-hidden="true" class="map-lines">
            <path class="map-faint" pathLength="100" d="M50.0 28.4L50.01 28.25L50.05 27.8L50.16 27.06L50.37 26.06L50.72 24.83L51.23 23.41L51.91 21.85L52.8 20.19L53.89 18.5L55.2 16.82L56.72 15.21L58.45 13.71L60.37 12.39L62.46 11.29L64.71 10.43L67.07 9.86L69.53 9.59L72.03 9.64L74.54 10.02L77.02 10.72L79.43 11.74L81.72 13.06L83.85 14.66L85.79 16.51L87.49 18.58L88.93 20.85L90.08 23.26L90.92 25.8L91.43 28.43L91.6 31.12L91.43 33.84L90.92 36.56L90.08 39.27L88.93 41.95L87.49 44.58L85.79 47.17L83.85 49.7L81.72 52.17L79.43 54.59L77.02 56.96L74.54 59.28L72.03 61.55L69.53 63.79L67.07 65.98L64.71 68.13L62.46 70.24L60.37 72.29L58.45 74.29L56.72 76.22L55.2 78.06L53.89 79.81L52.8 81.44L51.91 82.93L51.23 84.27L50.72 85.45L50.37 86.43L50.16 87.21L50.05 87.78L50.01 88.12L50.0 88.24L49.99 88.12L49.95 87.78L49.84 87.21L49.63 86.43L49.28 85.45L48.77 84.27L48.09 82.93L47.2 81.44L46.11 79.81L44.8 78.06L43.28 76.22L41.55 74.29L39.63 72.29L37.54 70.24L35.29 68.13L32.93 65.98L30.47 63.79L27.97 61.55L25.46 59.28L22.98 56.96L20.57 54.59L18.28 52.17L16.15 49.7L14.21 47.17L12.51 44.58L11.07 41.95L9.92 39.27L9.08 36.56L8.57 33.84L8.4 31.12L8.57 28.43L9.08 25.8L9.92 23.26L11.07 20.85L12.51 18.58L14.21 16.51L16.15 14.66L18.28 13.06L20.57 11.74L22.98 10.72L25.46 10.02L27.97 9.64L30.47 9.59L32.93 9.86L35.29 10.43L37.54 11.29L39.63 12.39L41.55 13.71L43.28 15.21L44.8 16.82L46.11 18.5L47.2 20.19L48.09 21.85L48.77 23.41L49.28 24.83L49.63 26.06L49.84 27.06L49.95 27.8L49.99 28.25L50.0 28.4Z"/>
            <path class="map-lit" id="map-lit" pathLength="100" d="M50.0 28.4L50.01 28.25L50.05 27.8L50.16 27.06L50.37 26.06L50.72 24.83L51.23 23.41L51.91 21.85L52.8 20.19L53.89 18.5L55.2 16.82L56.72 15.21L58.45 13.71L60.37 12.39L62.46 11.29L64.71 10.43L67.07 9.86L69.53 9.59L72.03 9.64L74.54 10.02L77.02 10.72L79.43 11.74L81.72 13.06L83.85 14.66L85.79 16.51L87.49 18.58L88.93 20.85L90.08 23.26L90.92 25.8L91.43 28.43L91.6 31.12L91.43 33.84L90.92 36.56L90.08 39.27L88.93 41.95L87.49 44.58L85.79 47.17L83.85 49.7L81.72 52.17L79.43 54.59L77.02 56.96L74.54 59.28L72.03 61.55L69.53 63.79L67.07 65.98L64.71 68.13L62.46 70.24L60.37 72.29L58.45 74.29L56.72 76.22L55.2 78.06L53.89 79.81L52.8 81.44L51.91 82.93L51.23 84.27L50.72 85.45L50.37 86.43L50.16 87.21L50.05 87.78L50.01 88.12L50.0 88.24L49.99 88.12L49.95 87.78L49.84 87.21L49.63 86.43L49.28 85.45L48.77 84.27L48.09 82.93L47.2 81.44L46.11 79.81L44.8 78.06L43.28 76.22L41.55 74.29L39.63 72.29L37.54 70.24L35.29 68.13L32.93 65.98L30.47 63.79L27.97 61.55L25.46 59.28L22.98 56.96L20.57 54.59L18.28 52.17L16.15 49.7L14.21 47.17L12.51 44.58L11.07 41.95L9.92 39.27L9.08 36.56L8.57 33.84L8.4 31.12L8.57 28.43L9.08 25.8L9.92 23.26L11.07 20.85L12.51 18.58L14.21 16.51L16.15 14.66L18.28 13.06L20.57 11.74L22.98 10.72L25.46 10.02L27.97 9.64L30.47 9.59L32.93 9.86L35.29 10.43L37.54 11.29L39.63 12.39L41.55 13.71L43.28 15.21L44.8 16.82L46.11 18.5L47.2 20.19L48.09 21.85L48.77 23.41L49.28 24.83L49.63 26.06L49.84 27.06L49.95 27.8L49.99 28.25L50.0 28.4Z"/>
        </svg>
        <div class="form form-name" data-form="name" aria-hidden="true"><span><?= e(Settings::get('display_name')) ?></span></div>
        <?php foreach ($sections as $i => $s): ?>
        <a class="star" data-i="<?= $i ?>" href="#<?= e($s['slug']) ?>" data-go="<?= e($s['slug']) ?>" aria-label="<?= e(Section::title($s)) ?>"><span class="star-dot" aria-hidden="true"></span><span class="star-name" aria-hidden="true"><?= e(t('map_' . $s['slug'])) ?></span></a>
        <?php endforeach ?>
        <?php if ($surprise['enabled']): ?>
        <a class="star star-last" href="#surprise" data-go="surprise" aria-label="<?= e(t('map_surprise')) ?>"><span class="star-dot" aria-hidden="true"></span><span class="star-name" aria-hidden="true"><?= e(t('map_surprise')) ?></span></a>
        <?php endif ?>
    </nav>
    <p class="map-status" id="map-status" role="status"><?= e(t('map_hint')) ?></p>
</section>

<?php if ($has('gallery')): ?>
<section class="scene" id="scene-gallery" data-scene="gallery" hidden>
    <div class="form" data-form="crescent" aria-hidden="true"></div>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e($title('gallery')) ?></h2>
    <?php if (!$gallery): ?>
    <div class="empty">
        <div class="empty-frames" aria-hidden="true"><i></i><i></i><i></i></div>
        <p class="empty-main"><?= e(t('gallery_empty')) ?></p><p><?= e(t('gallery_empty_hint')) ?></p>
    </div>
    <?php else:
        $cats = array_values(array_unique(array_filter(array_column($gallery, 'category'))));
        $fav = (bool) array_filter(array_column($gallery, 'is_favorite')); ?>
    <div id="reel-place"></div>
    <?php if (count($gallery) > 1): ?><p class="wall-play"><button type="button" class="btn btn-gold" id="gallery-play"><?= e(t('gallery_play')) ?></button></p><?php endif ?>
    <?php if ($cats || $fav): ?>
    <div class="chips" role="group">
        <button type="button" class="chip" data-filter="*" aria-pressed="true"><?= e(t('all')) ?></button>
        <?php if ($fav): ?><button type="button" class="chip" data-filter="fav" aria-pressed="false"><?= e(t('favorites')) ?></button><?php endif ?>
        <?php foreach ($cats as $c): ?><button type="button" class="chip" data-filter="c:<?= e($c) ?>" aria-pressed="false"><?= e($c) ?></button><?php endforeach ?>
    </div>
    <?php endif ?>
    <ul class="wall" id="wall">
        <?php foreach ($gallery as $i => $g): ?>
        <li class="frame<?= $g['is_favorite'] ? ' is-fav' : '' ?>" data-w="<?= (int) $g['width'] ?>" data-h="<?= (int) $g['height'] ?>" data-cat="<?= e($g['category']) ?>">
            <button type="button" data-full="<?= e(url('/media/' . $g['public_id'])) ?>" data-caption="<?= e($g['caption']) ?>" data-note="<?= e($g['note']) ?>" data-credit="<?= e(strstr($g['title'], '©') ?: '') ?>" data-date="<?= e($g['happened_on'] ? date('Y/m/d', strtotime($g['happened_on'])) : '') ?>">
                <img src="<?= e(url('/media/' . $g['public_id'] . '?thumb=1')) ?>" width="<?= (int) $g['width'] ?>" height="<?= (int) $g['height'] ?>" <?= $i > 3 ? 'loading="lazy"' : '' ?> decoding="async" alt="<?= e($g['caption'] ?: t('photo') . ' ' . ($i + 1)) ?>">
                <?php if ($g['caption'] !== ''): ?><span class="frame-caption" aria-hidden="true"><?php if ($g['is_favorite'] && $g['category']): ?><small dir="auto"><?= e($g['category']) ?></small><?php endif ?><b dir="auto"><?= e($g['caption']) ?></b></span><?php endif ?>
            </button>
        </li>
        <?php endforeach ?>
    </ul>
    <dialog class="lightbox" id="lightbox" aria-label="<?= e(t('photo')) ?>">
        <div class="lb-bars" id="lb-bars" aria-hidden="true"></div>
        <figure>
            <div class="lightbox-img"><img id="lb-img" alt=""></div>
            <figcaption aria-live="polite"><p id="lb-caption" dir="auto"></p><p id="lb-note" dir="auto"></p><time id="lb-date" dir="ltr"></time><small id="lb-credit" dir="ltr"></small></figcaption>
        </figure>
        <div class="lightbox-bar">
            <button type="button" class="quiet" id="lb-prev"><?= e(t('previous')) ?></button>
            <button type="button" class="btn btn-line" id="lb-pause" data-on="<?= e(t('pause')) ?>" data-off="<?= e(t('resume')) ?>" hidden></button>
            <button type="button" class="btn btn-line" id="lb-close"><?= e(t('close')) ?></button>
            <button type="button" class="quiet" id="lb-next"><?= e(t('next')) ?></button>
        </div>
    </dialog>
    <?php endif ?>
</section>
<?php endif ?>

<?php if ($has('game')): ?>
<section class="scene" id="scene-game" data-scene="game" hidden>
    <div class="form" data-form="crown" aria-hidden="true"></div>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e($title('game')) ?></h2>
    <div class="game" id="game">
        <div class="game-panel" data-panel="intro">
            <p><?= e(t('levels_intro')) ?></p>
            <ol class="level-map" id="level-map"></ol>
            <p class="level-all" id="level-all" dir="auto" hidden><?= e($config['levels']['final']) ?></p>
            <div class="game-round"><h3><?= e(t('game_round')) ?></h3><p><?= e(t('game_intro')) ?></p>
            <button type="button" class="btn btn-line" id="game-start"><?= e(t('game_start')) ?></button></div>
        </div>
        <div class="game-panel" data-panel="level" hidden>
            <h3 id="level-title" tabindex="-1"></h3>
            <p id="level-how"></p>
            <p class="level-count" id="level-count"></p>
            <div class="level-stage" id="level-stage"></div>
            <p class="level-say" id="level-say" role="status"></p>
            <div class="level-win" id="level-win" hidden>
                <span class="level-icon" id="level-icon" aria-hidden="true"></span>
                <p class="level-line" id="level-line" dir="auto" tabindex="-1"></p>
                <p class="game-reward" id="level-final" dir="auto" hidden></p>
                <button type="button" class="btn btn-gold" id="level-next"><?= e(t('level_next')) ?></button>
            </div>
            <p class="level-actions"><button type="button" class="quiet" id="level-back"><?= e(t('level_back')) ?></button><button type="button" class="quiet" id="level-skip"><?= e(t('level_skip')) ?></button></p>
        </div>
        <div class="game-panel" data-panel="empty" hidden><div class="empty"><p class="empty-main"><?= e(t('game_empty')) ?></p><p><?= e(t('game_empty_hint')) ?></p></div></div>
        <div class="game-panel" data-panel="play" hidden>
            <div class="game-dots" id="game-dots" aria-hidden="true"></div>
            <p class="game-count" id="game-count"></p>
            <h3 id="game-question" dir="auto" tabindex="-1"></h3>
            <div class="game-answers" id="game-answers"></div>
            <p class="game-feedback" id="game-feedback" role="status"></p>
            <button type="button" class="btn btn-gold" id="game-next" hidden></button>
        </div>
        <div class="game-panel" data-panel="result" hidden>
            <p class="game-score" id="game-score" dir="auto" tabindex="-1"></p>
            <p class="game-message" id="game-message" dir="auto"></p>
            <button type="button" class="btn btn-gold" id="game-reward-btn" hidden><?= e(t('game_reward')) ?></button>
            <p class="game-reward" id="game-reward" dir="auto" tabindex="-1" hidden></p>
            <button type="button" class="btn btn-line" id="game-again"><?= e(t('game_again')) ?></button>
            <p class="level-actions"><button type="button" class="quiet game-map"><?= e(t('level_back')) ?></button></p>
        </div>
    </div>
</section>
<?php endif ?>

<?php if ($has('reasons')): ?>
<section class="scene" id="scene-reasons" data-scene="reasons" hidden>
    <div class="form" data-form="infinity" aria-hidden="true"></div>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e($title('reasons')) ?></h2>
    <div class="empty" id="reasons-empty" hidden><p class="empty-main"><?= e(t('reasons_empty')) ?></p><p><?= e(t('reasons_empty_hint')) ?></p></div>
    <div class="reasons" id="reasons" hidden>
        <button type="button" class="card" id="card" aria-live="polite">
            <span class="card-inner">
                <span class="card-face card-back"><span class="card-number" id="card-number"></span><span class="card-tap"><?= e(t('reasons_tap')) ?></span></span>
                <span class="card-face card-front"><span class="card-label" id="card-label"></span><span class="card-text" id="card-text" dir="auto"></span></span>
            </span>
        </button>
        <div class="reasons-actions">
            <button type="button" class="btn btn-gold" id="reason-next"><?= e(t('reasons_next')) ?></button>
            <button type="button" class="btn btn-line heart-btn" id="reason-save" aria-pressed="false" aria-label="<?= e(t('reasons_save')) ?>"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.6 2.8 12 2.8 8.6A4.8 4.8 0 0 1 12 6.7a4.8 4.8 0 0 1 9.2 1.9c0 3.4-2.2 7-9.2 11.9z"/></svg></button>
            <button type="button" class="btn btn-line" id="reason-random"><?= e(t('reasons_random')) ?></button>
        </div>
        <p class="reasons-hint"><?= e(t('reasons_swipe')) ?></p>
        <p class="reasons-note" id="reasons-note" role="status" dir="auto" hidden></p>
        <p class="reasons-final" id="reasons-final" dir="auto" hidden></p>
        <h3 class="reasons-sub"><?= e(t('reasons_heart')) ?></h3>
        <p class="reasons-progress" id="reasons-progress" role="status"></p>
        <div class="grid100" id="grid100"></div>
        <details class="reasons-saved" id="reasons-saved" hidden><summary id="saved-title"></summary><ul id="saved-list"></ul></details>
    </div>
</section>
<?php endif ?>

<?php if ($has('garden')): $roses = Settings::lines('garden_lines'); ?>
<section class="scene" id="scene-garden" data-scene="garden" hidden>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e($title('garden')) ?></h2>
    <p class="garden-line" id="garden-line" dir="auto" aria-live="polite" hidden></p>
    <p class="garden-hint" id="garden-hint"><?= e(t('garden_hint')) ?></p>
    <div class="garden" id="garden" data-total="<?= count($roses) ?>">
        <canvas id="garden-canvas" role="img" aria-label="<?= e(t('garden_label')) ?>"></canvas>
        <div class="garden-buds" id="garden-buds"><?php foreach ($roses as $i => $line): ?><button type="button" aria-label="<?= e(t('garden_rose', ['n' => $i + 1])) ?>" aria-pressed="false" data-line="<?= e($line) ?>"><span aria-hidden="true"><?= $i + 1 ?></span></button><?php endforeach ?></div>
    </div>
    <p class="garden-count" id="garden-count" role="status"></p>
    <div class="garden-final" id="garden-final" hidden><p dir="auto"><?= e(Settings::get('garden_final')) ?></p><button type="button" class="btn btn-line" id="garden-again"><?= e(t('garden_again')) ?></button></div>
</section>
<?php endif ?>

<?php if ($has('letter')): $written = trim($letter['body']) !== ''; ?>
<section class="scene" id="scene-letter" data-scene="letter" hidden>
    <div class="form" data-form="envelope" aria-hidden="true"></div>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e($title('letter')) ?></h2>
    <?php if (!$written): ?>
    <div class="empty"><div class="envelope is-static" aria-hidden="true"><span class="env-body"></span><span class="env-flap"></span><span class="seal">ر</span></div>
        <p class="empty-main"><?= e(t('letter_empty')) ?></p><p><?= e(t('letter_empty_hint')) ?></p></div>
    <?php else: ?>
    <button type="button" class="envelope-btn" id="envelope"><span class="envelope" aria-hidden="true"><span class="env-body"></span><span class="env-flap"></span><span class="seal"><?= e(mb_substr($name, 0, 1)) ?></span></span><span class="envelope-label"><?= e(t('letter_open')) ?></span></button>
    <article class="paper" id="paper" hidden tabindex="-1">
        <?php if ($letterPhoto): ?><img class="paper-photo" src="<?= e(url("/media/$letterPhoto")) ?>" alt="" decoding="async" loading="lazy"><?php else: ?><span class="stamp" aria-hidden="true"><img src="<?= e(asset('images/scenes/rose.jpg')) ?>" alt="" loading="lazy" decoding="async"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="28"/><path d="M-20 38q12-8 24 0t24 0M-20 50q12-8 24 0t24 0M-20 62q12-8 24 0t24 0"/><text x="50" y="47"><?= e($name) ?></text><text x="50" y="62"><?= e(Settings::get('newyear_label')) ?></text></svg></span><?php endif ?>
        <?php if ($letter['title'] !== ''): ?><h3 dir="auto"><?= e($letter['title']) ?></h3><?php endif ?>
        <div class="paper-body" id="paper-body"><?= RichText::render($letter['body']) ?></div>
        <?php if ($letter['signature'] !== ''): ?><p class="paper-sign" dir="auto"><?= e($letter['signature']) ?></p><?php endif ?>
        <div class="paper-seal"><button type="button" id="letter-seal" aria-pressed="false"><span class="seal" aria-hidden="true">♥</span><span id="seal-label"><?= e(t('letter_seal')) ?></span></button><p id="seal-line" role="status" dir="auto" hidden></p></div>
    </article>
    <?php endif ?>
</section>
<?php endif ?>

<?php if ($has('birthday')): ?>
<section class="scene" id="scene-birthday" data-scene="birthday" hidden>
    <?php if (Settings::get('birthday_balloons') === '1'): ?><div class="balloons" id="balloons"><?php for ($i = 1; $i <= 5; $i++): ?><button type="button" aria-label="<?= e(t('balloon', ['n' => $i])) ?>"></button><?php endfor ?></div><?php endif ?>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e(Settings::get('birthday_title')) ?></h2>
    <?php if ($birthdayDays !== null): ?><p class="birthday-when"><?= e($birthdayDays === 0 ? t('birthday_today', ['name' => Settings::get('birthday_name')]) : t('birthday_days', ['days' => t(match (true) { $birthdayDays === 1 => 'days_1', $birthdayDays === 2 => 'days_2', $birthdayDays % 100 >= 3 && $birthdayDays % 100 <= 10 => 'days_few', default => 'days_many' }, ['n' => $birthdayDays])])) ?></p><?php endif ?>
    <div class="cake" id="cake">
        <canvas id="cake-canvas" role="img" aria-label="<?= e(t('cake_label')) ?>"></canvas>
        <svg class="cake-flat" id="cake-flat" viewBox="0 0 240 220" aria-hidden="true" hidden>
            <ellipse cx="120" cy="204" rx="108" ry="10" class="c-gold"/><rect x="30" y="140" width="180" height="62" rx="10" class="c-ivory"/><rect x="56" y="92" width="128" height="50" rx="9" class="c-blush"/><rect x="82" y="52" width="76" height="42" rx="8" class="c-rose"/>
            <g class="c-gold"><rect x="97" y="26" width="6" height="28" rx="2"/><rect x="117" y="20" width="6" height="34" rx="2"/><rect x="137" y="26" width="6" height="28" rx="2"/></g>
            <g class="flat-flames"><ellipse cx="100" cy="18" rx="4" ry="8"/><ellipse cx="120" cy="12" rx="4" ry="8"/><ellipse cx="140" cy="18" rx="4" ry="8"/></g>
            <text x="120" y="180" text-anchor="middle"><?= e(Settings::get('birthday_cake_text')) ?></text>
        </svg>
    </div>
    <p class="birthday-say" id="birthday-say" role="status" dir="auto"><?= e(Settings::get('birthday_balloons') === '1' ? t('balloon_hint') : '') ?></p>
    <button type="button" class="btn btn-gold" id="blow" data-wish="<?= e(t('wish')) ?>" data-relight="<?= e(t('relight')) ?>"><?= e(t('blow')) ?></button>
    <div class="birthday-message" id="birthday-message" tabindex="-1" hidden>
        <?= RichText::render(Settings::get('birthday_message') ?: Settings::get('birthday_title')) ?>
    </div>
</section>
<?php endif ?>

<?php if ($has('newyear')): ?>
<section class="scene" id="scene-newyear" data-scene="newyear" hidden>
    <div class="form" data-form="year" aria-hidden="true"></div>
    <p class="ny-ten" id="ny-ten" aria-hidden="true" dir="ltr" hidden></p>
    <div class="ny-content">
        <div class="ny-hero">
        <h2 class="ny-year" tabindex="-1" dir="ltr"><?= e(Settings::get('newyear_label')) ?></h2>
        <div class="ny-before" id="ny-before">
            <p class="ny-label"><?= e(t('countdown_label')) ?></p>
            <div class="count" id="count" role="timer">
                <?php foreach (['days', 'hours', 'minutes', 'seconds'] as $u): ?><div class="count-<?= $u ?>"><b id="c-<?= $u ?>" dir="ltr">00</b><span id="u-<?= $u ?>"><?= e(t($u)) ?></span></div><?php endforeach ?>
            </div>
            <p class="ny-stage" id="ny-stage" dir="auto"></p>
            <dl class="ny-facts">
                <div><dt><?= e(t('riyadh_now')) ?></dt><dd id="ny-clock" dir="auto"></dd></div>
                <div><dt><?= e(t('year_passed')) ?></dt><dd><span id="ny-passed" dir="ltr"></span><i class="ny-bar" aria-hidden="true"><i id="ny-bar"></i></i></dd></div>
                <div><dt><?= e(t('heart_beats')) ?></dt><dd><span class="beat" id="ny-heart" aria-hidden="true">♥</span> <span id="ny-beats" dir="ltr"></span></dd></div>
            </dl>
        </div>
        <div class="ny-after" id="ny-after" hidden>
            <p class="ny-arrived"><?= e(t('newyear_arrived')) ?></p>
            <button type="button" class="btn btn-gold" id="celebrate"><?= e(t('celebrate')) ?></button>
        </div>
        </div>
        <p class="ny-title" dir="auto"><?= e(Settings::get('newyear_title')) ?></p>
        <?php $wishes = array_filter(array_map('trim', explode("\n", Settings::get('newyear_wishes')))); if ($wishes): ?>
        <div class="wishes"><h3><?= e(t('wishes')) ?></h3><ul><?php foreach ($wishes as $w): ?><li><span dir="auto"><?= e($w) ?></span><button type="button" class="amen" aria-pressed="false"><?= e(t('amen')) ?></button></li><?php endforeach ?></ul><p class="amen-all" id="amen-all" role="status" hidden><?= e(t('amen_all')) ?></p></div>
        <?php endif ?>
        <?php if (Settings::get('newyear_final') !== ''): ?><div class="ny-final" id="ny-final"><?= RichText::render(Settings::get('newyear_final')) ?></div><?php endif ?>
    </div>
</section>
<?php endif ?>

<?php if ($surprise['enabled']): ?>
<section class="scene" id="scene-surprise" data-scene="surprise" hidden>
    <div class="form" data-form="gift" aria-hidden="true"></div>
    <h2 class="scene-title" tabindex="-1" dir="auto"><?= e(t('map_surprise')) ?></h2>
    <div class="surprise-locked" id="surprise-locked"><span class="lock-star" aria-hidden="true"></span><p class="empty-main"><?= e(t('surprise_locked')) ?></p><p id="surprise-hint"></p><div class="surprise-left" id="surprise-left"></div></div>
    <button type="button" class="envelope-btn" id="surprise-open" hidden><span class="envelope envelope-night" aria-hidden="true"><span class="env-body"></span><span class="env-flap"></span><span class="seal"><?= e(mb_substr($name, 0, 1)) ?></span></span><span class="envelope-label"><?= e(t('surprise_open')) ?></span></button>
    <article class="surprise-body" id="surprise-body" hidden tabindex="-1" data-empty="<?= e(t('surprise_empty')) ?>">
        <h3 id="surprise-title" dir="auto"></h3>
        <img id="surprise-photo" alt="" hidden>
        <div id="surprise-text"></div>
        <p class="surprise-end"><?php require BASE_PATH . '/app/Views/partials/wordmark.php' ?></p>
        <div class="reasons-actions"><button type="button" class="btn btn-gold" id="surprise-fire"><?= e(t('celebrate')) ?></button><a class="btn btn-line" href="#world" data-go="world"><?= e(t('back_to_sky')) ?></a></div>
    </article>
</section>
<?php endif ?>
</main>

<nav class="dock" id="dock" aria-label="<?= e(t('sections_nav')) ?>" hidden>
    <a class="dock-side" id="dock-prev" href="#world"></a>
    <a class="dock-map" href="#world" data-go="world"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.6 2.8 12 2.8 8.6A4.8 4.8 0 0 1 12 6.7a4.8 4.8 0 0 1 9.2 1.9c0 3.4-2.2 7-9.2 11.9z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span><?= e(t('map')) ?></span></a>
    <a class="dock-side" id="dock-next" href="#world"></a>
</nav>
<p class="toast" id="toast" role="alert" hidden></p>
<script type="application/json" id="config"><?= json_encode($config, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR) ?></script>
<script defer src="<?= e(asset('js/vendor/gsap.min.js')) ?>"></script>
<script defer src="<?= e(asset('js/vendor/ScrollTrigger.min.js')) ?>"></script>
<script type="module" src="<?= e(asset('js/app.js')) ?>"></script>
</body>
</html>
