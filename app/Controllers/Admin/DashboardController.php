<?php
declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Database as DB;
use App\Core\Request;
use App\Models\Game;
use App\Models\Reason;
use App\Models\Section;
use App\Models\Settings;
use App\Models\Surprise;

final class DashboardController extends Controller
{
    public function index(): void
    {
        $reasons = Reason::counts();
        $photos = (int) DB::value('SELECT COUNT(*) FROM gallery WHERE is_active=1');
        $questions = count(Game::questions(true));
        $letter = DB::one('SELECT * FROM letters WHERE id=1');
        $surprise = Surprise::get();
        $this->page('dashboard', 'الرئيسية', [
            'stats' => [
                ['الأقسام', count(Section::all()), 'sections'],
                ['الأقسام الظاهرة', count(Section::enabled()), 'sections'],
                ['صور المعرض', $photos, 'gallery'],
                ['الأسباب المكتوبة', $reasons['written'] . ' من ' . $reasons['total'], 'reasons'],
                ['أسئلة اللعبة الجاهزة', $questions, 'game'],
                ['ملفات الوسائط', (int) DB::value('SELECT COUNT(*) FROM media'), 'media'],
            ],
            'todo' => [
                ['ارفع صور فطوم', $photos > 0, 'gallery', 'gallery'],
                ['اكتب أسئلة اللعبة', $questions > 0, 'game', 'game'],
                ['اكتب مفاجأة اللعبة', Settings::get('game_reward') !== '', 'game', 'game'],
                ['اكتب الأسباب (' . $reasons['live'] . ' ظاهر)', $reasons['live'] >= 100, 'reasons', 'reasons'],
                ['اكتب الرسالة', trim($letter['body']) !== '', 'letter', 'letter'],
                ['ارفع تسجيلك الصوتي', (bool) $letter['audio_media_id'], 'letter', 'letter'],
                ['حدد تاريخ الميلاد', Settings::get('birthday_date') !== '', 'birthday', 'birthday'],
                ['اكتب رسالة الميلاد', Settings::get('birthday_message') !== '', 'birthday', 'birthday'],
                ['اكتب أمنيات السنة الجديدة', Settings::get('newyear_wishes') !== '', 'new-year', 'newyear'],
                ['جهّز المفاجأة الأخيرة', Surprise::hasContent($surprise), 'surprise', ''],
            ],
            'visited' => (int) DB::value('SELECT COUNT(DISTINCT section_id) FROM section_visits'),
            'activity' => DB::all('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 8'),
            'logins' => DB::all('SELECT * FROM login_logs ORDER BY id DESC LIMIT 8'),
        ]);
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
