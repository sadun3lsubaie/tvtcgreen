<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Environment
{
    public static function all(): array
    {
        return DB::all("SELECT e.*, r.rule, r.needed, r.location_id AS rule_location_id, (SELECT COUNT(*) FROM locations l WHERE l.environment_id=e.id) AS places
            FROM environments e LEFT JOIN unlock_rules r ON r.environment_id=e.id ORDER BY e.kind, e.sort_order, e.id");
    }

    public static function enabled(): array
    {
        return array_values(array_filter(self::all(), static fn ($e) => (bool) $e['is_enabled']));
    }

    public static function find(int $id): ?array
    {
        return DB::one('SELECT e.*, r.rule, r.needed, r.location_id AS rule_location_id FROM environments e LEFT JOIN unlock_rules r ON r.environment_id=e.id WHERE e.id=?', [$id]);
    }

    public static function locations(?int $id = null): array
    {
        return DB::all('SELECT l.*, e.title AS environment FROM locations l JOIN environments e ON e.id=l.environment_id' . ($id ? ' WHERE e.id=?' : '') . ' ORDER BY e.kind, e.sort_order, l.travel_at, l.id', $id ? [$id] : []);
    }

    public static function setRule(int $id, string $rule, int $needed, ?int $location): void
    {
        DB::run('DELETE FROM unlock_rules WHERE environment_id=?', [$id]);
        if ($rule === 'count' && $needed > 0) {
            DB::insert('unlock_rules', ['environment_id' => $id, 'rule' => 'count', 'needed' => $needed]);
        } elseif ($rule === 'location' && $location) {
            DB::insert('unlock_rules', ['environment_id' => $id, 'rule' => 'location', 'location_id' => $location]);
        }
    }
}
