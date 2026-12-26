<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;

final class Gallery
{
    private const SELECT = 'SELECT g.*, m.public_id, m.title, m.width, m.height, c.name AS category, n.note, n.happened_on
        FROM gallery g JOIN media m ON m.id=g.media_id
        LEFT JOIN gallery_categories c ON c.id=g.category_id
        LEFT JOIN memories n ON n.gallery_id=g.id';

    public static function all(bool $activeOnly = false): array
    {
        return DB::all(self::SELECT . ($activeOnly ? ' WHERE g.is_active=1' : '') . ' ORDER BY g.sort_order, g.id');
    }

    public static function find(int $id): ?array
    {
        return DB::one(self::SELECT . ' WHERE g.id=?', [$id]);
    }

    public static function categories(): array
    {
        return DB::all('SELECT c.*, COUNT(g.id) AS total FROM gallery_categories c LEFT JOIN gallery g ON g.category_id=c.id GROUP BY c.id, c.name, c.created_at ORDER BY c.name');
    }

    /** Finds a category by name, or creates it. Categories without photographs are removed. */
    public static function categoryId(string $name): ?int
    {
        if ($name === '') {
            return null;
        }
        DB::run('INSERT IGNORE INTO gallery_categories (name) VALUES (?)', [$name]);
        return (int) DB::value('SELECT id FROM gallery_categories WHERE name=?', [$name]);
    }

    public static function pruneCategories(): void
    {
        DB::run('DELETE FROM gallery_categories WHERE id NOT IN (SELECT category_id FROM gallery WHERE category_id IS NOT NULL)');
    }

    public static function save(int $id, array $data, string $category, string $note, ?string $date): void
    {
        DB::transaction(static function () use ($id, $data, $category, $note, $date): void {
            DB::update('gallery', $id, $data + ['category_id' => self::categoryId($category)]);
            if ($note === '' && $date === null) {
                DB::run('DELETE FROM memories WHERE gallery_id=?', [$id]);
            } else {
                DB::run('INSERT INTO memories (gallery_id, note, happened_on) VALUES (?,?,?) ON DUPLICATE KEY UPDATE note=VALUES(note), happened_on=VALUES(happened_on)', [$id, $note, $date]);
            }
            self::pruneCategories();
        });
    }
}
