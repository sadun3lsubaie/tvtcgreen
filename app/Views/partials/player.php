<div class="player" data-player data-src="<?= e($src) ?>">
    <button type="button" class="player-play" aria-label="<?= e(t('play')) ?>">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l11-6.5z"/><path class="i-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
    </button>
    <div class="player-track">
        <div class="player-wave" aria-hidden="true"></div>
        <input type="range" class="player-seek" min="0" max="1000" value="0" aria-label="<?= e(t('progress')) ?>">
    </div>
    <span class="player-time" dir="ltr">0:00</span>
    <button type="button" class="player-replay" aria-label="<?= e(t('replay')) ?>">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.3-5.2M5 4v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
    <p class="player-error" role="status" hidden></p>
</div>
