<?php
declare(strict_types=1);

namespace App\Models;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Core\Session;
use App\Services\Auth;
use App\Services\RichText;

/** The world as the visitor sees it. Text that is still hidden never goes to the browser. */
final class World
{
    /** Ids of the found messages. The administrator's preview keeps them in the session and does not change her progress. @return list<int> */
    private static function found(): array
    {
        if (Auth::isPreview()) {
            return Session::get('preview_found', []);
        }
        return array_map('intval', array_column(DB::all('SELECT d.message_id FROM discoveries d JOIN romantic_messages m ON m.id=d.message_id WHERE d.user_id=? AND m.is_active=1 ORDER BY d.found_at, d.message_id', [Auth::visitor()['id']]), 'message_id'));
    }

    private static function markFound(int $message, int $location): void
    {
        if (Auth::isPreview()) {
            Session::set('preview_found', array_values(array_unique([...Session::get('preview_found', []), $message])));
            return;
        }
        DB::run('INSERT IGNORE INTO discoveries (user_id, message_id, location_id, found_at) VALUES (?, ?, ?, ?)', [Auth::visitor()['id'], $message, $location, utc_now()]);
    }

    private static function isOpen(array $env, array $found): bool
    {
        return match ($env['rule']) {
            'count' => count($found) >= (int) $env['needed'],
            'location' => $env['rule_location_id'] === null || ($found && DB::value('SELECT 1 FROM romantic_messages WHERE location_id=? AND id IN (' . implode(',', $found) . ') LIMIT 1', [$env['rule_location_id']])),
            default => true,
        };
    }

    /** What changes while she explores. */
    public static function state(): array
    {
        $found = self::found();
        $places = [];
        foreach (DB::all('SELECT id, location_id FROM romantic_messages WHERE is_active=1 AND location_id IS NOT NULL') as $m) {
            $places[(int) $m['location_id']] ??= [0, 0];
            $places[(int) $m['location_id']][1]++;
            if (in_array((int) $m['id'], $found, true)) {
                $places[(int) $m['location_id']][0]++;
            }
        }
        $open = [];
        $left = [];
        foreach (Environment::enabled() as $e) {
            if (self::isOpen($e, $found)) {
                $open[] = $e['slug'];
            } elseif ($e['rule'] === 'count') {
                $left[$e['slug']] = (int) $e['needed'] - count($found);
            }
        }
        return ['found' => count($found), 'open' => $open, 'left' => (object) $left, 'places' => (object) $places];
    }

    public static function content(): array
    {
        $s = Settings::all();
        $track = [];
        foreach (DB::all('SELECT t.volume, m.public_id, e.slug FROM audio_tracks t JOIN media m ON m.id=t.media_id LEFT JOIN environments e ON e.id=t.environment_id') as $t) {
            $track[$t['slug'] ?? 'all'] = ['url' => url('/media/' . $t['public_id']), 'volume' => (int) $t['volume'] / 100];
        }
        return [
            'settings' => ['opening' => Settings::lines($s['opening']), 'wishes' => Settings::lines($s['wishes'])] + array_intersect_key($s, array_flip(['name_ar', 'name_en', 'start_button', 'motion', 'quality', 'sound'])),
            'environments' => array_map(static fn ($e) => ['slug' => $e['slug'], 'kind' => $e['kind'], 'title' => $e['title'], 'welcome' => $e['welcome'], 'description' => $e['description'], 'whispers' => Settings::lines($e['whispers'])], Environment::enabled()),
            'locations' => array_map(static fn ($l) => ['id' => (int) $l['id'], 'env' => $l['slug_env'], 'name' => $l['name'], 'type' => $l['object_type'], 'at' => (int) $l['travel_at'], 'x' => (int) $l['pos_x'], 'y' => (int) $l['pos_y']],
                DB::all('SELECT l.*, e.slug AS slug_env FROM locations l JOIN environments e ON e.id=l.environment_id WHERE l.is_enabled=1 AND e.is_enabled=1 AND EXISTS (SELECT 1 FROM romantic_messages m WHERE m.location_id=l.id AND m.is_active=1) ORDER BY l.travel_at')),
            'audio' => (object) $track,
            'state' => self::state(),
        ];
    }

    /** Gives the next new message of an object. When all are found, it gives an old one again. */
    public static function open(int $location): array
    {
        $env = DB::one('SELECT e.*, r.rule, r.needed, r.location_id AS rule_location_id FROM locations l JOIN environments e ON e.id=l.environment_id LEFT JOIN unlock_rules r ON r.environment_id=e.id WHERE l.id=? AND l.is_enabled=1 AND e.is_enabled=1', [$location]) ?? throw new HttpException(404);
        $found = self::found();
        // The gate of the palace closes only the letter. The objects outside the gate stay open.
        if ($env['kind'] === 'room' && !self::isOpen($env, $found)) {
            throw new HttpException(403, 'هذا المكان ما انفتح إلى الآن.');
        }
        $all = DB::all('SELECT * FROM romantic_messages WHERE location_id=? AND is_active=1 ORDER BY sort_order, id', [$location]);
        $new = array_values(array_filter($all, static fn ($m) => !in_array((int) $m['id'], $found, true) && (int) $m['unlock_after'] <= count($found)));
        $old = array_values(array_filter($all, static fn ($m) => in_array((int) $m['id'], $found, true)));
        $m = $new[0] ?? ($old ? $old[array_rand($old)] : throw new HttpException(404, 'هذا السر يظهر بعد ما تكتشفين أكثر.'));
        self::markFound((int) $m['id'], $location);
        return ['message' => self::show($m), 'isNew' => (bool) $new, 'state' => self::state()];
    }

    public static function kept(): array
    {
        $found = self::found();
        if (!$found) {
            return [];
        }
        $rows = array_column(DB::all('SELECT * FROM romantic_messages WHERE is_active=1 AND id IN (' . implode(',', $found) . ')'), null, 'id');
        return array_values(array_map(static fn ($id) => self::show($rows[$id]), array_filter(array_reverse($found), static fn ($id) => isset($rows[$id]))));
    }

    private static function show(array $m): array
    {
        return ['id' => (int) $m['id'], 'title' => $m['title'], 'body' => $m['body'], 'as' => $m['presentation']];
    }

    public static function letterOpen(): bool
    {
        $palace = DB::one("SELECT e.*, r.rule, r.needed, r.location_id AS rule_location_id FROM environments e LEFT JOIN unlock_rules r ON r.environment_id=e.id WHERE e.slug='palace' AND e.is_enabled=1");
        return $palace !== null && self::isOpen($palace, self::found());
    }

    public static function letter(): array
    {
        if (!self::letterOpen()) {
            throw new HttpException(403, 'باب القصر ما انفتح إلى الآن.');
        }
        $l = DB::one('SELECT * FROM letters WHERE id=1');
        $link = static fn ($id) => ($k = Media::key($id)) ? url("/media/$k") : null;
        return ['title' => $l['title'], 'html' => RichText::render($l['body']), 'signature' => $l['signature'], 'hidden' => $l['hidden_message'], 'photo' => $link($l['photo_media_id']), 'voice' => $link($l['voice_media_id'])];
    }

    public static function visit(string $slug): void
    {
        $id = DB::value('SELECT id FROM environments WHERE slug=? AND is_enabled=1', [$slug]);
        if ($id && !Auth::isPreview()) {
            DB::run('INSERT INTO visitor_progress (user_id, environment_id, last_visited_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE visits=visits+1, last_visited_at=VALUES(last_visited_at)', [Auth::visitor()['id'], $id, utc_now()]);
        }
    }

    /** Puts the first words in an empty database. @param array $c the parsed database/content.json */
    public static function import(array $c): void
    {
        $env = $loc = [];
        $cat = array_column(Message::categories(), 'id', 'name');
        foreach ($c['environments'] as $i => $e) {
            $env[$e['slug']] = DB::insert('environments', ['slug' => $e['slug'], 'kind' => $e['kind'], 'title' => $e['title'], 'welcome' => $e['welcome'], 'description' => $e['description'], 'whispers' => implode("\n", $e['whispers']), 'sort_order' => $i + 1]);
            foreach ($e['locations'] as $l) {
                $loc[$l['slug']] = DB::insert('locations', ['environment_id' => $env[$e['slug']], 'slug' => $l['slug'], 'name' => $l['name'], 'object_type' => $l['type'], 'travel_at' => $l['at'], 'pos_x' => $l['x'], 'pos_y' => $l['y']]);
            }
        }
        $n = 0;
        foreach ($c['environments'] as $e) {
            foreach ($e['locations'] as $l) {
                foreach ($l['messages'] as $m) {
                    DB::insert('romantic_messages', ['location_id' => $loc[$l['slug']], 'category_id' => $cat[$m['c']] ?? null, 'title' => $m['h'] ?? '', 'body' => $m['t'], 'presentation' => $m['as'] ?? 'whisper', 'unlock_after' => $m['after'] ?? 0, 'sort_order' => ++$n]);
                }
            }
            $r = $e['rule'] ?? null;
            if ($r) {
                Environment::setRule($env[$e['slug']], isset($r['count']) ? 'count' : 'location', $r['count'] ?? 0, isset($r['location']) ? $loc[$r['location']] : null);
            }
        }
        DB::update('letters', 1, ['title' => $c['letter']['title'], 'body' => $c['letter']['body'], 'signature' => $c['letter']['signature'], 'hidden_message' => $c['letter']['hidden']]);
        Settings::save(['wishes' => implode("\n", $c['wishes'])]);
    }
}
