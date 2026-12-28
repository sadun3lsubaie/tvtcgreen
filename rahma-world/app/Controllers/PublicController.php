<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database as DB;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Core\View;
use App\Models\Gallery;
use App\Models\Media;
use App\Models\Section;
use App\Models\Settings;
use App\Models\Surprise;
use App\Services\Auth;
use App\Services\Clock;

final class PublicController
{
    public function loginForm(?string $error = null, int $status = 200): void
    {
        if (Auth::visitor() || Auth::admin()) {
            Response::redirect('/');
            return;
        }
        Response::html(View::render('public/gate', ['error' => $error]), $status);
    }

    public function login(): void
    {
        $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
        $result = Auth::attempt('visitor', '', $password);
        if ($result === 'ok') {
            Session::set('entrance', true);
            Response::redirect('/');
            return;
        }
        $this->loginForm(t($result === 'locked' ? 'gate_locked' : 'gate_wrong'), $result === 'locked' ? 429 : 422);
    }

    public function logout(): void
    {
        Auth::logout('visitor');
        Response::redirect('/login');
    }

    public function language(): void
    {
        setcookie('rahma_lang', Request::str('lang') === 'en' ? 'en' : 'ar', [
            'expires' => time() + 31536000, 'path' => Request::basePath() . '/',
            'secure' => Request::isHttps(), 'httponly' => true, 'samesite' => 'Lax',
        ]);
        Response::redirect('/');
    }

    public function world(): void
    {
        $visitor = Auth::visitor();
        $preview = Auth::isPreview();
        $sections = Section::enabled();
        $slugs = array_column($sections, 'slug');
        $letter = DB::one('SELECT * FROM letters WHERE id=1');
        $target = Clock::countdownTarget();
        $nowMs = Clock::nowMs();
        // The administrator can look at the celebration before the date.
        if ($preview && Request::query('newyear') === 'after') {
            $target = new \DateTimeImmutable('@' . (intdiv($nowMs, 1000) - 60));
        }
        $music = Settings::get('music_mode');
        $musicKey = $music === 'upload' ? Media::key(Settings::get('music_media_id')) : null;
        $showEntrance = (bool) Session::get('entrance', $preview);
        Session::forget('entrance');

        Response::html(View::render('public/world', [
            'preview' => $preview,
            'sections' => $sections,
            'gallery' => in_array('gallery', $slugs, true) ? Gallery::all(true) : [],
            'letter' => $letter,
            'letterPhoto' => Media::key($letter['photo_media_id']),
            'birthdayDays' => Clock::daysToBirthday(Settings::get('birthday_date')),
            'surprise' => Surprise::state(),
            'config' => [
                'base' => rtrim(url('/'), '/'),
                'csrf' => Session::csrf(),
                'preview' => $preview,
                'entrance' => $showEntrance,
                'motion' => Settings::get('motion'),
                'name' => Settings::get('display_name'),
                'year' => Settings::get('newyear_label'),
                'now' => $nowMs,
                'target' => $target->getTimestamp() * 1000,
                'sections' => $slugs,
                'levels' => [
                    'lines' => array_map(static fn ($n) => Settings::get("level_$n"), range(1, 10)),
                    'final' => Settings::get('levels_final'),
                ],
                'visited' => $visitor && !$preview ? Section::visited($visitor['id']) : [],
                'music' => $music === 'upload' && !$musicKey ? 'off' : $music,
                'musicUrl' => $musicKey ? url('/media/' . $musicKey) : null,
                'birthday' => [
                    'candles' => (int) Settings::get('birthday_candles'),
                    'cakeText' => Settings::get('birthday_cake_text'),
                    'confetti' => Settings::get('birthday_confetti') === '1',
                    'fireworks' => Settings::get('birthday_fireworks') === '1',
                    'balloons' => Settings::lines('birthday_balloon_lines'),
                ],
                'stages' => Settings::lines('newyear_stages'),
                'sealLine' => Settings::get('letter_seal'),
                'colors' => array_combine(['midnight', 'plum', 'rose', 'blush', 'gold', 'ivory', 'lavender'], array_map(static fn ($c) => Settings::get("color_$c"), ['midnight', 'plum', 'rose', 'blush', 'gold', 'ivory', 'lavender'])),
                'text' => (require BASE_PATH . '/app/Lang/' . locale() . '.php')['js'],
            ],
        ]));
    }
}
