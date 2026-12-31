# قصر السبعة أبواب
موقع ثابت من ملفات فقط، هدية لأول أيام 2027. عدّاد الصفحة الأولى يحسب عمر السنة من 12 الليل بتوقيت السعودية.

- الكلام في `content/content.json` وما ينرفع. المحفوظ هنا مقفل: `KEY=... node tools/build.js unlock` ثم `lock` بعد التعديل.
- البناء: `PASS=... OUT=<مجلد جديد> node tools/build.js`
- الاختبار: `DIR=<المجلد> PASS=... PART=gate node tests/site.js` والأجزاء: gate, rooms, hundred, calendar, games, end, still, after.
