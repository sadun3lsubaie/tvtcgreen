# 11. البحث التقني

[الفهرس](17_MASTER_INDEX.md) | [المصادر](14_OFFICIAL_SOURCES.md) | تاريخ الوصول: 2026-12-30

> اعتمدنا على وثائق وصفحات عامة فقط. لم نفك التطبيق، ولم نراقب شبكته، ولم نتصل بخوادمه.

## 1. بيانات التطبيق

| الحقل | iOS | Android | الثقة | المصدر |
|---|---|---|---|---|
| المعرّف | com.sawa.ludo (App ID 6443823893) | com.badambiz.pk.saudi.jackaroo | VERIFIED | [S02](14_OFFICIAL_SOURCES.md#s02)، [S04](14_OFFICIAL_SOURCES.md#s04) |
| الإصدار | 1.4.99 | 3.9.14.0 | VERIFIED | [S02](14_OFFICIAL_SOURCES.md#s02)، [S04](14_OFFICIAL_SOURCES.md#s04) |
| آخر تحديث | 18 ديسمبر 2026 | 17 ديسمبر 2026 | VERIFIED | [S02](14_OFFICIAL_SOURCES.md#s02)، [S04](14_OFFICIAL_SOURCES.md#s04) |
| أول إصدار | 16 ديسمبر 2022 | 30 أكتوبر 2025 | VERIFIED | [S02](14_OFFICIAL_SOURCES.md#s02)، [S04](14_OFFICIAL_SOURCES.md#s04) |
| أقل نظام | iOS 13.0 | Android 7.0 (من بيانات الصفحة) | VERIFIED | [S02](14_OFFICIAL_SOURCES.md#s02)، [S04](14_OFFICIAL_SOURCES.md#s04) |
| الحجم | 893 م.ب. | غير معلن في الصفحة | VERIFIED | [S01](14_OFFICIAL_SOURCES.md#s01) |
| الأجهزة | iPhone فقط. ويذكر Apple Vision | هاتف، جهاز لوحي، Windows عبر Google Play | VERIFIED | [S01](14_OFFICIAL_SOURCES.md#s01)، [S04](14_OFFICIAL_SOURCES.md#s04) |
| اللغات | العربية، الإنجليزية، الصينية المبسطة | - | VERIFIED | [S01](14_OFFICIAL_SOURCES.md#s01) |

## 2. حزم SDK المعلنة رسمياً

المصدر: [قائمة SDK لسوا بلاي](https://isawa.badambiz.com/html/docs/play/sdk_desc.html) ([S10](14_OFFICIAL_SOURCES.md#s10)). الثقة **VERIFIED** بأن الشركة أعلنتها. القائمة تقول إنها قد تتغير، وليس عليها تاريخ.

| الحزمة | الشركة | الوظيفة المعلنة | النظام | البيانات المعلنة |
|---|---|---|---|---|
| Bugly | Shenzhen Tencent Computer Systems | تقارير الأعطال | Android وiOS | لا شيء |
| Sensors Analytics | Data Technology (Beijing) | تحليل السلوك والتسويق الموجه | Android وiOS | IMEI وMAC وAndroid ID وIDFA وOpenUDID وGUID وOAID وIMSI والموقع الجغرافي، وحالة Wi-Fi، والتخزين |
| AppsFlyer | AppsFlyer Ltd. | تحليلات وروابط عميقة | Android وiOS | معرّف إعلانات Google وOAID |
| Huawei Ads | Huawei | تحليل السلوك والتسويق الموجه | Android | معرّف إعلانات Huawei |
| Huanxin (Easemob) IM | Beijing Easemob | صوت وفيديو فوري، وإشعارات الرسائل الجديدة | Android وiOS | نوع الجهاز وطرازه والنظام وAndroid_ID |
| Agora | Agora Lab | صوت وفيديو فوري | Android وiOS | نوع الجهاز، الطراز، المعالج، التخزين، الطاقة، النظام |
| ZEGO | Shenzhen Zego | صوت وفيديو فوري | Android وiOS | كما في Agora |
| RCE | Shenzhen Tencent Computer Systems | تقييم مخاطر الجهاز | Android وiOS | IDFV (iOS)، OAID (Android) |
| Facebook | Meta | دخول ومشاركة | Android وiOS | معرّف إعلانات، اسم، صورة، جنس، بريد |
| Snapchat | Snap | مشاركة | Android وiOS | اسم، صورة |
| Telegram | Telegram Messenger | مشاركة | Android وiOS | لا شيء |
| X | X Corp. | مشاركة | Android وiOS | لا شيء |
| WhatsApp | WhatsApp LLC | مشاركة | Android وiOS | لا شيء |
| Google Login | Google | دخول | Android وiOS | اسم، صورة، بريد، معرّف Google |
| Google Pay | Google | مدفوعات Google | Android | لا شيء |
| Firebase Analytics | Google | تحليلات | Android وiOS | كما في Sensors عدا التخزين |
| Advertising Identifier | Google | وضع الإعلانات، حد التكرار، كشف الاحتيال | Android | معرّف الإعلانات |
| Location Service | Google | الموقع الجغرافي | Android | لا شيء |
| Play Services Measurement | Google | قياس وتحليل | Android | معرّف الإعلانات |
| Firebase Cloud Message | Google | إشعارات | Android | رمز FCM، WAKE LOCK |
| Google integrity | Google | سلامة التطبيق | Android | معلومات التطبيق والجهاز |
| ML Kit Detect faces | Google | كشف الوجوه وملامحها | Android | الوجه |
| YouTube | Google | مشاهدة الفيديو | Android وiOS | لا شيء |

**ملاحظة على الأصل:** حزمة الموقع مكتوب أنها تجمع "None" مع أن وظيفتها الحصول على الموقع. وصف Easemob يذكر الصوت والفيديو، واسم الحزمة IM (مراسلة).

## 3. البنية

| الجزء | ما هو معلن | الثقة |
|---|---|---|
| الصوت الفوري | Agora وZEGO وEasemob مذكورة. أيها يعمل الآن في الغرف: **غير معلنة ولا يمكن تأكيدها.** | VERIFIED للقائمة |
| المراسلة | Easemob IM مذكورة | VERIFIED للقائمة |
| التخزين | خادم سحابي في دبي وفرانكفورت | VERIFIED، [S06](14_OFFICIAL_SOURCES.md#s06) وS07 |
| مزود السحابة | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |
| عنوان الخادم | sawa-api-vc.badambiz.com (سياسة Sawa، وليست سياسة سوا بلاي) | PARTIALLY VERIFIED، [S07](14_OFFICIAL_SOURCES.md#s07) |
| الاحتفاظ والنسخ الاحتياطي | توجد نسخ احتياطية. التفاصيل غير معلنة | VERIFIED للنص، [S06](14_OFFICIAL_SOURCES.md#s06) |
| التشفير أثناء النقل | نعم حسب إفصاح المطور في Google Play | VERIFIED للإفصاح، [S05](14_OFFICIAL_SOURCES.md#s05) |
| التشفير من طرف إلى طرف | لا يوجد ادعاء رسمي. السياسة تذكر فحص الرسائل وتحليلها | VERIFIED للنص، [S06](14_OFFICIAL_SOURCES.md#s06) |
| محرك الألعاب | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |
| لغة البرمجة وإطار التطبيق | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |
| قاعدة البيانات | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |
| بروتوكول مزامنة الألعاب | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |
| خوارزمية التوفيق بين اللاعبين | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |
| الذكاء الاصطناعي في الإشراف | **غير معلنة ولا يمكن تأكيدها.** | NOT PUBLIC |

## 4. الأذونات

سياسة سوا بلاي تذكر لـ Android: INTERNET وACCESS_COARSE_LOCATION وREAD/WRITE_EXTERNAL_STORAGE وACCESS_NETWORK_STATE، مع الكاميرا والميكروفون وقائمة التطبيقات ورقم الهاتف. الجدول الأطول في سياسة Sawa، انظر [ملف 06، القسم ب.3](06_PRIVACY_POLICY_AR.md#ب3-جدول-أذونات-الجهاز). لا نستنتج أي تقنية من الأذونات.

## 5. الاستقرار: عطل ديسمبر 2026

| الدليل | التفاصيل | الثقة |
|---|---|---|
| مراجعات App Store السعودية | آخر 50 مراجعة بين 24 و29 ديسمبر 2026: 37 بنجمة واحدة، 4 بنجمتين، 5 بثلاث، 4 بخمس. أغلبها عن تعذر الدخول أو الشبكة أو التعليق | VERIFIED، [S03](14_OFFICIAL_SOURCES.md#s03) |
| بداية العطل | مراجعة تقول إنه بدأ 23 ديسمبر. مراجعة Google Play بتاريخ 23 ديسمبر تذكره أيضاً | PARTIALLY VERIFIED، [S03](14_OFFICIAL_SOURCES.md#s03) [S04](14_OFFICIAL_SOURCES.md#s04) |
| رد المطور | "يعمل الفريق التقني في سوا بلاي حاليًا على الصيانة والترقيات" | VERIFIED، [S01](14_OFFICIAL_SOURCES.md#s01) |
| السبب الحقيقي | مستخدم ادعى وجود اختراق. لا دليل عليه، ولا نتبناه | UNVERIFIED |
| بيان رسمي مفصل | لم نجد | - |
