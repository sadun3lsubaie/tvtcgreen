<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Models\Game;
use App\Models\Media;
use App\Models\Reason;
use App\Models\Section;
use App\Models\Settings;
use App\Models\Surprise;
use App\Services\Auth;
use App\Services\Clock;
use App\Services\RichText;

final class ApiController
{
    private function need(string $slug): void
    {
        if (!Section::isEnabled($slug)) {
            throw new HttpException(404);
        }
    }

    public function time(): void
    {
        Response::json(['ok' => true, 'now' => Clock::nowMs()]);
    }

    /** Preview does not record a visit, so the test does not change her progress. */
    public function visit(): void
    {
        $visitor = Auth::visitor();
        if ($visitor && !Auth::isPreview()) {
            Section::visit($visitor['id'], Request::str('section', 30));
        }
        Response::json(['ok' => true, 'surprise' => Surprise::state()]);
    }

    public function reasons(): void
    {
        $this->need('reasons');
        Response::json([
            'ok' => true,
            'reasons' => array_map(static fn ($r) => ['id' => (int) $r['id'], 'text' => $r['body'], 'gold' => (bool) $r['is_milestone']], Reason::published()),
            'final' => Settings::get('reasons_final'),
            'notes' => Settings::lines('reasons_notes'),
        ]);
    }

    public function gameStart(): void
    {
        $this->need('game');
        [$id, $questions] = Game::start(Auth::visitor()['id'] ?? null, Auth::isPreview());
        Session::set('game', $id);
        Response::json(['ok' => true, 'questions' => $questions]);
    }

    public function gameAnswer(): void
    {
        $this->need('game');
        Response::json(['ok' => true] + Game::answer((int) Session::get('game', 0), Request::int('question'), Request::int('answer')));
    }

    public function gameFinish(): void
    {
        $this->need('game');
        Response::json(['ok' => true, 'reward' => Settings::get('game_reward')] + Game::finish((int) Session::get('game', 0)));
    }

    public function surprise(): void
    {
        $state = Surprise::state();
        if (!$state['enabled'] || !$state['unlocked']) {
            throw new HttpException(403, t('surprise_locked'));
        }
        $s = Surprise::get();
        $link = static fn ($id) => ($k = Media::key($id)) ? url("/media/$k") : null;
        Response::json([
            'ok' => true, 'title' => $s['title'], 'html' => RichText::render($s['message']),
            'photo' => $link($s['photo_media_id']),
        ]);
    }
}
