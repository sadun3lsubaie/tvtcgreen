<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Environment;
use App\Models\Media;
use App\Services\Order;

final class EnvironmentController extends Controller
{
    public const OBJECTS = ['bottle' => 'قارورة', 'pearl' => 'لؤلؤة', 'shell' => 'صدفة', 'flower' => 'وردة', 'light' => 'ضوء', 'letter' => 'ظرف', 'heart' => 'قلب', 'star' => 'نجمة', 'leaf' => 'غصن مضيء', 'fountain' => 'نافورة', 'chest' => 'صندوق', 'butterfly' => 'فراشة'];

    public function index(): void
    {
        $this->page('environments', 'العوالم والغرف', ['all' => Environment::all(), 'names' => array_column(Environment::locations(), 'name', 'id')]);
    }

    public function edit(int $id): void
    {
        $e = Environment::find($id) ?? throw new HttpException(404);
        $this->page('environment_form', $e['title'], ['env' => $e, 'places' => Environment::locations($id), 'allPlaces' => Environment::locations(), 'objects' => self::OBJECTS]);
    }

    public function update(int $id): void
    {
        Environment::find($id) ?? throw new HttpException(404);
        $title = Request::str('title', 120);
        if ($title === '') {
            $this->fail("/admin/environments/$id", 'اكتب اسم المكان.');
            return;
        }
        DB::transaction(static function () use ($id, $title): void {
            DB::update('environments', $id, ['title' => $title, 'welcome' => Request::str('welcome', 400), 'description' => Request::str('description', 400), 'whispers' => Request::str('whispers', 6000), 'is_enabled' => (int) Request::bool('is_enabled')]);
            $loc = Request::int('rule_location_id');
            Environment::setRule($id, Request::str('rule'), max(0, min(500, Request::int('needed'))), $loc && DB::value('SELECT 1 FROM locations WHERE id=?', [$loc]) ? $loc : null);
            foreach (Request::arr('places') as $pid => $p) {
                if (is_array($p) && ctype_digit((string) $pid) && DB::value('SELECT 1 FROM locations WHERE id=? AND environment_id=?', [$pid, $id])) {
                    $num = static fn (string $k, int $lo, int $hi) => max($lo, min($hi, (int) ($p[$k] ?? 0)));
                    DB::update('locations', (int) $pid, ['name' => Request::clean($p['name'] ?? '', 120) ?: 'مكان', 'object_type' => isset(self::OBJECTS[$p['object_type'] ?? '']) ? $p['object_type'] : 'light', 'travel_at' => $num('travel_at', 10, 145), 'pos_x' => $num('pos_x', -90, 90), 'pos_y' => $num('pos_y', -90, 90), 'is_enabled' => (int) !empty($p['is_enabled'])]);
                }
            }
            $new = Request::str('new_place', 120);
            if ($new !== '') {
                DB::insert('locations', ['environment_id' => $id, 'slug' => 'place-' . bin2hex(random_bytes(5)), 'name' => $new, 'object_type' => 'light', 'travel_at' => 75]);
            }
        });
        $this->done("/admin/environments/$id", 'حُفظ المكان.');
    }

    public function move(int $id): void
    {
        Order::shift('environments', $id, Request::str('direction'));
        Response::redirect('/admin/environments');
    }
}
