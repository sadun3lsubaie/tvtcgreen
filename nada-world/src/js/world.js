// The night on the sea. No name and no private words here: this file is in clear.
export default {
  store: 'w4_2027', goal: Date.UTC(2026, 11, 31, 22), ball: 'pearl', air: 'gold', dust: '#dff6ff', stars: [2.6, 5.6], start: 1035, card: 'moon', crown: '🌼', paper: '#07181d', gold: '#ffd9a0', arena: 'walk/moon.jpg',
  colors: ['#ff9f7a', '#8fe3c4', '#8cc8f0', '#fff4dc', '#ff8f8f', '#ffb347', '#ffe2a6'], ink: ['rgba(4,18,24,.05)', 'rgba(4,18,24,.5)', 'rgba(4,14,20,.95)'],
  places: [
    { at: -1, name: 'sunset', film: 1, eye: '52% 10%' }, { at: 0, name: 'bottle', film: 1, eye: '50% 45%', far: 0.5 }, { at: 1, name: 'leaf', film: 1, eye: '66% 55%', far: 0.8 }, { at: 2, name: 'harbor', eye: '45% 50%', far: 0.5 }, { at: 3, name: 'jasmine', film: 1, eye: '55% 40%', far: 0.6 },
    { at: 4, name: 'tea', eye: '45% 30%', far: 0.4 }, { at: 5, name: 'lanterns', film: 1, eye: '60% 20%', far: 0.8 }, { at: 5.5, name: 'lighthouse', film: 1, eye: '50% 38%', far: 1.5 }, { at: 6, name: 'sky', film: 1, eye: '50% 45%' },
  ],
  back: { letter: 'bottle', hundred: 'leaf', calendar: 'harbor', games: 'jasmine', night: 'tea', wish: 'lanterns', surprise: 'dawn' },
  sound: [0.95, 0.85, 0.2, 0.7, 0.2, 0.6, 0.35, 0.5], music: { chords: [[-5, 2, 5, 9], [-7, 0, 5, 9], [-3, 0, 4, 9], [-8, -1, 4, 7]], tune: [[17, 16, 14, 12, 14], [12, 14, 16, 17, 12], [16, 14, 12, 9, 12], [11, 14, 16, 14, 11]], beat: 0.56, wave: 'triangle', low: 620 },
  games: [
    { kind: 'words', icon: '💌', name: 'رتبي الجملة', how: 'الموج لخبط الكلام. المسي الكلمات بترتيبها.' },
    { kind: 'pour', icon: '🫖', name: 'صبي الشاي', how: 'اضغطي مطوّل، وارفعي إصبعك عند الخط الذهبي. 3 كاسات.' },
    { kind: 'gather', icon: '💧', name: 'اسقي الفلة', how: 'حركي الفلة، واجمعي 12 قطرة. وابعديها عن الشمس.', good: '💧', bad: '☀️', me: '🌼', oops: 'الشمس نشفت قطرة! ناقص وحدة.' },
    { kind: 'memory', icon: '🐚', name: 'صور من مصر', how: 'كل مكان له توأم. اجمعيهم.', pictures: [1, 3, 6, 8, 9, 11] },
    { kind: 'order', icon: '🏮', name: 'أنوار الموج', how: 'شوفي ترتيب الأنوار، وعيديه. يوصل إلى 5.', colors: ['#ff9f7a', '#8fe3c4', '#8cc8f0', '#ffd257'] },
    { kind: 'avoid', icon: '⛵', name: 'شراع بين الصخور', how: 'اسحبي المركب، وبعديه عن الصخور 15 ثانية.', ground: ['#1b6c84', '#0b3546'], bad: '🪨', me: '⛵', oops: 'لمسنا صخرة. زادت ثانيتين.' },
  ],
};
