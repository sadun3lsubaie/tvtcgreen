<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;
use App\Models\Environment;
use App\Models\Media;

final class AudioController extends Controller
{
    public function index(): void
    {
        $tracks = [];
        foreach (DB::all('SELECT * FROM audio_tracks') as $t) {
            $tracks[(int) $t['environment_id']] = $t;
        }
        $this->page('audio', 'الأصوات', ['tracks' => $tracks, 'environments' => Environment::all(), 'files' => Media::ofKind('audio')]);
    }

    public function save(): void
    {
        DB::transaction(static function (): void {
            DB::run('DELETE FROM audio_tracks');
            $known = array_map('intval', array_column(Environment::all(), 'id'));
            foreach (Request::arr('tracks') as $env => $t) {
                $media = is_array($t) ? Media::validId((int) ($t['media'] ?? 0), 'audio') : null;
                if ($media && ((int) $env === 0 || in_array((int) $env, $known, true))) {
                    DB::insert('audio_tracks', ['media_id' => $media, 'environment_id' => (int) $env ?: null, 'volume' => max(0, min(100, (int) ($t['volume'] ?? 60)))]);
                }
            }
        });
        $this->done('/admin/audio', 'حُفظت الأصوات.');
    }
}
