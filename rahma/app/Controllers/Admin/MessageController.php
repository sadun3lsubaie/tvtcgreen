<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Models\Environment;
use App\Models\Message;
use App\Services\Order;

final class MessageController extends Controller
{
    private const SIZE = 25;
    private const EMPTY = ['id' => 0, 'title' => '', 'body' => '', 'category_id' => null, 'location_id' => null, 'presentation' => 'whisper', 'unlock_after' => 0, 'is_active' => 1];

    public function index(): void
    {
        $page = max(1, (int) Request::query('page', '1'));
        $f = ['category' => (int) Request::query('category'), 'environment' => (int) Request::query('environment'), 'q' => mb_substr(trim(Request::query('q')), 0, 100)];
        [$rows, $total] = Message::search($f['category'], $f['environment'], $f['q'], $page, self::SIZE);
        $this->page('messages', 'الرسائل', ['rows' => $rows, 'total' => $total, 'pages' => max(1, (int) ceil($total / self::SIZE)), 'pageNo' => $page, 'filter' => $f, 'counts' => Message::counts(), 'categories' => Message::categories(), 'environments' => Environment::all(), 'locations' => Environment::locations()]);
    }

    public function create(): void
    {
        $this->form(['location_id' => (int) Request::query('location') ?: null] + self::EMPTY);
    }

    public function edit(int $id): void
    {
        $this->form(Message::find($id) ?? throw new HttpException(404));
    }

    private function form(array $m, ?string $error = null): void
    {
        $this->page('message_form', $m['id'] ? 'تعديل رسالة' : 'رسالة جديدة', ['m' => $m, 'error' => $error, 'categories' => Message::categories(), 'locations' => Environment::locations()], $error ? 422 : 200);
    }

    private function input(): array
    {
        $pick = static fn (string $table, int $id) => $id && DB::value("SELECT 1 FROM $table WHERE id=?", [$id]) ? $id : null;
        return [
            'title' => Request::str('title', 160), 'body' => Request::str('body', 8000),
            'category_id' => $pick('message_categories', Request::int('category_id')), 'location_id' => $pick('locations', Request::int('location_id')),
            'presentation' => Request::str('presentation') === 'letter' ? 'letter' : 'whisper',
            'unlock_after' => max(0, min(1000, Request::int('unlock_after'))), 'is_active' => (int) Request::bool('is_active'),
        ];
    }

    public function store(): void
    {
        $data = $this->input();
        if ($data['body'] === '') {
            $this->form(['id' => 0] + $data, 'اكتب نص الرسالة.');
            return;
        }
        DB::insert('romantic_messages', $data + ['sort_order' => Order::next('romantic_messages')]);
        $this->done('/admin/messages', 'أُضيفت الرسالة.');
    }

    /** One message for each line. This is the quick way to add hundreds of messages. */
    public function many(): void
    {
        $lines = array_values(array_filter(array_map(static fn ($l) => Request::clean($l, 2000), explode("\n", Request::str('lines', 200000))), static fn ($l) => $l !== ''));
        if (!$lines) {
            $this->fail('/admin/messages', 'اكتب رسالة واحدة على الأقل، كل رسالة في سطر.');
            return;
        }
        $base = array_intersect_key($this->input(), array_flip(['category_id', 'location_id']));
        DB::transaction(static function () use ($lines, $base): void {
            $n = Order::next('romantic_messages');
            foreach ($lines as $l) {
                DB::insert('romantic_messages', $base + ['body' => $l, 'sort_order' => $n++]);
            }
        });
        $this->done('/admin/messages', 'أُضيفت الرسائل: ' . count($lines) . '.');
    }

    public function update(int $id): void
    {
        Message::find($id) ?? throw new HttpException(404);
        $data = $this->input();
        if ($data['body'] === '') {
            $this->form(['id' => $id] + $data, 'اكتب نص الرسالة.');
            return;
        }
        DB::update('romantic_messages', $id, $data);
        $this->done("/admin/messages/$id", 'حُفظت الرسالة.');
    }

    public function move(int $id): void
    {
        Order::shift('romantic_messages', $id, Request::str('direction'));
        Response::redirect('/admin/messages?page=' . max(1, Request::int('page')) . "#m-$id");
    }

    public function delete(int $id): void
    {
        DB::run('DELETE FROM romantic_messages WHERE id=?', [$id]);
        $this->done('/admin/messages', 'حُذفت الرسالة.');
    }
}
