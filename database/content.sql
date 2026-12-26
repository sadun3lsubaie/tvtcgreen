-- The written texts of the gift. They hold feelings and wishes, not invented events or facts.
-- The installer runs this file after seed.sql. It fills only empty texts and drafts,
-- so a second import does not change a text that the administrator wrote.
-- The verses are original and were written for this gift. They are not song lyrics.

INSERT INTO site_settings (setting_key, setting_value) VALUES ('birthday_message', '**كل عام وأنتِ بخير يا فطوم.**\n\nاليوم مو يوم عادي. اليوم الدنيا كسبت أجمل من فيها.\n\n> حتى القمر جاك ضاحك\n> قال: ابتدا يوم عيدك\n> كل الهدايا قليلة\n> والورد يخجل من ايدك\n> يا رب في كل عامٍ\n> من كل خيرٍ يزيدك\n\nأتمنى لك سنة تشبه قلبك: دافية، وصافية، ومليانة خير. سنة تضحكين فيها أكثر مما تتعبين، وتتحقق فيها الأمنية اللي همستي بها قبل شوي.\n\nكبرتي سنة، وكبرت معها غلاوتك.')
ON DUPLICATE KEY UPDATE setting_value = IF(setting_value = '', VALUES(setting_value), setting_value);

INSERT INTO site_settings (setting_key, setting_value) VALUES ('newyear_wishes', 'أمنيتي تكون صحتك بخير، وقلبك مرتاح.\nأمنيتي تضحكين كل يوم، حتى في الأيام الصعبة.\nأمنيتي يتحقق لك حلم كنتِ تحسبينه بعيد.\nأمنيتي ما تحسين بالوحدة ولا لحظة.\nأمنيتي تشوفين نفسك بعيوني، ولو مرة.\nأمنيتي نبدأ السنة مع بعض، ونختمها مع بعض.')
ON DUPLICATE KEY UPDATE setting_value = IF(setting_value = '', VALUES(setting_value), setting_value);

INSERT INTO site_settings (setting_key, setting_value) VALUES ('newyear_final', '> وش لي بعامٍ جديد\n> لو ما بدا من لقاك\n> كل الأماني اختصرها\n> قلبي بكلمة: معاك\n\nالسنين تتغير أرقامها، وأنتِ الثابت الجميل فيها.\n\n**أهلًا 2027، وأهلًا بكل يوم فيها معك.**')
ON DUPLICATE KEY UPDATE setting_value = IF(setting_value = '', VALUES(setting_value), setting_value);

INSERT INTO site_settings (setting_key, setting_value) VALUES ('game_reward', 'المكافأة: طلب واحد منك، أي طلب، وجوابه من الحين: تم.\nاحتفظي بصورة لهذي الشاشة، صالحة طول 2027.')
ON DUPLICATE KEY UPDATE setting_value = IF(setting_value = '', VALUES(setting_value), setting_value);

INSERT INTO site_settings (setting_key, setting_value) VALUES ('reasons_final', 'خلصت البطاقات، وما خلصت الأسباب. السبب رقم 101 أقوله لك بنفسي.')
ON DUPLICATE KEY UPDATE setting_value = IF(setting_value = '', VALUES(setting_value), setting_value);

UPDATE letters SET title = 'إلى فطوم، أجمل ما في أيامي', signature = 'من قلب يحبك', body = 'فطوم،\n\nاحترت وش يليق بك في يوم ميلادك. الورد يذبل، والهدايا لها عمر، وكل شي كان يطلع أصغر منك. عشان كذا انبنى لك هذا العالم: سماء لك وحدك، ونجوم ترسم حرفك، وباب ما ينفتح إلا لك.\n\nأبغاك تعرفين شي واحد قبل كل شي: **وجودك غيّر طعم الأيام.** الصباح أحلى إذا بدأ بك، والليل أهدى إذا انتهى بصوتك، والأشياء العادية ما عادت عادية لأنك فيها.\n\nأحب فيك اللي يشوفه الناس كلهم، وأحب أكثر اللي ما ينتبه له أحد: طيبتك اللي ما تعلنينها، وقوتك اللي ما تتكلمين عنها، وقلبك اللي يعطي قبل ما ينطلب منه.\n\nولأن الكلام العادي ما يوفيك، هذي لك:\n\n> وجهك صباحي، ولا بي\n> شوقٍ لصبحٍ بدونك\n> كل الليالي جميلة\n> لا صار فيها عيونك\n> قلبي لك العمر كله\n> عاهد ضلوعه يصونك\n\nما أوعدك إن الطريق كله سهل، بس أوعدك إنك ما تمشينه وحدك. أوعدك أسمعك إذا تكلمتي، وأفهمك إذا سكتي، وأفرح لفرحك كأنه لي، وأكون لك سند وقت الشدة، وراحة وقت التعب.\n\nوإذا مر عليك يوم ثقيل، وشكيتي فيه بنفسك، ارجعي لهنا. افتحي أي نجمة، واقري أي سبب، وتذكري إن فيه قلب يشوفك أجمل بكثير مما تشوفين نفسك.\n\nكل عام وأنتِ بخير يا فطوم. كل عام وأنتِ أجمل بداياتي، وأحلى من أكمل معه العمر.\n\n*أحبك، اليوم وكل يوم.*'
WHERE id = 1 AND body = '';

UPDATE surprise_settings SET message = 'وصلتي لآخر نجمة، وفتحتي كل باب في هذا العالم.\n\nتدرين وش السر؟ العالم هذا ما كان عن النجوم، ولا عن الكيكة، ولا عن السنة الجديدة. كان عنك من أول ثانية.\n\nالحرف اللي رسمته النجوم حرفك، والضوء اللي تبعتيه ضوك، وكل كلمة قريتيها كانت تدور على طريقة ثانية تقول فيها نفس الشي:\n\n**أحبك يا فطوم.**\n\n> لو يسألوني عن الحب\n> قلت: اسم فطوم يكفي\n> وان قيل: وش هو أمانك؟\n> قلت: ايدها وسط كفي\n\nوهذي مو نهاية العالم الصغير. هذي بداية العالم الكبير، ونعيشه سوا.'
WHERE id = 1 AND message = '';

-- The game. The first answer is the correct one. The game shows the answers in a random order.
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'ف' WHERE q.id = 1 AND q.is_placeholder = 1 AND a.sort_order = 1;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'س' WHERE q.id = 1 AND q.is_placeholder = 1 AND a.sort_order = 2;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'م' WHERE q.id = 1 AND q.is_placeholder = 1 AND a.sort_order = 3;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'ن' WHERE q.id = 1 AND q.is_placeholder = 1 AND a.sort_order = 4;
UPDATE game_questions SET question = 'النجوم في خريطتك ترسم حرف. وش هو؟', is_placeholder = 0, is_active = 1 WHERE id = 1 AND is_placeholder = 1;

UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'عشان فطوم، وفطوم بس' WHERE q.id = 2 AND q.is_placeholder = 1 AND a.sort_order = 1;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'عشان القمر' WHERE q.id = 2 AND q.is_placeholder = 1 AND a.sort_order = 2;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'عشان الزوار' WHERE q.id = 2 AND q.is_placeholder = 1 AND a.sort_order = 3;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'عشان النجوم' WHERE q.id = 2 AND q.is_placeholder = 1 AND a.sort_order = 4;
UPDATE game_questions SET question = 'هذا العالم انبنى عشان مين؟', is_placeholder = 0, is_active = 1 WHERE id = 2 AND is_placeholder = 1;

UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = '100، والباقي في القلب' WHERE q.id = 3 AND q.is_placeholder = 1 AND a.sort_order = 1;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = '10' WHERE q.id = 3 AND q.is_placeholder = 1 AND a.sort_order = 2;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = '50' WHERE q.id = 3 AND q.is_placeholder = 1 AND a.sort_order = 3;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = '99' WHERE q.id = 3 AND q.is_placeholder = 1 AND a.sort_order = 4;
UPDATE game_questions SET question = 'كم سبب مكتوب لك هنا؟', is_placeholder = 0, is_active = 1 WHERE id = 3 AND is_placeholder = 1;

UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'أتمنى أمنية' WHERE q.id = 4 AND q.is_placeholder = 1 AND a.sort_order = 1;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'آكل الكيكة' WHERE q.id = 4 AND q.is_placeholder = 1 AND a.sort_order = 2;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'أعد الشموع' WHERE q.id = 4 AND q.is_placeholder = 1 AND a.sort_order = 3;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'أهرب من التصوير' WHERE q.id = 4 AND q.is_placeholder = 1 AND a.sort_order = 4;
UPDATE game_questions SET question = 'وش أهم خطوة قبل ما تنطفي شموع الميلاد؟', is_placeholder = 0, is_active = 1 WHERE id = 4 AND is_placeholder = 1;

UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'إن فيه قلب معي دايم' WHERE q.id = 5 AND q.is_placeholder = 1 AND a.sort_order = 1;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'إني لازم أشيله لحالي' WHERE q.id = 5 AND q.is_placeholder = 1 AND a.sort_order = 2;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'إن السكوت أسهل' WHERE q.id = 5 AND q.is_placeholder = 1 AND a.sort_order = 3;
UPDATE game_answers a JOIN game_questions q ON q.id = a.question_id SET a.answer = 'إن محد يفهمني' WHERE q.id = 5 AND q.is_placeholder = 1 AND a.sort_order = 4;
UPDATE game_questions SET question = 'إذا مر عليك يوم ثقيل، وش تتذكرين؟', is_placeholder = 0, is_active = 1 WHERE id = 5 AND is_placeholder = 1;

-- The 100 reasons.
UPDATE love_reasons SET body = 'لأن اسمك أول شي يخطر على بالي، وآخر شي يغادره.' WHERE sort_order = 1 AND body = '';
UPDATE love_reasons SET body = 'لأن ضحكتك تصلح يوم كامل.' WHERE sort_order = 2 AND body = '';
UPDATE love_reasons SET body = 'لأنك تسمعين بقلبك قبل أذنك.' WHERE sort_order = 3 AND body = '';
UPDATE love_reasons SET body = 'لأن وجودك يخلي المكان أهدى.' WHERE sort_order = 4 AND body = '';
UPDATE love_reasons SET body = 'لأن طيبتك ما تنتظر مقابل.' WHERE sort_order = 5 AND body = '';
UPDATE love_reasons SET body = 'لأنك إذا فرحتي، فرحت الدنيا معك.' WHERE sort_order = 6 AND body = '';
UPDATE love_reasons SET body = 'لأن عيونك تقول اللي ما ينقال.' WHERE sort_order = 7 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعرفين كيف تطمنين القلب بكلمة.' WHERE sort_order = 8 AND body = '';
UPDATE love_reasons SET body = 'لأنك صادقة، والصدق فيك مو تصرف، هو طبع.' WHERE sort_order = 9 AND body = '';
UPDATE love_reasons SET body = 'لأن صوتك أقرب طريق للراحة.' WHERE sort_order = 10 AND body = '';
UPDATE love_reasons SET body = 'لأنك جميلة بدون ما تحاولين.' WHERE sort_order = 11 AND body = '';
UPDATE love_reasons SET body = 'لأن التفاصيل الصغيرة عندك لها قيمة.' WHERE sort_order = 12 AND body = '';
UPDATE love_reasons SET body = 'لأنك قوية، حتى في الأيام اللي ما تحسين فيها بقوتك.' WHERE sort_order = 13 AND body = '';
UPDATE love_reasons SET body = 'لأن حنانك يوصل حتى وأنتِ ساكتة.' WHERE sort_order = 14 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعطين من قلبك، مو من فايض وقتك.' WHERE sort_order = 15 AND body = '';
UPDATE love_reasons SET body = 'لأن الكلام معك ما ينمل منه.' WHERE sort_order = 16 AND body = '';
UPDATE love_reasons SET body = 'لأن السكوت معك بعد حلو.' WHERE sort_order = 17 AND body = '';
UPDATE love_reasons SET body = 'لأنك تشوفين الخير في الناس قبل عيوبهم.' WHERE sort_order = 18 AND body = '';
UPDATE love_reasons SET body = 'لأن كل شي عادي يصير أحلى إذا كنتِ فيه.' WHERE sort_order = 19 AND body = '';
UPDATE love_reasons SET body = 'لأنك ما تشبهين أحد، ولا أحد يشبهك.' WHERE sort_order = 20 AND body = '';
UPDATE love_reasons SET body = 'لأن قلبك كبير، ويوسع الدنيا كلها.' WHERE sort_order = 21 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعتذرين بلطف، وتسامحين بلطف أكثر.' WHERE sort_order = 22 AND body = '';
UPDATE love_reasons SET body = 'لأن حضورك له نور ما تشوفينه أنتِ، بس أنا أشوفه.' WHERE sort_order = 23 AND body = '';
UPDATE love_reasons SET body = 'لأنك تستاهلين الورد في الأيام العادية قبل المناسبات.' WHERE sort_order = 24 AND body = '';
UPDATE love_reasons SET body = 'لأنك فطوم، وهذا لحاله سبب يكفي.' WHERE sort_order = 25 AND body = '';
UPDATE love_reasons SET body = 'لأن خجلك أحلى من ألف كلمة.' WHERE sort_order = 26 AND body = '';
UPDATE love_reasons SET body = 'لأنك إذا وعدتي، وفيتي.' WHERE sort_order = 27 AND body = '';
UPDATE love_reasons SET body = 'لأن رأيك يهمني قبل أي رأي.' WHERE sort_order = 28 AND body = '';
UPDATE love_reasons SET body = 'لأنك تخلين الأمل يبان قريب.' WHERE sort_order = 29 AND body = '';
UPDATE love_reasons SET body = 'لأن الدعاء لك صار عادة يحبها قلبي.' WHERE sort_order = 30 AND body = '';
UPDATE love_reasons SET body = 'لأنك تهتمين بغيرك حتى وأنتِ تعبانة.' WHERE sort_order = 31 AND body = '';
UPDATE love_reasons SET body = 'لأن روحك خفيفة، وأثرها عميق.' WHERE sort_order = 32 AND body = '';
UPDATE love_reasons SET body = 'لأنك ما تتصنعين، وهذا أندر أنواع الجمال.' WHERE sort_order = 33 AND body = '';
UPDATE love_reasons SET body = 'لأن كلمة منك تكفي عن كلام الناس كلهم.' WHERE sort_order = 34 AND body = '';
UPDATE love_reasons SET body = 'لأنك تكبرين في عيني كل يوم أكثر.' WHERE sort_order = 35 AND body = '';
UPDATE love_reasons SET body = 'لأن حماسك للأشياء اللي تحبينها يخليني أحبها معك.' WHERE sort_order = 36 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعرفين متى تتكلمين، ومتى يكفي إنك موجودة.' WHERE sort_order = 37 AND body = '';
UPDATE love_reasons SET body = 'لأن كبرياءك جميل، ورقتك أجمل.' WHERE sort_order = 38 AND body = '';
UPDATE love_reasons SET body = 'لأنك تحلمين، والأحلام تليق فيك.' WHERE sort_order = 39 AND body = '';
UPDATE love_reasons SET body = 'لأن حتى زعلك له غلاوة.' WHERE sort_order = 40 AND body = '';
UPDATE love_reasons SET body = 'لأنك تخلين الواحد يبغى يكون أحسن.' WHERE sort_order = 41 AND body = '';
UPDATE love_reasons SET body = 'لأن القمر حلو، بس ما يعرف يضحك مثلك.' WHERE sort_order = 42 AND body = '';
UPDATE love_reasons SET body = 'لأنك أمان، والأمان ما ينشرى.' WHERE sort_order = 43 AND body = '';
UPDATE love_reasons SET body = 'لأن ذوقك يبان في أبسط اختياراتك.' WHERE sort_order = 44 AND body = '';
UPDATE love_reasons SET body = 'لأنك ما تستسلمين، حتى لو احتجتي ترتاحين شوي.' WHERE sort_order = 45 AND body = '';
UPDATE love_reasons SET body = 'لأن وقتك غالي، ومع ذلك تعطينه للي تحبينهم.' WHERE sort_order = 46 AND body = '';
UPDATE love_reasons SET body = 'لأن لك طريقة في نطق الأشياء تخليها أجمل.' WHERE sort_order = 47 AND body = '';
UPDATE love_reasons SET body = 'لأنك تفرحين لنجاح غيرك من قلب.' WHERE sort_order = 48 AND body = '';
UPDATE love_reasons SET body = 'لأن الشوق لك له طعم مختلف.' WHERE sort_order = 49 AND body = '';
UPDATE love_reasons SET body = 'لأنك نص الحكاية الحلو، والنص الثاني أحلى لأنك فيه.' WHERE sort_order = 50 AND body = '';
UPDATE love_reasons SET body = 'لأنك رقيقة، والرقة في هذا الزمن شجاعة.' WHERE sort_order = 51 AND body = '';
UPDATE love_reasons SET body = 'لأن ابتسامتك تسبق كلامك.' WHERE sort_order = 52 AND body = '';
UPDATE love_reasons SET body = 'لأنك تحفظين الود، وما تنسين المعروف.' WHERE sort_order = 53 AND body = '';
UPDATE love_reasons SET body = 'لأن الدنيا معك تصير أبسط.' WHERE sort_order = 54 AND body = '';
UPDATE love_reasons SET body = 'لأنك تستاهلين أحد يشوفك مثل ما أنتِ، ويحبك مثل ما أنتِ.' WHERE sort_order = 55 AND body = '';
UPDATE love_reasons SET body = 'لأن قربك دفا، حتى لو بيننا مسافة.' WHERE sort_order = 56 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعلميني الصبر بدون ما تشرحينه.' WHERE sort_order = 57 AND body = '';
UPDATE love_reasons SET body = 'لأن كل أغنية حلوة أحسها مكتوبة عنك.' WHERE sort_order = 58 AND body = '';
UPDATE love_reasons SET body = 'لأن دمعتك غالية، وفرحتك أغلى.' WHERE sort_order = 59 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعرفين قيمة الكلمة، وتختارينها بحب.' WHERE sort_order = 60 AND body = '';
UPDATE love_reasons SET body = 'لأن عفويتك أحلى ما فيك، وكل ما فيك حلو.' WHERE sort_order = 61 AND body = '';
UPDATE love_reasons SET body = 'لأنك ما تحتاجين مناسبة عشان تكونين مميزة.' WHERE sort_order = 62 AND body = '';
UPDATE love_reasons SET body = 'لأن اسمك لحاله يغير مزاجي.' WHERE sort_order = 63 AND body = '';
UPDATE love_reasons SET body = 'لأنك تزرعين الطيب وتمشين، بدون ما تقولين لأحد.' WHERE sort_order = 64 AND body = '';
UPDATE love_reasons SET body = 'لأن النجوم كثيرة، وأنا اخترت نجمتي.' WHERE sort_order = 65 AND body = '';
UPDATE love_reasons SET body = 'لأنك صديقة قبل كل شي.' WHERE sort_order = 66 AND body = '';
UPDATE love_reasons SET body = 'لأن نظرتك للحياة تخليها ألطف.' WHERE sort_order = 67 AND body = '';
UPDATE love_reasons SET body = 'لأنك إذا دخلتي القلب، ما يعرف يكون لأحد غيرك.' WHERE sort_order = 68 AND body = '';
UPDATE love_reasons SET body = 'لأن اهتمامك يبان في سؤال بسيط: كيفك اليوم؟' WHERE sort_order = 69 AND body = '';
UPDATE love_reasons SET body = 'لأنك تستاهلين تنامين مطمنة، وتصحين محبوبة.' WHERE sort_order = 70 AND body = '';
UPDATE love_reasons SET body = 'لأنك تجمعين الهدوء والشغف في قلب واحد.' WHERE sort_order = 71 AND body = '';
UPDATE love_reasons SET body = 'لأن الانتظار يهون إذا كان لك.' WHERE sort_order = 72 AND body = '';
UPDATE love_reasons SET body = 'لأنك ما تمرين على شي إلا وتتركين فيه جمال.' WHERE sort_order = 73 AND body = '';
UPDATE love_reasons SET body = 'لأن بساطتك فخامة.' WHERE sort_order = 74 AND body = '';
UPDATE love_reasons SET body = 'لأنك أجمل صدفة، وأجمل اختيار بعد الصدفة.' WHERE sort_order = 75 AND body = '';
UPDATE love_reasons SET body = 'لأنك تفهمين اللي بين السطور.' WHERE sort_order = 76 AND body = '';
UPDATE love_reasons SET body = 'لأن كل عمر يمر عليك يزيدك جمال.' WHERE sort_order = 77 AND body = '';
UPDATE love_reasons SET body = 'لأن قلبك أبيض، ويبان على وجهك.' WHERE sort_order = 78 AND body = '';
UPDATE love_reasons SET body = 'لأنك تخلين البيت بيت، والطريق رحلة.' WHERE sort_order = 79 AND body = '';
UPDATE love_reasons SET body = 'لأن أبسط رسالة منك تنقرأ أكثر من مرة.' WHERE sort_order = 80 AND body = '';
UPDATE love_reasons SET body = 'لأنك تستاهلين كل كلمة حلوة تأخر أحد في قولها.' WHERE sort_order = 81 AND body = '';
UPDATE love_reasons SET body = 'لأنك تحبين بصدق، وتخافين على اللي تحبينهم.' WHERE sort_order = 82 AND body = '';
UPDATE love_reasons SET body = 'لأن فيك طفلة تحب الحياة، وامرأة تعرف قيمتها.' WHERE sort_order = 83 AND body = '';
UPDATE love_reasons SET body = 'لأنك دعوة حلوة انكتبت لي.' WHERE sort_order = 84 AND body = '';
UPDATE love_reasons SET body = 'لأنك ما تعرفين كم أنتِ مؤثرة، وهذا يزيدك جمال.' WHERE sort_order = 85 AND body = '';
UPDATE love_reasons SET body = 'لأن معك الوقت يركض، وبدونك يمشي على مهله.' WHERE sort_order = 86 AND body = '';
UPDATE love_reasons SET body = 'لأنك تعرفين كيف ترجعين الضحكة بعد يوم ثقيل.' WHERE sort_order = 87 AND body = '';
UPDATE love_reasons SET body = 'لأن الأماكن تاخذ جمالها من اللي فيها، وأنتِ أجمل من فيها.' WHERE sort_order = 88 AND body = '';
UPDATE love_reasons SET body = 'لأنك وضوح في زمن كله احتمالات.' WHERE sort_order = 89 AND body = '';
UPDATE love_reasons SET body = 'لأنك تستاهلين عالم كامل، فانبنى لك هذا العالم.' WHERE sort_order = 90 AND body = '';
UPDATE love_reasons SET body = 'لأن مستقبلي أشوفه أحلى وأنتِ فيه.' WHERE sort_order = 91 AND body = '';
UPDATE love_reasons SET body = 'لأن فخري فيك ما له مناسبة.' WHERE sort_order = 92 AND body = '';
UPDATE love_reasons SET body = 'لأنك إذا تعبتي، تعب قلبي معك.' WHERE sort_order = 93 AND body = '';
UPDATE love_reasons SET body = 'لأن حبك ما ياخذ مني، حبك يزيدني.' WHERE sort_order = 94 AND body = '';
UPDATE love_reasons SET body = 'لأن كل بداية معك تستاهل.' WHERE sort_order = 95 AND body = '';
UPDATE love_reasons SET body = 'لأنك الجواب إذا أحد سألني: وش أجمل شي في أيامك؟' WHERE sort_order = 96 AND body = '';
UPDATE love_reasons SET body = 'لأنك تستاهلين تنحبين بهدوء، وبوضوح، وكل يوم.' WHERE sort_order = 97 AND body = '';
UPDATE love_reasons SET body = 'لأن مئة سبب ما تكفي، بس لازم نبدأ من مكان.' WHERE sort_order = 98 AND body = '';
UPDATE love_reasons SET body = 'لأني لو رجعت من البداية، اخترتك من جديد.' WHERE sort_order = 99 AND body = '';
UPDATE love_reasons SET body = 'لأنك أنتِ. وكل الأسباب اللي قبل هذا، كانت بس محاولة لشرح هذا السبب.' WHERE sort_order = 100 AND body = '';
