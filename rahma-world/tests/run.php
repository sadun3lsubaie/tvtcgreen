<?php
declare(strict_types=1);

/**
 * Integration tests. They need an EMPTY test installation, because they install the site and change data.
 *
 * BASE=http://127.0.0.1/rahma DB_TEST_USER=root DB_TEST_PASS= php tests/run.php
 *
 * The web server must run on the same computer. The tests read the storage folder of the installation: APP_DIR.
 */
if (PHP_SAPI !== 'cli') {
    exit;
}
$appDir = rtrim(getenv('APP_DIR') ?: dirname(__DIR__), '/');
$base = rtrim(getenv('BASE') ?: 'http://127.0.0.1/rahma', '/');
$dbUser = getenv('DB_TEST_USER') ?: 'root';
$dbPass = getenv('DB_TEST_PASS') ?: '';
require dirname(__DIR__) . '/app/bootstrap.php';

use App\Services\Clock;
use App\Services\RichText;

$pass = 0;
$failed = [];
function check(string $name, bool $ok, mixed $info = ''): void
{
    global $pass, $failed;
    if ($ok) {
        $pass++;
        echo "  ok    $name\n";
    } else {
        $failed[] = $name;
        echo "  FAIL  $name " . mb_substr(is_string($info) ? $info : json_encode($info, JSON_UNESCAPED_UNICODE), 0, 400) . "\n";
    }
}
function group(string $n): void
{
    echo "\n$n\n";
}

final class Browser
{
    public int $status = 0;
    public string $body = '';
    public string $headers = '';
    private string $jar;

    public function __construct(private string $base)
    {
        $this->jar = tempnam(sys_get_temp_dir(), 'jar');
    }

    public function request(string $method, string $path, array|string|null $data = null, array $headers = [], bool $follow = true): self
    {
        $c = curl_init($this->base . $path);
        curl_setopt_array($c, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_COOKIEJAR => $this->jar, CURLOPT_COOKIEFILE => $this->jar,
            CURLOPT_FOLLOWLOCATION => $follow, CURLOPT_HTTPHEADER => $headers, CURLOPT_PROXY => '',
        ]);
        if ($method === 'POST') {
            curl_setopt($c, CURLOPT_POST, true);
            curl_setopt($c, CURLOPT_POSTFIELDS, $data ?? '');
        }
        $raw = (string) curl_exec($c);
        $size = curl_getinfo($c, CURLINFO_HEADER_SIZE);
        $this->status = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        $this->headers = substr($raw, 0, $size);
        $this->body = substr($raw, $size);
        curl_close($c);
        return $this;
    }

    public function get(string $path, array $headers = [], bool $follow = true): self
    {
        return $this->request('GET', $path, null, $headers, $follow);
    }

    public function csrf(string $page): string
    {
        $this->get($page);
        preg_match('/name="_csrf" value="([a-f0-9]{64})"/', $this->body, $m) || preg_match('/"csrf":"([a-f0-9]{64})"/', $this->body, $m);
        return $m[1] ?? '';
    }

    /** Loads $page for the token, then sends the form. */
    public function post(string $page, string $path, array $data = [], bool $multipart = false): self
    {
        $data['_csrf'] = $this->csrf($page);
        return $this->request('POST', $path, $multipart ? $data : http_build_query($data));
    }

    public function api(string $path, ?array $data = null): array
    {
        $h = ['Accept: application/json'];
        if ($data !== null) {
            $h[] = 'X-CSRF-Token: ' . $this->csrf('/');
        }
        $this->request($data === null ? 'GET' : 'POST', "/api/$path", $data === null ? null : http_build_query($data), $h);
        return json_decode($this->body, true) ?? [];
    }
}

const ADMIN = 'Test-Admin-Pass-1';
const ACCESS = 'كلمة-رحمة';
$tmp = sys_get_temp_dir() . '/rahma_tests_' . getmypid();
mkdir($tmp);

group('Unit: text and dates');
$h = RichText::render("مرحبا **رحمة** *هنا*\nسطر\n\n> اقتباس\n\n---\n\n<script>alert(1)</script> <img src=x onerror=alert(1)>");
check('formatting works', str_contains($h, '<strong>رحمة</strong>') && str_contains($h, '<em>هنا</em>') && str_contains($h, '<blockquote') && str_contains($h, '<hr>') && str_contains($h, '<br>'), $h);
check('a verse has one element for each line, and a bold paragraph is the main sentence', RichText::render("> أ\n> ب <b>\n\n**ج**") === '<blockquote dir="auto"><span>أ</span><span>ب &lt;b&gt;</span></blockquote><p dir="auto" class="loud"><strong>ج</strong></p>');
check('HTML stays text', !str_contains($h, '<script') && !str_contains($h, '<img'), $h);
$at = static fn (string $d) => new DateTimeImmutable($d);
check('birthday today in Riyadh, but yesterday in UTC', Clock::daysToBirthday('2000-03-10', $at('2026-03-09T21:30:00Z')) === 0);
check('birthday passed: next year', Clock::daysToBirthday('2000-03-10', $at('2026-03-11T12:00:00Z')) === 364);
check('29 February in a common year', Clock::daysToBirthday('2000-02-29', $at('2027-02-27T12:00:00Z')) === 1);
check('no date and wrong date', Clock::daysToBirthday('') === null && Clock::daysToBirthday('2000-13-40') === null);
check('Riyadh midnight is 21:00 UTC', Clock::parse('2027-01-01T00:00')?->getTimestamp() === 1798750800, Clock::parse('2027-01-01T00:00')?->getTimestamp());
check('wrong countdown date is refused', Clock::parse('2027-02-31 00:00') === null);

$out = new Browser($base);
group('Installation');
$out->get('/');
check('a new site opens the installer', $out->status === 200 && str_contains($out->body, 'admin_password_2'), $out->status);
$form = ['db_host' => '127.0.0.1', 'db_port' => (int) (getenv('DB_TEST_PORT') ?: 3306), 'db_name' => getenv('DB_TEST_NAME') ?: 'rahma_gift', 'db_user' => $dbUser, 'db_pass' => $dbPass, 'admin_user' => 'saad', 'admin_password' => ADMIN, 'admin_password_2' => ADMIN, 'access_password' => ACCESS];
$out->request('POST', '/install', http_build_query($form));
check('installation without a CSRF token is refused', $out->status === 403, $out->status);
$out->post('/install', '/install', ['admin_password' => 'short', 'admin_password_2' => 'short'] + $form);
check('a short administrator password is refused', $out->status === 422);
$out->post('/install', '/install', ['access_password' => ADMIN] + $form);
check('equal passwords are refused', $out->status === 422);
$out->post('/install', '/install', ['db_pass' => 'wrong-password'] + $form);
check('a wrong database password gives a clear message', $out->status === 422 && str_contains($out->body, 'قاعدة البيانات'), $out->status);
$out->post('/install', '/install', ['db_name' => 'x`; DROP'] + $form);
check('an unsafe database name is refused', $out->status === 422);
$token = $out->csrf('/install');
$out->request('POST', '/install', http_build_query(['_csrf' => $token] + $form), ['X-Forwarded-For: 203.0.113.9']);
check('a visitor from another address needs the key file', in_array($out->status, [403, 422], true) && !is_file("$appDir/storage/private/installed.lock"), $out->status);
$out->post('/install', '/install', $form);
check('installation completes', $out->status === 200 && str_contains($out->body, 'اكتمل التثبيت'), strip_tags($out->body));
check('the installer closes after use', $out->get('/install')->status === 404);
$pdo = new PDO("mysql:host=127.0.0.1;port={$form['db_port']};dbname={$form['db_name']};charset=utf8mb4", $dbUser, $dbPass);
$sql = static fn (string $q) => $pdo->query($q)->fetchColumn();
check('passwords are stored as hashes', str_starts_with((string) $sql("SELECT password_hash FROM users WHERE role='admin'"), '$2y$'));
check('content: 100 different reasons and 7 sections', $sql("SELECT COUNT(DISTINCT body) FROM love_reasons WHERE body<>''") == 100 && $sql('SELECT COUNT(*) FROM sections') == 7 && $sql("SELECT GROUP_CONCAT(slug) FROM sections WHERE is_enabled=0") === 'birthday');
check('content: 5 complete questions', $sql("SELECT COUNT(*) FROM game_questions q WHERE is_placeholder=0 AND is_active=1 AND 4=(SELECT COUNT(*) FROM game_answers a WHERE a.question_id=q.id AND a.answer NOT LIKE '[%') AND 1=(SELECT SUM(is_correct) FROM game_answers a WHERE a.question_id=q.id)") == 5);
check('content: letter, surprise and settings are written', $sql("SELECT COUNT(*) FROM letters WHERE body<>'' AND signature<>''") == 1 && $sql("SELECT COUNT(*) FROM surprise_settings WHERE message<>''") == 1 && $sql("SELECT COUNT(*) FROM site_settings WHERE setting_value<>'' AND setting_key IN ('birthday_message','newyear_wishes','newyear_final','game_reward','reasons_final')") == 5);
$content = array_filter(array_map('trim', preg_split('/;\s*\n/', preg_replace('/^\s*--.*$/m', '', file_get_contents("$appDir/database/content.sql")))));
$pdo->exec("UPDATE letters SET body='my text'");
$pdo->exec("UPDATE love_reasons SET body='' WHERE sort_order=7");
foreach ($content as $c) {
    $pdo->exec($c);
}
check('content: a second import keeps written texts and fills empty ones', $sql('SELECT body FROM letters') === 'my text' && $sql("SELECT COUNT(*) FROM love_reasons WHERE body=''") == 0 && $sql('SELECT COUNT(*) FROM game_questions') == 5);
// The next groups start from empty texts.
$pdo->exec("UPDATE love_reasons SET body=''");
$pdo->exec("UPDATE letters SET title='', body='', signature=''");
$pdo->exec("UPDATE surprise_settings SET message=''");
$pdo->exec('UPDATE game_questions SET is_placeholder=1, is_active=0');
$pdo->exec("DELETE FROM site_settings WHERE setting_key IN ('birthday_message','newyear_wishes','newyear_final','game_reward','reasons_final')");
check('seed: no media', $sql('SELECT COUNT(*) FROM media') == 0);

group('Private files');
foreach (['.env', '.git/config', 'app/bootstrap.php', 'config/database.php', 'database/schema.sql', 'storage/private/installed.lock', 'tests/run.php', 'README.md', 'public/assets/', '..%2f..%2fetc%2fpasswd', 'public/assets/..%2f..%2f.env'] as $p) {
    $out->get("/$p", [], false);
    check("$p is not public", in_array($out->status, [400, 403, 404], true) && !str_contains($out->body, 'DB_PASS'), $out->status);
}

group('Access without a login');
$anon = new Browser($base);
check('the world redirects to the login', str_contains($anon->get('/', [], false)->headers, '/login') && $anon->status === 303);
foreach (['', '/gallery', '/media', '/game', '/reasons', '/letter', '/garden', '/birthday', '/new-year', '/surprise', '/sections', '/settings', '/passwords', '/logs'] as $p) {
    $anon->get("/admin$p", [], false);
    check("/admin$p redirects to the login", $anon->status === 303 && str_contains($anon->headers, '/admin/login'), $anon->status);
}
foreach (['time', 'reasons', 'surprise'] as $p) {
    $anon->api($p);
    check("api/$p answers 401", $anon->status === 401, $anon->status);
}
$anon->get('/login');
check('security headers', str_contains($anon->headers, "script-src 'self'") && str_contains($anon->headers, 'nosniff') && str_contains($anon->headers, 'SAMEORIGIN'));
check('session cookie is HttpOnly and SameSite', (bool) preg_match('/rahma_sid=.*HttpOnly.*SameSite=Lax/i', (new Browser($base))->get('/login')->headers));
check('no PHP version in the headers', !str_contains($anon->headers, 'X-Powered-By'));

group('Login');
$her = new Browser($base);
$her->post('/login', '/login', ['password' => 'wrong']);
check('a wrong password is refused', $her->status === 422 && !str_contains($her->body, 'scene-world'));
$her->get('/login');
preg_match('/rahma_sid\s+(\S+)/', '', $x);
$r = $her->post('/login', '/login', ['password' => ACCESS]);
check('the correct password opens the world', $her->status === 200 && str_contains($her->body, 'scene-world'), $her->status);
check('the session ID changes at login', str_contains($her->headers, 'rahma_sid='));
check('the visitor cannot open the control panel', str_contains($her->get('/admin', [], false)->headers, '/admin/login'));
$her->request('POST', '/admin/letter', http_build_query(['_csrf' => $her->csrf('/'), 'body' => 'x']), [], false);
check('the visitor cannot change content', $her->status === 303 && $sql('SELECT body FROM letters') === '');
$admin = new Browser($base);
$admin->post('/admin/login', '/admin/login', ['username' => 'nobody', 'password' => 'x']);
$m1 = str_contains($admin->body, 'بيانات الدخول غير صحيحة');
$admin->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => 'x']);
check('the message does not show which field is wrong', $m1 && str_contains($admin->body, 'بيانات الدخول غير صحيحة'));
$admin->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => ACCESS]);
check('her password does not open the control panel', $admin->status === 422);
$admin->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => ADMIN]);
check('the administrator logs in', $admin->status === 200 && str_contains($admin->body, 'الرئيسية'), $admin->status);
foreach (['', '/gallery', '/media', '/game', '/game/new', '/game/1', '/reasons', '/letter', '/garden', '/birthday', '/new-year', '/surprise', '/sections', '/settings', '/passwords', '/logs'] as $p) {
    check("/admin$p opens", $admin->get("/admin$p")->status === 200, $admin->status);
}
$admin->request('POST', '/admin/letter', http_build_query(['body' => 'x']));
check('a change without a CSRF token is refused', $admin->status === 403 && $sql('SELECT body FROM letters') === '');
check('a change with GET is refused', $admin->get('/admin/logout')->status === 405);

group('Photographs');
$img = imagecreatetruecolor(900, 600);
imagefill($img, 0, 0, imagecolorallocate($img, 200, 120, 160));
imagefilledrectangle($img, 0, 0, 449, 599, imagecolorallocate($img, 10, 200, 10));
imagejpeg($img, "$tmp/plain.jpg");
// The same picture with an EXIF block: orientation 6 and a text marker
$tiff = "MM\x00\x2A\x00\x00\x00\x08\x00\x02\x01\x0E\x00\x02\x00\x00\x00\x0B\x00\x00\x00\x26\x01\x12\x00\x03\x00\x00\x00\x01\x00\x06\x00\x00\x00\x00\x00\x00SECRET-GPS\x00";
$exif = "Exif\0\0" . $tiff;
$raw = file_get_contents("$tmp/plain.jpg");
file_put_contents("$tmp/turned.jpg", substr($raw, 0, 2) . "\xFF\xE1" . pack('n', strlen($exif) + 2) . $exif . substr($raw, 2));
imagepng($img, "$tmp/p.png");
imagewebp($img, "$tmp/w.webp");
file_put_contents("$tmp/shell.jpg", '<?php echo 1;');
file_put_contents("$tmp/shell.php", $raw . '<?php echo 1;');
file_put_contents("$tmp/x.svg", '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
file_put_contents("$tmp/poly.jpg", $raw . '<?php echo "PAYLOAD";');
$up = static fn (array $files, array $more = []) => $admin->post('/admin/gallery', '/admin/gallery/upload', $more + array_combine(array_map(static fn ($i) => "photos[$i]", array_keys($files)), array_map(static fn ($f) => new CURLFile("$tmp/$f", 'image/jpeg', $f), $files)), true);
$up(['plain.jpg', 'turned.jpg', 'p.png', 'w.webp'], ['category' => 'سفر']);
check('4 photographs upload at once', $sql('SELECT COUNT(*) FROM gallery') == 4, strip_tags($admin->body));
$up(['shell.jpg']);
$up(['shell.php']);
$up(['x.svg']);
check('PHP and SVG files are refused', $sql('SELECT COUNT(*) FROM media') == 4 && str_contains($admin->body, 'غير مسموحة'));
$up(['poly.jpg']);
$files = glob("$appDir/storage/images/*");
check('metadata and hidden code are removed', $files && !array_filter($files, static fn ($f) => str_contains(file_get_contents($f), 'PAYLOAD') || str_contains(file_get_contents($f), 'SECRET-GPS')));
check('file names are random', !array_filter($files, static fn ($f) => !preg_match('/^[a-f0-9]{32}(_t)?\.(jpg|png)$/', basename($f))));
check('phone orientation is applied', $sql("SELECT CONCAT(width,'x',height) FROM media WHERE title='turned'") === '600x900', $sql("SELECT CONCAT(width,'x',height) FROM media WHERE title='turned'"));
$g = $pdo->query('SELECT g.id, m.public_id, m.id AS mid FROM gallery g JOIN media m ON m.id=g.media_id ORDER BY g.sort_order')->fetchAll();
$admin->post('/admin/gallery', "/admin/gallery/{$g[0]['id']}/save", ['caption' => '<b>تعليق</b>', 'note' => 'كلمة خاصة', 'category' => 'أول', 'happened_on' => '2026-05-01', 'is_favorite' => 1, 'is_active' => 1]);
$her->get('/');
check('caption, note and category appear for her', str_contains($her->body, '&lt;b&gt;تعليق&lt;/b&gt;') && str_contains($her->body, 'كلمة خاصة') && str_contains($her->body, 'أول') && !str_contains($her->body, '<b>تعليق'));
$admin->post('/admin/gallery', "/admin/gallery/{$g[0]['id']}/move", ['direction' => 'down']);
check('the order changes', $sql('SELECT id FROM gallery ORDER BY sort_order LIMIT 1') == $g[1]['id']);
$key = $g[0]['public_id'];
check('she opens the photograph', $her->get("/media/$key")->status === 200 && str_starts_with($her->body, "\xFF\xD8") && str_contains($her->headers, 'image/jpeg'));
check('she opens the small version', $her->get("/media/$key?thumb=1")->status === 200);
check('a stranger does not', $anon->get("/media/$key", [], false)->status === 303);
$admin->post('/admin/gallery', "/admin/gallery/{$g[0]['id']}/save", ['caption' => 'x']);
check('a hidden photograph is closed for her', $her->get("/media/$key")->status === 404 && !str_contains($her->get('/')->body, $key));
check('the administrator still sees it', $admin->get("/media/$key")->status === 200);
$before = count(glob("$appDir/storage/images/*"));
$admin->post('/admin/gallery', "/admin/gallery/{$g[0]['id']}/remove", ['with_file' => 1]);
check('deletion removes the row and both files', $sql("SELECT COUNT(*) FROM media WHERE id={$g[0]['mid']}") == 0 && count(glob("$appDir/storage/images/*")) === $before - 2);
$admin->post('/admin/gallery', "/admin/gallery/{$g[1]['id']}/remove");
check('removal keeps the file in the library', $sql("SELECT COUNT(*) FROM media WHERE id={$g[1]['mid']}") == 1);
$admin->post('/admin/media', "/admin/media/{$g[1]['mid']}/to-gallery");
$admin->post('/admin/media', "/admin/media/{$g[1]['mid']}/rename", ['title' => 'اسم جديد']);
check('library: add to the gallery and rename', $sql("SELECT COUNT(*) FROM gallery WHERE media_id={$g[1]['mid']}") == 1 && $sql("SELECT title FROM media WHERE id={$g[1]['mid']}") === 'اسم جديد');

group('Starter photographs');
$list = json_decode(file_get_contents("$appDir/database/gallery/gallery.json"), true);
$own = (int) $sql('SELECT COUNT(*) FROM gallery');
check('every photograph has a file, a caption, a category and a credit', $list !== [] && array_filter($list, static fn ($p) => !is_file("$appDir/database/gallery/{$p['file']}") || $p['caption'] === '' || $p['category'] === '' || !str_contains(file_get_contents("$appDir/database/gallery/CREDITS.md"), $p['file'])) === []);
if ($list !== []) {
    $her->request('POST', '/admin/gallery/starter', http_build_query(['_csrf' => $her->csrf('/')]), [], false);
    check('the visitor cannot add them', $her->status === 303 && $sql('SELECT COUNT(*) FROM gallery') == $own);
    $admin->post('/admin/gallery', '/admin/gallery/starter');
    check('one button adds all of them', $sql('SELECT COUNT(*) FROM gallery') == $own + count($list), strip_tags($admin->body));
    $admin->post('/admin/gallery', '/admin/gallery/upload');
    $admin->request('POST', '/admin/gallery/starter', http_build_query(['_csrf' => $admin->csrf('/admin/gallery')]));
    check('a second import adds nothing', $sql('SELECT COUNT(*) FROM gallery') == $own + count($list) && !str_contains($admin->get('/admin/gallery')->body, 'gallery/starter'));
    $her->get('/');
    check('she sees them with their captions', str_contains($her->body, e($list[0]['caption'])) && str_contains($her->body, 'data-credit="' . e(strstr($list[0]['title'], '©')) . '"'));
    $key = $sql("SELECT public_id FROM media WHERE title=" . $pdo->quote($list[0]['title']));
    check('they are private too', $her->get("/media/$key")->status === 200 && $anon->get("/media/$key", [], false)->status !== 200);
    foreach ($pdo->query('SELECT id, title FROM media')->fetchAll() as $m) {
        if (in_array($m['title'], array_column($list, 'title'), true)) {
            $admin->post('/admin/media', "/admin/media/{$m['id']}/delete");
        }
    }
    check('they can be deleted', $sql('SELECT COUNT(*) FROM gallery') == $own);
}

group('Game');
check('levels: the 10 lines reach her page', $her->get('/')->status === 200 && preg_match('/"levels":(\{.*?\]\s*,"final":".*?"\})/u', $her->body, $m) === 1 && count(array_filter(json_decode($m[1], true)['lines'])) === 10);
$admin->post('/admin/game', '/admin/game/levels', ['level_1' => 'جملة </script> جديدة', 'level_2' => '', 'levels_final' => 'النهاية هنا']);
check('levels: the administrator changes a line, an empty line gets the original text, and the text is safe', str_contains($her->get('/')->body, 'النهاية هنا') && !str_contains($her->body, 'جملة </script>') && $sql("SELECT setting_value FROM site_settings WHERE setting_key='level_1'") === 'جملة </script> جديدة' && $sql("SELECT setting_value FROM site_settings WHERE setting_key='level_2'") !== '');
$her->request('POST', '/admin/game/levels', http_build_query(['_csrf' => $her->csrf('/'), 'level_1' => 'z']), [], false);
check('levels: the visitor cannot change them', $sql("SELECT setting_value FROM site_settings WHERE setting_key='level_1'") !== 'z');
check('placeholders are not playable', $her->api('game/start', ['go' => 1])['questions'] === []);
$admin->post('/admin/game/new', '/admin/game/new', ['question' => 'س', 'answers' => ['أ', ''], 'correct' => 0]);
check('one answer is not sufficient', $admin->status === 422 && str_contains($admin->body, 'خيارين'));
$admin->post('/admin/game/new', '/admin/game/new', ['question' => 'س', 'answers' => ['أ', 'ب', '', ''], 'correct' => 3]);
check('the correct answer must have text', $admin->status === 422);
foreach ([1, 2, 3, 4] as $n) {
    $admin->post('/admin/game/new', '/admin/game/new', ['question' => "سؤال اختبار $n", 'answers' => ['صح', 'خطأ 1', 'خطأ 2', ''], 'correct' => 0, 'is_active' => 1]);
}
$admin->post('/admin/game', '/admin/game/messages', ['game_msg_low' => 'منخفض', 'game_msg_mid' => 'متوسط', 'game_msg_high' => 'كامل', 'game_reward' => 'المكافأة السرية']);
check('the reward is not in the page', !str_contains($her->get('/')->body, 'المكافأة السرية'));
$play = static function (int $right) use ($her, $sql): array {
    $qs = $her->api('game/start', ['go' => 1])['questions'];
    foreach ($qs as $i => $q) {
        $want = $i < $right ? 1 : 0;
        $her->api('game/answer', ['question' => $q['id'], 'answer' => $sql("SELECT id FROM game_answers WHERE question_id={$q['id']} AND is_correct=$want LIMIT 1")]);
    }
    return $her->api('game/finish', ['go' => 1]);
};
$start = $her->api('game/start', ['go' => 1]);
check('4 questions, and no solution in the data', count($start['questions']) === 4 && !str_contains($her->body, 'correct'));
$her->api('game/finish', ['go' => 1]);
check('a round without answers cannot finish', $her->status === 422);
$q = $start['questions'][0]['id'];
$wrong = $sql("SELECT id FROM game_answers WHERE question_id=$q AND is_correct=0 LIMIT 1");
$right = $sql("SELECT id FROM game_answers WHERE question_id=$q AND is_correct=1");
$a = $her->api('game/answer', ['question' => $q, 'answer' => $wrong]);
$b = $her->api('game/answer', ['question' => $q, 'answer' => $right]);
check('the first answer counts', $a['correct'] === false && $b['correct'] === false && $a['correctId'] == $right);
$her->api('game/answer', ['question' => $q, 'answer' => 999999]);
check('an unknown answer is refused', $her->status === 422);
foreach ([[1, 'منخفض'], [2, 'متوسط'], [4, 'كامل']] as [$n, $msg]) {
    $r = $play($n);
    check("score $n of 4", ($r['score'] ?? null) === $n && $r['total'] === 4 && $r['message'] === $msg && $r['reward'] === 'المكافأة السرية', $r);
}
$qid = $sql("SELECT id FROM game_questions WHERE question='سؤال اختبار 4'");
$admin->post("/admin/game/$qid", "/admin/game/$qid", ['question' => 'سؤال معدل', 'answers' => ['1', '2'], 'correct' => 1, 'is_active' => 1]);
check('a question changes', $sql("SELECT answer FROM game_answers WHERE question_id=$qid AND is_correct=1") === '2');
$admin->post('/admin/game', "/admin/game/$qid/delete");
check('a question and its answers are deleted', $sql("SELECT COUNT(*) FROM game_answers WHERE question_id=$qid") == 0);

group('Reasons');
check('empty cards do not appear', $her->api('reasons')['reasons'] === []);
$admin->post('/admin/reasons', '/admin/reasons/fill', ['lines' => implode("\n", array_map(static fn ($i) => "سبب تجريبي $i", range(1, 102)))]);
check('102 lines fill 100 cards and add 2', $sql('SELECT COUNT(*) FROM love_reasons') == 102 && count($her->api('reasons')['reasons']) === 102);
$id = $sql('SELECT id FROM love_reasons ORDER BY sort_order LIMIT 1');
$admin->post('/admin/reasons', '/admin/reasons', ['page' => 1, 'reasons' => [$id => ['body' => 'نص معدل', 'is_milestone' => 1]]]);
check('edit and hide', $sql("SELECT body FROM love_reasons WHERE id=$id") === 'نص معدل' && count($her->api('reasons')['reasons']) === 101);
$admin->post('/admin/reasons', "/admin/reasons/$id/move", ['position' => 50]);
check('move to position 50', $sql("SELECT sort_order FROM love_reasons WHERE id=$id") == 50);
$admin->post('/admin/reasons', "/admin/reasons/$id/delete");
$admin->post('/admin/reasons', '/admin/reasons/add');
check('delete and add', $sql("SELECT COUNT(*) FROM love_reasons WHERE id=$id") == 0 && $sql('SELECT COUNT(*) FROM love_reasons') == 102);

group('Letter');
$admin->post('/admin/letter', '/admin/letter', ['title' => 'عنوان', 'body' => "نص **مهم** <script>x</script>", 'signature' => 'توقيع']);
$her->get('/');
check('the letter appears and HTML stays text', str_contains($her->body, '<strong>مهم</strong>') && str_contains($her->body, '&lt;script&gt;x'));
check('there is no voice field in the control panel or the messages', array_filter(['letter', 'birthday', 'new-year', 'surprise'], static fn ($x) => str_contains($admin->get("/admin/$x")->body, 'accept=".m4a')) === [] && !str_contains($her->body, '<audio') && !str_contains($her->body, 'data-player'));

group('Background music');
$n = 16000;
file_put_contents("$tmp/music.wav", 'RIFF' . pack('V', 36 + $n) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, 8000, 8000, 1, 8) . 'data' . pack('V', $n) . str_repeat("\x80\x90", $n / 2));
file_put_contents("$tmp/fake.mp3", '<?php echo 1;');
$admin->post('/admin/settings', '/admin/settings', ['music_mode' => 'synth', 'music_media_id_file' => new CURLFile("$tmp/fake.mp3")], true);
check('a bad audio file is refused', $sql("SELECT COUNT(*) FROM media WHERE kind='audio'") == 0 && str_contains($admin->body, 'غير مدعوم'));
$admin->post('/admin/settings', '/admin/settings', ['music_mode' => 'upload', 'music_media_id_file' => new CURLFile("$tmp/music.wav")], true);
[$musicId, $music] = $pdo->query("SELECT id, public_id FROM media WHERE kind='audio'")->fetch(PDO::FETCH_NUM);
$her->get("/media/$music", ['Range: bytes=0-1']);
check('Safari byte range: 206', $her->status === 206 && $her->body === 'RI' && str_contains($her->headers, 'bytes 0-1/' . ($n + 44)), $her->headers);
$her->get("/media/$music", ['Range: bytes=-4']);
check('last bytes', $her->status === 206 && strlen($her->body) === 4);
check('a range outside the file: 416', $her->get("/media/$music", ['Range: bytes=999999-'])->status === 416);
check('the complete file', strlen($her->get("/media/$music")->body) === $n + 44 && str_contains($her->headers, 'audio/wav'));
check('a visitor without a login cannot open the music', $anon->get("/media/$music", [], false)->status !== 200);
$admin->post('/admin/settings', '/admin/settings', ['music_mode' => 'synth', 'music_media_id' => $musicId]);
check('an unused file is closed to the visitor', $her->get("/media/$music")->status === 404, $her->status);

$secs = static fn (array $off) => $admin->post('/admin/sections', '/admin/sections', ['sections' => array_column(array_map(static fn ($r) => ['id' => $r['id'], 'v' => in_array($r['slug'], $off, true) ? ['title_ar' => ''] : ['is_enabled' => 1]], $pdo->query('SELECT id, slug FROM sections')->fetchAll()), 'v', 'id')]);

group('The garden');
$admin->post('/admin/garden', '/admin/garden', ['garden_lines' => "وردة 1\n<b>وردة 2</b>", 'garden_final' => 'آخر وردة']);
$her->get('/');
check('the words of the garden come from the control panel, as plain text', str_contains($her->body, 'data-line="وردة 1"') && str_contains($her->body, '&lt;b&gt;وردة 2') && !str_contains($her->body, '<b>وردة 2') && str_contains($her->body, 'آخر وردة'));
$her->request('POST', '/admin/garden', http_build_query(['_csrf' => $her->csrf('/'), 'garden_final' => 'x']), [], false);
check('the visitor cannot change the garden', $her->status === 303 && str_contains($her->get('/')->body, 'آخر وردة'));

group('Birthday and new year');
check('no birthday date: no guess, and no section', !str_contains($her->get('/')->body, 'birthday-when') && !str_contains($her->body, 'scene-birthday'));
$secs([]); // all sections on
$today = (new DateTimeImmutable('now', new DateTimeZone('Asia/Riyadh')))->format('m-d');
$admin->post('/admin/birthday', '/admin/birthday', ['birthday_date' => "2000-$today", 'birthday_name' => 'رحمة', 'birthday_title' => 'عنوان الميلاد', 'birthday_message' => 'رسالة ميلاد', 'birthday_cake_text' => 'كيك', 'birthday_candles' => 99]);
$her->get('/');
check('birthday settings appear', str_contains($her->body, 'اليوم يومك') && str_contains($her->body, 'عنوان الميلاد') && str_contains($her->body, 'رسالة ميلاد') && str_contains($her->body, '"candles":12') && str_contains($her->body, '"confetti":false'));
check('the default target is 2027-01-01 00:00 in Riyadh', str_contains($her->body, '"target":1798750800000'));
$admin->post('/admin/new-year', '/admin/new-year', ['countdown_target' => 'garbage', 'newyear_wishes' => "أمنية 1\nأمنية 2", 'newyear_final' => 'النهاية']);
$her->get('/');
check('wishes appear, and a wrong date does not change the target', str_contains($her->body, 'أمنية 2') && str_contains($her->body, 'النهاية') && str_contains($her->body, '"target":1798750800000'));
$t = $her->api('time')['now'] ?? 0;
check('server time', abs($t - microtime(true) * 1000) < 3000);
$her->get('/?newyear=after');
check('she cannot open the celebration early', str_contains($her->body, '"target":1798750800000'));

$admin->post('/admin/new-year', '/admin/new-year', ['countdown_target' => '2027-01-01T00:00', 'newyear_stages' => "سطر أول\n\nسطر ثاني", 'newyear_wishes' => "أمنية 1\nأمنية 2", 'newyear_final' => 'النهاية']);
$admin->post('/admin/birthday', '/admin/birthday', ['birthday_name' => 'رحمة', 'birthday_candles' => 5, 'birthday_balloons' => 1, 'birthday_balloon_lines' => "كلمة بالونة\n<b>x</b>"]);
$admin->post('/admin/reasons', '/admin/reasons/final', ['reasons_final' => 'ختام', 'reasons_notes' => "بعد عشرة\nبعد 25"]);
preg_match('~id="config">(.*?)</script>~s', $her->get('/')->body, $m);
$conf = json_decode($m[1] ?? '', true);
check('the countdown target is midnight in Riyadh', ($conf['target'] ?? 0) === 1798750800000);
check('the lines under the counter come from the control panel', ($conf['stages'] ?? []) === ['سطر أول', 'سطر ثاني']);
check('the balloon lines come from the control panel', ($conf['birthday']['balloons'] ?? []) === ['كلمة بالونة', '<b>x</b>'] && !str_contains($her->body, '<b>x</b>'));
check('the card notes come from the control panel', ($her->api('reasons')['notes'] ?? []) === ['بعد عشرة', 'بعد 25']);
check('the live counter is on the map', str_contains($her->get('/')->body, 'id="chip-time"'));

group('Last surprise');
check('no content: she does not see it', !str_contains($her->get('/')->body, 'scene-surprise'));
$admin->post('/admin/surprise', '/admin/surprise', ['is_enabled' => 1, 'unlock_mode' => 'explore', 'required_sections' => 7, 'title' => 'سر', 'message' => 'الرسالة السرية جدًا', 'photo_media_id_file' => new CURLFile("$tmp/p.png", 'image/png', 'p.png')], true);
$secret = $sql('SELECT m.public_id FROM surprise_settings s JOIN media m ON m.id=s.photo_media_id');
$her->get('/');
check('locked: the page does not contain the secret', str_contains($her->body, 'scene-surprise') && !str_contains($her->body, 'السرية جدًا') && !str_contains($her->body, (string) $secret));
$her->api('surprise');
check('locked: the API answers 403', $her->status === 403);
check('locked: the photograph is closed', $her->get("/media/$secret")->status === 404);
foreach (['gallery', 'game', 'reasons', 'garden', 'letter', 'birthday', 'bad-name'] as $s) {
    $st = $her->api('visit', ['section' => $s])['surprise'];
}
check('6 of 7 sections: locked', $st['visited'] === 6 && !$st['unlocked'], $st);
$secs(['newyear']);
check('a hidden section never blocks the surprise', $her->api('surprise')['ok'] ?? false);
check('a hidden section disappears', !str_contains($her->get('/')->body, 'scene-newyear'));
$secs(['reasons', 'gallery']);
$her->api('reasons');
check('the API of a hidden section is closed', $her->status === 404);
$gkey = $sql('SELECT m.public_id FROM gallery g JOIN media m ON m.id=g.media_id WHERE g.is_active=1 LIMIT 1');
check('the photographs of a hidden gallery are closed', $her->get("/media/$gkey")->status === 404);
$secs([]);
$her->api('visit', ['section' => 'newyear']);
$s = $her->api('surprise');
check('7 of 7 sections: open', str_contains($s['html'] ?? '', 'السرية جدًا') && $her->get("/media/$secret")->status === 200, $s);
$admin->post('/admin/surprise', '/admin/surprise/reset');
$her->api('surprise');
check('reset locks it again', $her->status === 403);
check('the administrator can always test it', $admin->api('surprise')['ok'] ?? false);
$admin->post('/admin/surprise', '/admin/surprise', ['is_enabled' => 1, 'unlock_mode' => 'date', 'unlock_at' => '2099-01-01T00:00', 'message' => 'x', 'required_sections' => 7]);
$her->api('surprise');
$l = $her->status;
$admin->post('/admin/surprise', '/admin/surprise', ['is_enabled' => 1, 'unlock_mode' => 'date', 'unlock_at' => '2020-01-01T00:00', 'message' => 'x', 'required_sections' => 7]);
$her->api('surprise');
check('unlock by date', $l === 403 && $her->status === 200, [$l, $her->status]);

group('Settings and language');
$set = ['site_title' => 'عنوان <x>', 'display_name' => 'رحمة', 'color_rose' => 'red;}body{', 'color_gold' => '#ABCDEF', 'motion' => 'bad', 'music_mode' => 'off'];
$admin->post('/admin/settings', '/admin/settings', $set);
$her->get('/');
check('settings apply, and wrong values are refused', str_contains($her->body, '<title>عنوان &lt;x&gt;</title>') && str_contains($her->body, '--gold:#ABCDEF') && str_contains($her->body, '--rose:#F07F9C') && str_contains($her->body, 'data-motion="full"'));
$her->post('/', '/language', ['lang' => 'en']);
check('English is left to right', str_contains($her->body, 'lang="en" dir="ltr"') && str_contains($her->body, 'A whole sky'));
$her->post('/', '/language', ['lang' => 'ar']);
check('Arabic is right to left', str_contains($her->body, 'lang="ar" dir="rtl"'));

group('Passwords and logout');
$new = 'New-Access-9';
$admin->post('/admin/passwords', '/admin/passwords', ['role' => 'visitor', 'current_password' => 'bad', 'new_password' => $new, 'new_password_2' => $new]);
check('the current password is necessary', str_contains($admin->body, 'الحالية غير صحيحة') && $her->get('/', [], false)->status === 200);
$admin->post('/admin/passwords', '/admin/passwords', ['role' => 'visitor', 'current_password' => ADMIN, 'new_password' => $new, 'new_password_2' => $new]);
check('a new password ends her old session', $her->get('/', [], false)->status === 303);
$her->post('/login', '/login', ['password' => ACCESS]);
$old = $her->status;
$her->post('/login', '/login', ['password' => $new]);
check('only the new password works', $old === 422 && $her->status === 200);
$other = new Browser($base);
$other->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => ADMIN]);
$admin->post('/admin/passwords', '/admin/passwords', ['role' => 'admin', 'current_password' => ADMIN, 'new_password' => ADMIN . '2', 'new_password_2' => ADMIN . '2']);
check('a new administrator password ends the other sessions only', $admin->get('/admin', [], false)->status === 200 && $other->get('/admin', [], false)->status === 303);
$her->post('/', '/logout');
check('she can leave', $her->get('/', [], false)->status === 303);
$admin->post('/admin', '/admin/logout');
check('the administrator can log out', $admin->get('/admin', [], false)->status === 303);

group('Login limit');
$bot = new Browser($base);
$codes = [];
for ($i = 0; $i < 7; $i++) {
    $codes[] = $bot->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => "guess$i"])->status;
}
check('attempt 6 is blocked', $codes === [422, 422, 422, 422, 422, 429, 429], $codes);
$bot->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => ADMIN . '2']);
check('the correct password is also blocked in this period', $bot->status === 429);
$pdo->exec("UPDATE login_logs SET created_at = created_at - INTERVAL 16 MINUTE WHERE success=0");
$bot->post('/admin/login', '/admin/login', ['username' => 'saad', 'password' => ADMIN . '2']);
check('after 15 minutes the login works', $bot->status === 200 && str_contains($bot->body, 'الرئيسية'));

$log = "$appDir/storage/private/error.log";
check('no server errors in the log', !is_file($log) || filesize($log) === 0, is_file($log) ? file_get_contents($log) : '');
array_map('unlink', glob("$tmp/*"));
rmdir($tmp);
echo "\n" . $pass . ' passed, ' . count($failed) . " failed\n";
foreach ($failed as $f) {
    echo "  - $f\n";
}
exit($failed ? 1 : 0);
