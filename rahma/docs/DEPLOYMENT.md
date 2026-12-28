# النشر (بعد الموافقة فقط)
## أ. بلا خادم (مجاني، مثل Netlify)
`PASS="كلمة السر" OUT=/مجلد/فارغ php tools/static/build.php`، ثم ارفع المجلد. كل الكلام في ملف واحد مقفل. اختر كلمة سر طويلة، لأن أي شخص يستطيع تنزيل الملف ومحاولة التخمين. لتغيير الكلام: عدل في لوحة التحكم المحلية، وابن من جديد.
## ب. استضافة PHP
PHP 8.2 مع pdo_mysql وgd وmbstring وfileinfo، وMySQL 8، وHTTPS، وApache مع `AllowOverride All`. ارفع المجلد بلا `frontend` و`tests`، وافتح `/install`. المثبت يطلب المفتاح الموجود في `storage/private/install-key.txt`.
