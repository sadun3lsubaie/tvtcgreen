<?php use App\Models\Settings; ?>
<!DOCTYPE html>
<html lang="<?= locale() ?>" dir="<?= e(t('dir')) ?>" data-motion="<?= e(Settings::get('motion')) ?>">
<head><?php require __DIR__ . '/head.php' ?></head>
<body class="gate">
<canvas id="stars" aria-hidden="true"></canvas><canvas id="sky" aria-hidden="true"></canvas>
<form class="lang" method="post" action="<?= e(url('/language')) ?>">
    <?= csrf_field() ?><input type="hidden" name="lang" value="<?= e(t('other_lang_code')) ?>">
    <button class="quiet" lang="<?= e(t('other_lang_code')) ?>"><?= e(t('other_language')) ?></button>
</form>
<main class="gate-box">
    <div class="gate-heart" id="gate-heart" aria-hidden="true"></div>
    <h1><?php require BASE_PATH . '/app/Views/partials/wordmark.php' ?></h1>
    <p class="gate-line" dir="auto"><?= e(Settings::text('gate_message')) ?></p>
    <p class="gate-support" dir="auto"><?= e(Settings::text('gate_support')) ?></p>
    <form method="post" action="<?= e(url('/login')) ?>" class="gate-form">
        <?= csrf_field() ?>
        <label for="password"><?= e(t('password')) ?></label>
        <div class="gate-field">
            <input id="password" type="password" name="password" required autocomplete="current-password" maxlength="200" dir="auto" <?= $error ? 'aria-invalid="true" aria-describedby="gate-error"' : '' ?>>
            <button type="button" id="reveal" class="quiet" aria-pressed="false" aria-label="<?= e(t('show_password')) ?>">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
            </button>
        </div>
        <?php if ($error): ?><p id="gate-error" class="gate-error" role="alert"><?= e($error) ?></p><?php endif ?>
        <button class="btn btn-gold"><?= e(t('enter')) ?></button>
    </form>
</main>
<script type="module" src="<?= e(asset('js/gate.js')) ?>"></script>
</body>
</html>
