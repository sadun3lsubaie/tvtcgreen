# RAHMA ♡

عالم ثلاثي الأبعاد خاص، بلوحة تحكم. خمسة عوالم، وسبع غرف سرية، ورسالة أخيرة خلف باب القصر.

## التشغيل على XAMPP
1. ضع مجلد `rahma` داخل `htdocs`.
2. شغّل Apache وMySQL.
3. افتح `http://localhost/rahma/install`.
4. اكتب بيانات قاعدة البيانات، وحساب المشرف، وكلمة سر رحمة.
5. لوحة التحكم: `/rahma/admin`.

الكلام الحقيقي في `database/content.enc`، وهو مقفل. قبل التثبيت: `KEY="المفتاح" php tools/content.php unlock`. بدون المفتاح يبدأ الموقع بكلام مؤقت من `content.example.json`.

## تغيير شكل العالم (يحتاج Node 22)
`cd frontend`، ثم `npm ci`، ثم `npm run build`. الناتج يذهب إلى `public/assets/world`. الخادم نفسه لا يحتاج Node.

ملفات أخرى: `ARCHITECTURE.md` و`TASKS.md` و`TOOLS_RESEARCH.md` ومجلد `docs`.
