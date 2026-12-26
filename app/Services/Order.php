<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database as DB;

/** Moves one row to a position and numbers all rows again from 1. */
final class Order
{
    private const TABLES = ['gallery', 'game_questions', 'love_reasons', 'sections'];

    public static function move(string $table, int $id, int $position): void
    {
        self::check($table);
        DB::transaction(static function () use ($table, $id, $position): void {
            $ids = array_map('intval', array_column(DB::all("SELECT id FROM `$table` ORDER BY sort_order, id FOR UPDATE"), 'id'));
            $from = array_search($id, $ids, true);
            if ($from === false) {
                return;
            }
            array_splice($ids, $from, 1);
            array_splice($ids, max(0, min(count($ids), $position - 1)), 0, [$id]);
            $st = DB::pdo()->prepare("UPDATE `$table` SET sort_order=? WHERE id=?");
            foreach ($ids as $i => $rowId) {
                $st->execute([$i + 1, $rowId]);
            }
        });
    }

    public static function shift(string $table, int $id, string $direction): void
    {
        self::check($table);
        $pos = 1 + (int) DB::value("SELECT COUNT(*) FROM `$table` t JOIN `$table` me ON me.id=? WHERE t.sort_order < me.sort_order OR (t.sort_order = me.sort_order AND t.id < me.id)", [$id]);
        self::move($table, $id, $direction === 'up' ? $pos - 1 : $pos + 1);
    }

    private static function check(string $t): void
    {
        if (!in_array($t, self::TABLES, true)) {
            throw new \InvalidArgumentException("Unknown table");
        }
    }

    public static function next(string $table): int
    {
        self::check($table);
        return 1 + (int) DB::value("SELECT COALESCE(MAX(sort_order),0) FROM `$table`");
    }
}
