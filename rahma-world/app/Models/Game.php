<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;
use App\Core\HttpException;

final class Game
{
    /** Questions with their answers. Only complete and active questions when $playable is true. */
    public static function questions(bool $playable = false): array
    {
        $qs = DB::all('SELECT * FROM game_questions' . ($playable ? ' WHERE is_active=1 AND is_placeholder=0' : '') . ' ORDER BY sort_order, id');
        $by = [];
        foreach (DB::all('SELECT * FROM game_answers ORDER BY question_id, sort_order, id') as $a) {
            $by[$a['question_id']][] = $a;
        }
        foreach ($qs as &$q) {
            $q['answers'] = $by[$q['id']] ?? [];
        }
        unset($q);
        return $playable ? array_values(array_filter($qs, static fn ($q) => count($q['answers']) >= 2)) : $qs;
    }

    public static function find(int $id): ?array
    {
        $q = DB::one('SELECT * FROM game_questions WHERE id=?', [$id]);
        if ($q) {
            $q['answers'] = DB::all('SELECT * FROM game_answers WHERE question_id=? ORDER BY sort_order, id', [$id]);
        }
        return $q;
    }

    public static function save(?int $id, string $question, array $answers, int $correct, bool $active, int $order): int
    {
        return DB::transaction(static function () use ($id, $question, $answers, $correct, $active, $order): int {
            $data = ['question' => $question, 'is_placeholder' => 0, 'is_active' => (int) $active];
            if ($id) {
                DB::update('game_questions', $id, $data);
                DB::run('DELETE FROM game_answers WHERE question_id=?', [$id]);
            } else {
                $id = DB::insert('game_questions', $data + ['sort_order' => $order]);
            }
            $n = 0;
            foreach ($answers as $i => $text) {
                DB::insert('game_answers', ['question_id' => $id, 'answer' => $text, 'is_correct' => (int) ($i === $correct), 'sort_order' => ++$n]);
            }
            return $id;
        });
    }

    /** @return array{0: int, 1: array} the round id and the questions without the solution */
    public static function start(?int $userId, bool $preview): array
    {
        $qs = self::questions(true);
        if (!$qs) {
            return [0, []];
        }
        $sid = DB::transaction(static function () use ($userId, $preview, $qs): int {
            $sid = DB::insert('game_sessions', ['user_id' => $userId, 'is_preview' => (int) $preview, 'total' => count($qs), 'started_at' => utc_now()]);
            foreach ($qs as $q) {
                DB::insert('game_session_answers', ['session_id' => $sid, 'question_id' => $q['id']]);
            }
            return $sid;
        });
        return [$sid, array_map(static function ($q) {
            $answers = array_map(static fn ($a) => ['id' => (int) $a['id'], 'text' => $a['answer']], $q['answers']);
            shuffle($answers);
            return ['id' => (int) $q['id'], 'text' => $q['question'], 'answers' => $answers];
        }, $qs)];
    }

    /** Stores the first answer only. A second answer to the same question does not change the score. */
    public static function answer(int $sid, int $questionId, int $answerId): array
    {
        $given = DB::one('SELECT is_correct FROM game_answers WHERE id=? AND question_id=?', [$answerId, $questionId]);
        $row = DB::one('SELECT a.question_id FROM game_session_answers a JOIN game_sessions s ON s.id=a.session_id WHERE a.session_id=? AND a.question_id=? AND s.completed_at IS NULL', [$sid, $questionId]);
        if (!$given || !$row) {
            throw new HttpException(422, 'هذي الإجابة ما عادت صالحة. ابدئي اللعبة من جديد.');
        }
        DB::run('UPDATE game_session_answers SET answer_id=?, is_correct=? WHERE session_id=? AND question_id=? AND is_correct IS NULL', [$answerId, $given['is_correct'], $sid, $questionId]);
        $stored = DB::one('SELECT is_correct FROM game_session_answers WHERE session_id=? AND question_id=?', [$sid, $questionId]);
        return [
            'correct' => (bool) $stored['is_correct'],
            'correctId' => (int) DB::value('SELECT id FROM game_answers WHERE question_id=? AND is_correct=1 LIMIT 1', [$questionId]),
        ];
    }

    public static function finish(int $sid): array
    {
        $r = DB::one('SELECT COUNT(*) AS total, COALESCE(SUM(is_correct),0) AS score, COALESCE(SUM(is_correct IS NULL),0) AS missing FROM game_session_answers WHERE session_id=?', [$sid]);
        if (!$r['total'] || $r['missing'] > 0) {
            throw new HttpException(422, 'باقي أسئلة ما جاوبتي عليها.');
        }
        DB::run('UPDATE game_sessions SET score=?, completed_at=COALESCE(completed_at, ?) WHERE id=?', [$r['score'], utc_now(), $sid]);
        return ['score' => (int) $r['score'], 'total' => (int) $r['total'], 'message' => self::message((int) $r['score'], (int) $r['total'])];
    }

    public static function message(int $score, int $total): string
    {
        $p = $total > 0 ? $score / $total : 0;
        return Settings::get($p >= 1 ? 'game_msg_high' : ($p >= 0.5 ? 'game_msg_mid' : 'game_msg_low'));
    }
}
