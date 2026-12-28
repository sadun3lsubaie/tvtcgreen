<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Game;
use App\Models\Settings;
use App\Services\Order;

final class GameController extends Controller
{
    public function index(): void
    {
        $this->page('game', 'اللعبة', [
            'questions' => Game::questions(),
            'settings' => Settings::all(),
            'rounds' => DB::all('SELECT * FROM game_sessions WHERE is_preview=0 AND completed_at IS NOT NULL ORDER BY id DESC LIMIT 5'),
        ]);
    }

    public function create(): void
    {
        $this->form(null, ['question' => '', 'is_active' => 1, 'is_placeholder' => 0, 'answers' => []]);
    }

    public function edit(int $id): void
    {
        $this->form($id, Game::find($id) ?? throw new HttpException(404));
    }

    public function store(): void
    {
        $this->write(null);
    }

    public function update(int $id): void
    {
        Game::find($id) ?? throw new HttpException(404);
        $this->write($id);
    }

    private function write(?int $id): void
    {
        $question = Request::str('question', 300);
        $answers = [];
        foreach (range(0, 3) as $i) {
            $text = Request::clean(Request::arr('answers')[$i] ?? '', 200);
            if ($text !== '') {
                $answers[$i] = $text;
            }
        }
        $correct = isset($_POST['correct']) ? Request::int('correct') : -1;
        $error = match (true) {
            $question === '' => 'اكتب السؤال.',
            count($answers) < 2 => 'اكتب خيارين على الأقل.',
            count(array_unique($answers)) < count($answers) => 'الخيارات لازم تكون مختلفة.',
            !isset($answers[$correct]) => 'حدد الإجابة الصحيحة من الخيارات المكتوبة.',
            default => null,
        };
        if ($error) {
            $old = [];
            foreach (range(0, 3) as $i) {
                $old[] = ['answer' => $answers[$i] ?? '', 'is_correct' => $i === $correct];
            }
            $this->form($id, ['question' => $question, 'is_active' => Request::bool('is_active'), 'is_placeholder' => 0, 'answers' => $old], $error);
            return;
        }
        Game::save($id, $question, $answers, $correct, Request::bool('is_active'), Order::next('game_questions'));
        $this->done('/admin/game', 'حُفظ السؤال.');
    }

    private function form(?int $id, array $q, ?string $error = null): void
    {
        $this->page('game_form', $id ? 'تعديل السؤال' : 'سؤال جديد', ['id' => $id, 'q' => $q, 'error' => $error], $error ? 422 : 200);
    }

    public function move(int $id): void
    {
        Order::shift('game_questions', $id, Request::str('direction'));
        Response::redirect("/admin/game#q-$id");
    }

    public function delete(int $id): void
    {
        DB::run('DELETE FROM game_questions WHERE id=?', [$id]);
        $this->done('/admin/game', 'حُذف السؤال.');
    }

    public function messages(): void
    {
        $values = ['game_reward' => Request::str('game_reward', 2000)];
        foreach (['game_msg_low', 'game_msg_mid', 'game_msg_high'] as $k) {
            $values[$k] = Request::str($k, 300) ?: Settings::DEFAULTS[$k];
        }
        Settings::save($values);
        $this->done('/admin/game', 'حُفظت رسائل النتيجة.');
    }

    public function levels(): void
    {
        $values = ['levels_final' => Request::str('levels_final', 1000) ?: Settings::DEFAULTS['levels_final']];
        foreach (range(1, 10) as $n) {
            $values["level_$n"] = Request::str("level_$n", 300) ?: Settings::DEFAULTS["level_$n"];
        }
        Settings::save($values);
        $this->done('/admin/game', 'حُفظت جمل المستويات.');
    }
}
