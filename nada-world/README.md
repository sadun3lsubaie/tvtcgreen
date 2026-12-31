# ليلة على البحر
موقع ثابت من ملفات فقط، هدية لرأس السنة 2027. العداد على الساعة 12 بتوقيت القاهرة.

- الكلام في `content/content.json` وما ينرفع. المحفوظ هنا مقفل: `KEY=... node tools/build.js unlock` ثم `lock` بعد التعديل.
- البناء: `PASS=... OUT=<مجلد جديد> node tools/build.js`
- الاختبار: `DIR=<المجلد> PASS=... PART=gate node tests/site.js` والأجزاء: gate, rooms, hundred, calendar, games, end, still, after.
