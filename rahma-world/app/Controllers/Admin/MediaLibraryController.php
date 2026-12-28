<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Models\Media;
use App\Services\Activity;
use App\Services\MediaStore;
use App\Services\Order;

final class MediaLibraryController extends Controller
{
    public function index(): void
    {
        $usage = static fn ($m) => $m + ['usage' => Media::usage((int) $m['id'])];
        $this->page('media', 'الوسائط', [
            'images' => array_map($usage, Media::ofKind('image')),
            'audio' => array_map($usage, Media::ofKind('audio')),
        ]);
    }

    public function upload(): void
    {
        $kind = Request::str('kind') === 'audio' ? 'audio' : 'image';
        $ok = 0;
        foreach (MediaStore::files('files') as $file) {
            try {
                MediaStore::store($file, $kind);
                $ok++;
            } catch (HttpException $e) {
                Session::flash('error', $file['name'] . ': ' . $e->getMessage());
            }
        }
        if ($ok) {
            Activity::log("رفع ملفات وسائط: $ok");
            Session::flash('ok', "رُفعت الملفات: $ok.");
        }
        Response::redirect('/admin/media');
    }

    public function rename(int $id): void
    {
        $this->find($id);
        DB::update('media', $id, ['title' => Request::str('title', 160)]);
        $this->done("/admin/media#media-$id", 'تغيّر اسم الملف.');
    }

    public function toGallery(int $id): void
    {
        if ($this->find($id)['kind'] !== 'image') {
            throw new HttpException(422);
        }
        if (!DB::value('SELECT 1 FROM gallery WHERE media_id=?', [$id])) {
            DB::insert('gallery', ['media_id' => $id, 'sort_order' => Order::next('gallery')]);
        }
        $this->done('/admin/gallery', 'أُضيفت الصورة إلى المعرض.');
    }

    public function delete(int $id): void
    {
        $this->find($id);
        MediaStore::delete($id);
        $this->done('/admin/media', 'حُذف الملف.');
    }

    private function find(int $id): array
    {
        return DB::one('SELECT * FROM media WHERE id=?', [$id]) ?? throw new HttpException(404);
    }
}
