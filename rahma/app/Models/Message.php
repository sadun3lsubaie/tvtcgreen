<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Message
{
    public static function find(int $id): ?array
    {
        return DB::one('SELECT * FROM romantic_messages WHERE id=?', [$id]);
    }

    public static function counts(): array
    {
        return array_map('intval', DB::one('SELECT COUNT(*) AS total, COALESCE(SUM(is_active),0) AS active, COALESCE(SUM(location_id IS NULL),0) AS free FROM romantic_messages'));
    }

    public static function categories(): array
    {
        return DB::all('SELECT * FROM message_categories ORDER BY sort_order, id');
    }

    /** @return array{0: list<array>, 1: int} the rows of the page, and the number of all rows */
    public static function search(int $category, int $environment, string $text, int $page, int $size): array
    {
        $where = ['1=1'];
        $args = [];
        if ($category) {
            $where[] = 'm.category_id=?';
            $args[] = $category;
        }
        if ($environment) {
            $where[] = 'l.environment_id=?';
            $args[] = $environment;
        }
        if ($text !== '') {
            $where[] = '(m.title LIKE ? OR m.body LIKE ?)';
            $like = '%' . addcslashes($text, '\\%_') . '%';
            array_push($args, $like, $like);
        }
        $from = 'FROM romantic_messages m LEFT JOIN locations l ON l.id=m.location_id LEFT JOIN environments e ON e.id=l.environment_id LEFT JOIN message_categories c ON c.id=m.category_id WHERE ' . implode(' AND ', $where);
        $rows = DB::all("SELECT m.*, l.name AS place, e.title AS environment, c.name AS category $from ORDER BY m.sort_order, m.id LIMIT $size OFFSET " . max(0, ($page - 1) * $size), $args);
        return [$rows, (int) DB::value("SELECT COUNT(*) $from", $args)];
    }
}
