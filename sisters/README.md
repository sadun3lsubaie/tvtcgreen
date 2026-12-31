# ثلاثة عوالم لرأس السنة 2027
محرك واحد يبني ثلاثة مواقع منفصلة: `amsha` (كشتة)، `ashwaq` (قطار)، `shaikha` (مجلس).

- `src/`: المحرك المشترك. `worlds/<name>/`: الصور والألوان والإعدادات لكل عالم.
- الكلام الخاص مقفل في `worlds/<name>/content/content.enc`. النسخة المفتوحة ما تنرفع.
- البناء: `PASS=... OUT=<مجلد جديد> node tools/build.js amsha`
- قفل الكلام أو فتحه: `KEY=... node tools/build.js lock` أو `unlock`
- الاختبار: `WORLD=amsha DIR=<المجلد> PASS=... PART=gate node tests/site.js` والأجزاء: gate, rooms, hundred, calendar, games, end, still, after.
