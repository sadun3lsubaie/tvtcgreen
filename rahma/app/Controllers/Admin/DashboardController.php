<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;
use App\Core\Session;
use App\Models\Environment;
use App\Models\Message;

final class DashboardController extends Controller
{
    public function index(): void
    {
        $m = Message::counts();
        $on = array_count_values(array_column(Environment::enabled(), 'kind'));
        $this->page('dashboard', 'الرئيسية', [
            'stats' => [
                ['كل الرسائل', $m['total'], 'messages'], ['الرسائل الفعالة', $m['active'], 'messages'], ['رسائل بدون مكان', $m['free'], 'messages'],
                ['العوالم المفتوحة', $on['world'] ?? 0, 'environments'], ['الغرف السرية', $on['room'] ?? 0, 'environments'], ['ملفات الوسائط', (int) DB::value('SELECT COUNT(*) FROM media'), 'media'],
            ],
            'found' => (int) DB::value('SELECT COUNT(*) FROM discoveries'),
            'progress' => DB::all('SELECT e.title, p.visits, p.last_visited_at FROM visitor_progress p JOIN environments e ON e.id=p.environment_id ORDER BY p.last_visited_at DESC'),
            'activity' => DB::all('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8'),
            'logins' => DB::all('SELECT * FROM login_logs ORDER BY id DESC LIMIT 8'),
        ]);
    }

    public function reset(): void
    {
        DB::run('DELETE FROM discoveries');
        DB::run('DELETE FROM visitor_progress');
        Session::forget('preview_found');
        $this->done('/admin', 'رجع التقدم إلى البداية.');
    }

    public function logs(): void
    {
        $page = max(1, (int) Request::query('page', '1'));
        $offset = ($page - 1) * 50;
        $this->page('logs', 'السجلات', [
            'pageNo' => $page,
            'activity' => DB::all("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 50 OFFSET $offset"),
            'logins' => DB::all("SELECT * FROM login_logs ORDER BY id DESC LIMIT 50 OFFSET $offset"),
        ]);
    }
}
