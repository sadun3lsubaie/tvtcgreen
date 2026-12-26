# دليل النشر

## المتطلبات

- PHP 8.2 أو أحدث، مع `pdo_mysql` و`mbstring` و`fileinfo` و`gd`.
- MySQL 8 أو MariaDB 10.4 أو أحدث.
- Apache مع `mod_rewrite` و`AllowOverride All`.
- شهادة HTTPS. لا تنشر صورًا خاصة بدونها.

## الخطوات

1. أنشئ قاعدة بيانات فارغة ومستخدمًا خاصًا بها من لوحة الاستضافة. لا تستخدم `root`.
2. ارفع ملفات المشروع. لا ترفع `.env` ولا محتوى `storage` من جهازك إذا كنت تريد تثبيتًا جديدًا.
3. تأكد أن PHP يستطيع الكتابة في `storage`، وفي مجلد المشروع أثناء التثبيت فقط.
4. افتح الموقع. الصفحة تطلب مفتاح التثبيت، لأنك لا تفتحها من الخادم نفسه.
5. افتح الملف `storage/private/install-key.txt` من مدير الملفات، وانسخ المفتاح إلى الصفحة.
6. أكمل التثبيت، ثم أزل صلاحية الكتابة عن مجلد المشروع. اترك `storage` قابلًا للكتابة.
7. افتح `https://موقعك/.env` و`https://موقعك/storage/private/installed.lock`. يجب ألا يظهر محتوى أي منهما.

## استضافة مجانية بملفين فقط

الأمر `python3 tools/build.py` يصنع `dist/setup.php` و`dist/fatoom.zip` (أقل من 10 MB). الاستضافة تحتاج PHP 8.2 أو أحدث وMySQL.

1. أنشئ قاعدة بيانات من لوحة الاستضافة، واحفظ الخادم والاسم والمستخدم وكلمة المرور.
2. ارفع الملفين إلى مجلد `htdocs` الفارغ، بدون فك الضغط.
3. افتح `https://موقعك/setup.php`. الصفحة تفك الملفات، وتعطيك مفتاح التثبيت، ثم تحذف الملفين.
4. ألصق المفتاح في صفحة التثبيت، واكتب بيانات القاعدة وكلمتي المرور.

جُرّبت الحزمة على Apache محلي بمجلد فارغ ومستخدم قاعدة محدود. لم تُجرّب على استضافة مجانية فعلية.

## مجلد الموقع

إذا سمحت الاستضافة، اجعل جذر الموقع هو المجلد `public/`. بهذا تبقى بقية الملفات خارج الويب تمامًا.

## Nginx

ملفات `.htaccess` لا تعمل مع Nginx. اجعل الجذر هو `public/`، واستخدم هذا الإعداد. لم يُختبر هذا الإعداد في المشروع.

```nginx
root /path/to/fatoom/public;
client_max_body_size 200m;
location /assets/ { try_files $uri =404; }
location / {
    include fastcgi_params;
    fastcgi_param SCRIPT_FILENAME $document_root/index.php;
    fastcgi_param SCRIPT_NAME /index.php;
    fastcgi_pass unix:/run/php/php8.3-fpm.sock;
}
```

## إعدادات `.env`

| المفتاح | متى تغيّره |
|---|---|
| `APP_URL` | إذا ظهرت الروابط بعنوان خاطئ |
| `FORCE_SECURE_COOKIES=true` | إذا كان الموقع على HTTPS ولم يكتشفه PHP |
| `TRUST_PROXY=true` | فقط خلف وسيط تتحكم فيه، مثل Cloudflare مع جدار ناري |
| `STORAGE_PATH` | لنقل الملفات إلى مجلد خارج الويب (الأفضل). انقل المجلدات `private` و`images` و`audio` معه |

## حدود الرفع

إذا كانت الاستضافة لا تستخدم `mod_php`، ضع في `php.ini` أو `.user.ini`:

```ini
upload_max_filesize = 32M
post_max_size = 200M
```

## النسخ الاحتياطي

انسخ شيئين معًا: قاعدة البيانات، ومجلد `storage`.

```bash
mysqldump --single-transaction -u USER -p fatoom_gift > backup.sql
```

## نقل المحتوى من XAMPP إلى الاستضافة

1. صدّر قاعدة البيانات من phpMyAdmin، ثم استوردها في قاعدة الاستضافة.
2. ارفع المشروع مع مجلد `storage` كاملًا.
3. أنشئ `.env` من `.env.example` ببيانات قاعدة الاستضافة.
4. ادخل إلى لوحة التحكم وتأكد أن الصور تظهر.
