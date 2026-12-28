<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Models\Gallery;
use App\Services\Activity;
use App\Services\MediaStore;
use App\Services\Order;
use App\Services\StarterGallery;

final class GalleryController extends Controller
{
    public function index(): void
    {
        $this->page('gallery', 'المعرض', ['photos' => Gallery::all(), 'categories' => Gallery::categories(), 'starter' => count(StarterGallery::missing())]);
    }

    public function upload(): void
    {
        $files = MediaStore::files('photos');
        if (!$files) {
            $this->fail('/admin/gallery', 'اختر صورة واحدة على الأقل.');
            return;
        }
        $category = Gallery::categoryId(Request::str('category', 60));
        $ok = 0;
        foreach ($files as $file) {
            try {
                DB::insert('gallery', ['media_id' => MediaStore::store($file, 'image'), 'category_id' => $category, 'sort_order' => Order::next('gallery')]);
                $ok++;
            } catch (HttpException $e) {
                Session::flash('error', $file['name'] . ': ' . $e->getMessage());
            }
        }
        Gallery::pruneCategories();
        if ($ok) {
            Activity::log("رفع صور إلى المعرض: $ok");
            Session::flash('ok', "رُفعت الصور: $ok.");
        }
        Response::redirect('/admin/gallery');
    }

    public function starter(): void
    {
        $n = StarterGallery::import();
        $this->done('/admin/gallery', "أُضيفت الصور الجاهزة: $n.");
    }

    public function save(int $id): void
    {
        $this->find($id);
        $date = Request::str('happened_on', 10);
        $d = \DateTimeImmutable::createFromFormat('!Y-m-d', $date);
        Gallery::save($id, [
            'caption' => Request::str('caption', 300),
            'is_favorite' => (int) Request::bool('is_favorite'),
            'is_active' => (int) Request::bool('is_active'),
        ], Request::str('category', 60), Request::str('note', 3000), $d && $d->format('Y-m-d') === $date ? $date : null);
        $this->done("/admin/gallery#photo-$id", 'حُفظت الصورة.');
    }

    public function move(int $id): void
    {
        $this->find($id);
        Order::shift('gallery', $id, Request::str('direction'));
        Response::redirect("/admin/gallery#photo-$id");
    }

    public function remove(int $id): void
    {
        $g = $this->find($id);
        if (Request::bool('with_file')) {
            MediaStore::delete((int) $g['media_id']);
            $this->done('/admin/gallery', 'حُذفت الصورة نهائيًا.');
            return;
        }
        DB::run('DELETE FROM gallery WHERE id=?', [$id]);
        Gallery::pruneCategories();
        $this->done('/admin/gallery', 'أُزيلت الصورة من المعرض. الملف باقٍ في الوسائط.');
    }

    private function find(int $id): array
    {
        return Gallery::find($id) ?? throw new HttpException(404);
    }
}
