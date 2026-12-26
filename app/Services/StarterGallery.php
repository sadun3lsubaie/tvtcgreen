<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database as DB;
use App\Models\Gallery;

/** The free nature photographs that come with the project. Nobody is in them. See database/gallery/CREDITS.md. */
final class StarterGallery
{
    private const DIR = BASE_PATH . '/database/gallery';

    /** @return list<array{file: string, title: string, caption: string, note: string, category: string, favorite: bool}> */
    public static function all(): array
    {
        return json_decode((string) file_get_contents(self::DIR . '/gallery.json'), true, 8, JSON_THROW_ON_ERROR);
    }

    /** The photographs that are not in the library yet. The title identifies them. */
    public static function missing(): array
    {
        $have = array_column(DB::all("SELECT title FROM media WHERE kind='image'"), 'title');
        return array_values(array_filter(self::all(), static fn ($p) => !in_array($p['title'], $have, true)));
    }

    /** How many active gallery photographs the administrator added. */
    public static function ownPhotos(): int
    {
        $titles = array_column(self::all(), 'title');
        return count(array_filter(Gallery::all(true), static fn ($g) => !in_array($g['title'], $titles, true)));
    }

    public static function import(): int
    {
        $missing = self::missing();
        foreach ($missing as $p) {
            $media = MediaStore::import(self::DIR . '/' . basename($p['file']), $p['title']);
            $id = DB::insert('gallery', ['media_id' => $media, 'sort_order' => Order::next('gallery')]);
            Gallery::save($id, ['caption' => $p['caption'], 'is_favorite' => (int) $p['favorite']], $p['category'], $p['note'], null);
        }
        return count($missing);
    }
}
