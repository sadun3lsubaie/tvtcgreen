<?php
declare(strict_types=1);

/**
 * Integration tests. They need an EMPTY test installation, because they install the site and change data.
 * BASE=http://127.0.0.1/rahma APP_DIR=/var/www/html/rahma DB_TEST_USER=root DB_TEST_PASS= php tests/run.php
 */
if (PHP_SAPI !== 'cli') {
    exit;
}
$app = rtrim(getenv('APP_DIR') ?: dirname(__DIR__), '/');
$base = rtrim(getenv('BASE') ?: 'http://127.0.0.1/rahma', '/');
$dbUser = getenv('DB_TEST_USER') ?: 'root';
$dbPass = getenv('DB_TEST_PASS') ?: '';
$dbName = getenv('DB_TEST_NAME') ?: 'rahma_test';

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
        echo "  FAIL  $name " . mb_substr(is_string($info) ? $info : json_encode($info, JSON_UNESCAPED_UNICODE), 0, 300) . "\n";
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

$her = new Browser($base);
$owner = new Browser($base);
$stranger = new Browser($base);
$q = static fn (string $sql) => (new PDO("mysql:host=127.0.0.1;dbname=$GLOBALS[dbName];charset=utf8mb4", $GLOBALS['dbUser'], $GLOBALS['dbPass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]))->query($sql)->fetchAll(PDO::FETCH_ASSOC);

group('Installation');
$form = ['db_host' => '127.0.0.1', 'db_port' => 3306, 'db_name' => $dbName, 'db_user' => $dbUser, 'db_pass' => $dbPass, 'admin_user' => 'owner', 'admin_password' => 'Owner-test-123', 'admin_password_2' => 'Owner-test-123', 'access_password' => 'Her-test-456'];
$owner->post('/install', '/install', ['admin_password' => 'short', 'admin_password_2' => 'short'] + $form);
check('a short administrator password is refused', $owner->status === 422);
$owner->post('/install', '/install', $form);
check('the installation finishes', str_contains($owner->body, 'name="username"'), $owner->body);
check('the installer is closed after that', $stranger->get('/install')->status === 404);
check('the 14 tables exist', count($q('SHOW TABLES')) === 14, $q('SHOW TABLES'));
check('passwords are saved as hashes', count(array_filter($q('SELECT password_hash h FROM users'), static fn ($u) => password_get_info($u['h'])['algo'] !== null)) === 2);

group('What a stranger can see');
foreach (['/' => 'the world', '/admin' => 'the control panel', '/admin/messages' => 'the messages'] as $p => $n) {
    $stranger->get($p, [], false);
    check("$n needs a login", in_array($stranger->status, [302, 303], true), (string) $stranger->status);
}
foreach (['world', 'letter', 'kept'] as $p) {
    check("api/$p needs a login", $stranger->get("/api/$p", ['Accept: application/json'])->status === 401, (string) $stranger->status);
}
foreach (['/.env', '/.env.example', '/database/schema.sql', '/database/content.json', '/app/bootstrap.php', '/config/security.php', '/storage/private/installed.lock', '/tests/run.php', '/tools/static/build.php', '/frontend/package.json'] as $p) {
    check("$p is closed", in_array($stranger->get($p)->status, [403, 404], true), (string) $stranger->status);
}
$stranger->get('/login');
check('search engines are told to stay out', stripos($stranger->headers, 'noindex') !== false || str_contains($stranger->body, 'noindex'));
check('a content security policy is sent', stripos($stranger->headers, 'content-security-policy') !== false);
check('the session cookie is HttpOnly', (bool) preg_match('~set-cookie: rahma_sid=.*httponly~i', (new Browser($base))->get('/login')->headers));

group('Her login');
$her->post('/login', '/login', ['password' => 'wrong']);
check('a wrong password stays out', !str_contains($her->body, 'id="config"'));
$her->request('POST', '/login', http_build_query(['password' => 'Her-test-456']));
check('a form without its key is refused', $her->status === 419 || $her->status === 403, (string) $her->status);
$her->post('/login', '/login', ['password' => 'Her-test-456']);
check('the right password opens the world', str_contains($her->body, 'id="config"'), $her->body);
check('her password does not open the control panel', $her->get('/admin', [], false)->status !== 200);

group('The world');
$w = $her->api('world');
check('5 worlds and 7 secret rooms', array_count_values(array_column($w['environments'] ?? [], 'kind')) == ['world' => 5, 'room' => 7]);
$secret = $q('SELECT body FROM romantic_messages ORDER BY CHAR_LENGTH(body) DESC LIMIT 1')[0]['body'];
$her->api('world');
check('hidden messages are not in the first answer', !str_contains(json_encode(json_decode($her->body), JSON_UNESCAPED_UNICODE), mb_substr($secret, 0, 40)));
check('no room is open at the start', array_values(array_diff($w['state']['open'], ['shore', 'ocean', 'island', 'galaxy'])) === [], $w['state']['open']);
$her->api('letter');
check('the letter is closed at the start', $her->status === 403);
$room = array_values(array_filter($w['locations'], static fn ($l) => $l['env'] === 'secret'))[0];
$her->api('open', ['location' => $room['id']]);
check('a closed room does not give its message', $her->status === 403, $her->body);
$her->request('POST', '/api/open', 'location=' . $w['locations'][0]['id']);
check('a request without the key is refused', $her->status >= 400, (string) $her->status);
$worlds = array_values(array_filter($w['locations'], static fn ($l) => in_array($l['env'], ['shore', 'ocean', 'island', 'galaxy'], true)));
$n = 0;
$r = [];
foreach ($worlds as $l) {
    $r = $her->api('open', ['location' => $l['id']]);
    $n++;
    if ($r['state']['found'] !== $n) {
        break;
    }
    if ($n === 9) {
        $her->api('letter');
        check('9 finds do not open the palace', $her->status === 403);
    }
    if ($n === 10) {
        break;
    }
}
check('10 finds open the palace', in_array('palace', $r['state']['open'] ?? [], true), $r);
$l = $her->api('letter');
check('the letter is there, with its text', ($l['letter']['title'] ?? '') !== '' && str_contains($l['letter']['html'] ?? '', '<p'), $l);
check('kept letters: 10', count($her->api('kept')['messages']) === 10);
$again = $her->api('open', ['location' => $w['locations'][0]['id']]);
check('an object can be opened again', isset($again['message']['body']));
$her->api('open', ['location' => 999999]);
check('an unknown object gives 404', $her->status === 404);
$her->api('visit', ['environment' => 'ocean']);
check('a visit is counted', (int) $q("SELECT visits FROM visitor_progress p JOIN environments e ON e.id=p.environment_id WHERE e.slug='ocean'")[0]['visits'] === 1);

group('Control panel');
$owner->post('/admin/login', '/admin/login', ['username' => 'owner', 'password' => 'Owner-test-123']);
check('the administrator can enter', str_contains($owner->body, 'admin/messages'), $owner->body);
foreach (['', '/logs', '/messages', '/messages/new', '/environments', '/environments/1', '/letter', '/audio', '/media', '/theme', '/passwords'] as $p) {
    $owner->get("/admin$p");
    check("page /admin$p", $owner->status === 200 && !preg_match('/Warning|Notice|Fatal|Deprecated/', $owner->body), $owner->status . strip_tags($owner->body));
}
$place = (int) $w['locations'][0]['id'];
$owner->post('/admin/messages/new', '/admin/messages/new', ['title' => 'عنوان <b>جديد</b>', 'body' => "سطر أول\nسطر ثاني <script>alert(1)</script>", 'presentation' => 'whisper', 'location_id' => $place, 'category_id' => 1, 'unlock_after' => 0, 'is_active' => 1]);
$m = $q('SELECT * FROM romantic_messages ORDER BY id DESC LIMIT 1')[0];
check('create a message', str_contains($m['body'], 'سطر ثاني') && (int) $m['location_id'] === $place, $m);
check('its text is escaped in the panel', !str_contains($owner->get('/admin/messages?q=' . urlencode('سطر ثاني'))->body, '<script>alert(1)'));
$owner->post("/admin/messages/{$m['id']}", "/admin/messages/{$m['id']}", ['title' => '', 'body' => 'نص معدل', 'presentation' => 'letter', 'location_id' => $place, 'category_id' => 1, 'unlock_after' => 3, 'is_active' => 1]);
check('edit a message', $q("SELECT body FROM romantic_messages WHERE id={$m['id']}")[0]['body'] === 'نص معدل');
$got = '';
for ($i = 0; $i < 6 && $got !== 'نص معدل'; $i++) {
    $got = $her->api('open', ['location' => $place])['message']['body'] ?? '';
}
check('she finds the new message in the world', $got === 'نص معدل', $got);
$owner->post('/admin/messages', "/admin/messages/{$m['id']}/delete");
check('delete a message', $q("SELECT COUNT(*) c FROM romantic_messages WHERE id={$m['id']}")[0]['c'] == 0);
$before = (int) $q('SELECT COUNT(*) c FROM romantic_messages')[0]['c'];
$owner->post('/admin/messages', '/admin/messages/many', ['lines' => "رسالة أ\n\nرسالة ب", 'location_id' => $place, 'category_id' => 1]);
check('add many messages at once', (int) $q('SELECT COUNT(*) c FROM romantic_messages')[0]['c'] === $before + 2);

$palace = (int) $q("SELECT id FROM environments WHERE slug='palace'")[0]['id'];
$owner->get("/admin/environments/$palace");
$e = $q("SELECT * FROM environments WHERE id=$palace")[0];
$owner->post("/admin/environments/$palace", "/admin/environments/$palace", ['title' => 'قصرك', 'welcome' => $e['welcome'], 'description' => $e['description'], 'whispers' => $e['whispers'], 'is_enabled' => 1, 'rule' => 'count', 'needed' => 40]);
check('the owner can change the number of secrets', (int) $q("SELECT needed FROM unlock_rules WHERE environment_id=$palace")[0]['needed'] === 40, $owner->body);
$her->api('letter');
check('the new rule works at once', $her->status === 403);
$owner->post("/admin/environments/$palace", "/admin/environments/$palace", ['title' => 'قصرك', 'welcome' => $e['welcome'], 'description' => $e['description'], 'whispers' => $e['whispers'], 'is_enabled' => 1, 'rule' => 'count', 'needed' => 5]);

group('Files');
$png = tempnam(sys_get_temp_dir(), 'img');
$im = imagecreatetruecolor(300, 200);
imagefill($im, 0, 0, imagecolorallocate($im, 200, 80, 120));
imagepng($im, $png);
$owner->post('/admin/media', '/admin/media/upload', ['kind' => 'image', 'title' => 'صورة', 'files[0]' => new CURLFile($png, 'image/png', 'a.png')], true);
$media = $q('SELECT * FROM media ORDER BY id DESC LIMIT 1')[0] ?? null;
check('upload a picture', $media !== null, strip_tags($owner->body));
if ($media) {
    $key = $media['public_id'];
    check('a file that is not used stays hidden from her', $her->get("/media/$key")->status === 404);
    $l = $q('SELECT * FROM letters WHERE id=1')[0];
    $owner->post('/admin/letter', '/admin/letter', ['title' => $l['title'], 'body' => $l['body'], 'signature' => $l['signature'], 'hidden_message' => $l['hidden_message'], 'photo_media_id' => $media['id'], 'voice_media_id' => '']);
    check('the picture is in the letter', str_contains($her->api('letter')['letter']['photo'] ?? '', $key), $owner->body);
    check('now she can see it', $her->get("/media/$key")->status === 200 && stripos($her->headers, 'image/') !== false);
    check('a stranger cannot', $stranger->get("/media/$key", [], false)->status !== 200);
    check('the file has no direct address', in_array($stranger->get("/storage/images/{$media['storage_name']}")->status, [403, 404], true));
}
$bad = tempnam(sys_get_temp_dir(), 'bad');
file_put_contents($bad, '<?php echo "x";');
$owner->post('/admin/media', '/admin/media/upload', ['kind' => 'image', 'title' => 'x', 'files[0]' => new CURLFile($bad, 'image/png', 'x.png')], true);
check('a program with the name of a picture is refused', (int) $q('SELECT COUNT(*) c FROM media')[0]['c'] === 1);
$wav = tempnam(sys_get_temp_dir(), 'wav');
file_put_contents($wav, 'RIFF' . pack('V', 36 + 16000) . 'WAVEfmt ' . pack('VvvVVvv', 16, 1, 1, 8000, 16000, 2, 16) . 'data' . pack('V', 16000) . str_repeat("\0", 16000));
$owner->post('/admin/media', '/admin/media/upload', ['kind' => 'audio', 'title' => 'صوت', 'files[0]' => new CURLFile($wav, 'audio/wav', 'a.wav')], true);
echo '        audio files: ' . $q("SELECT COUNT(*) c FROM media WHERE kind='audio'")[0]['c'] . " (WAV)\n";

group('Passwords and progress');
$owner->post('/admin', '/admin/progress/reset');
check('the owner can reset her progress', (int) $q('SELECT COUNT(*) c FROM discoveries')[0]['c'] === 0);
for ($i = 0; $i < 6; $i++) {
    $stranger->post('/login', '/login', ['password' => "guess$i"]);
}
check('many wrong passwords close the door for a time', $stranger->status === 429, (string) $stranger->status);
$stranger->post('/login', '/login', ['password' => 'Her-test-456']);
check('and the right password waits too', !str_contains($stranger->body, 'id="config"'));

echo "\n$pass passed, " . count($failed) . " failed\n";
foreach ($failed as $f) {
    echo "  - $f\n";
}
exit($failed ? 1 : 0);
