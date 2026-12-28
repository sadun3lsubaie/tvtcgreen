# النسخ الاحتياطي
- القاعدة: `mysqldump --single-transaction rahma_universe > rahma.sql`
- الملفات: مجلد `storage` وملف `.env`.
- الاسترجاع: `mysql rahma_universe < rahma.sql`، ثم أعد `storage` و`.env` إلى مكانهما.
- الكلام الأول: `KEY="المفتاح" php tools/content.php lock` أو `unlock`. بلا المفتاح لا يفتح الملف.

احفظ النسخة خارج المستودع العام، لأن فيها كلامك الخاص.
