<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Reason
{
    /** What the visitor sees: active cards that have text. */
    public static function published(): array
    {
        return DB::all("SELECT id, body, is_milestone FROM love_reasons WHERE is_active=1 AND body<>'' ORDER BY sort_order, id");
    }

    public static function counts(): array
    {
        return array_map('intval', DB::one("SELECT COUNT(*) AS total, COALESCE(SUM(body<>''),0) AS written, COALESCE(SUM(body<>'' AND is_active=1),0) AS live FROM love_reasons"));
    }

    public static function page(int $page, int $size): array
    {
        return DB::all('SELECT * FROM love_reasons ORDER BY sort_order, id LIMIT ' . $size . ' OFFSET ' . max(0, ($page - 1) * $size));
    }

    /** Puts each line in the next empty card. Creates cards when there are no empty ones. */
    public static function fill(array $lines): int
    {
        return DB::transaction(static function () use ($lines): int {
            $empty = array_column(DB::all("SELECT id FROM love_reasons WHERE body='' ORDER BY sort_order, id FOR UPDATE"), 'id');
            $order = (int) DB::value('SELECT COALESCE(MAX(sort_order),0) FROM love_reasons');
            foreach ($lines as $line) {
                $id = array_shift($empty);
                $id ? DB::update('love_reasons', (int) $id, ['body' => $line])
                    : DB::insert('love_reasons', ['body' => $line, 'sort_order' => ++$order]);
            }
            return count($lines);
        });
    }
}
