<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;
use App\Core\Response;
use App\Models\Reason;
use App\Models\Settings;
use App\Services\Order;

final class ReasonController extends Controller
{
    private const SIZE = 20;

    public function index(): void
    {
        $counts = Reason::counts();
        $pages = max(1, (int) ceil($counts['total'] / self::SIZE));
        $page = min($pages, max(1, (int) Request::query('page', '1')));
        $this->page('reasons', 'الأسباب', [
            'counts' => $counts, 'pages' => $pages, 'pageNo' => $page, 'offset' => ($page - 1) * self::SIZE,
            'reasons' => Reason::page($page, self::SIZE), 'final' => Settings::get('reasons_final'), 'notes' => Settings::get('reasons_notes'),
        ]);
    }

    public function save(): void
    {
        DB::transaction(static function (): void {
            foreach (Request::arr('reasons') as $id => $r) {
                if (is_array($r) && ctype_digit((string) $id)) {
                    DB::update('love_reasons', (int) $id, [
                        'body' => Request::clean($r['body'] ?? '', 600),
                        'is_milestone' => (int) !empty($r['is_milestone']),
                        'is_active' => (int) !empty($r['is_active']),
                    ]);
                }
            }
        });
        $this->done($this->back(), 'حُفظت الأسباب.');
    }

    public function fill(): void
    {
        $lines = array_filter(array_map(static fn ($l) => Request::clean($l, 600), explode("\n", Request::str('lines', 60000))), static fn ($l) => $l !== '');
        if (!$lines) {
            $this->fail('/admin/reasons', 'اكتب سببًا واحدًا على الأقل، كل سبب في سطر.');
            return;
        }
        $n = Reason::fill(array_values($lines));
        $this->done('/admin/reasons', "أُضيفت الأسباب: $n.");
    }

    public function add(): void
    {
        DB::insert('love_reasons', ['sort_order' => Order::next('love_reasons')]);
        $last = (int) ceil(Reason::counts()['total'] / self::SIZE);
        $this->done("/admin/reasons?page=$last", 'أُضيفت بطاقة فارغة في النهاية.');
    }

    public function final(): void
    {
        Settings::save(['reasons_final' => Request::str('reasons_final', 1000), 'reasons_notes' => Request::str('reasons_notes', 1500)]);
        $this->done('/admin/reasons', 'حُفظت رسائل البطاقات.');
    }

    public function move(int $id): void
    {
        $pos = Request::int('position');
        Order::move('love_reasons', $id, $pos);
        $total = Reason::counts()['total'];
        Response::redirect('/admin/reasons?page=' . (int) ceil(max(1, min($pos, $total)) / self::SIZE) . "#reason-$id");
    }

    public function delete(int $id): void
    {
        DB::run('DELETE FROM love_reasons WHERE id=?', [$id]);
        $this->done($this->back(), 'حُذفت البطاقة.');
    }

    private function back(): string
    {
        return '/admin/reasons?page=' . max(1, Request::int('page'));
    }
}
