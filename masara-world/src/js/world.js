// The palace of seven doors. No name and no private words here: this file is in clear.
// at: the place on the walk. from, to: the part of the walk where the golden arch of this place opens.
const door = (at, name, film) => ({ at, name, film, from: at - 0.28, to: at - 0.03 }), glimpse = (i, name) => ({ at: i + 0.64, name, film: 1, from: i + 0.3, to: i + 0.58 });
export default {
  store: 'w5_2027', goal: Date.UTC(2026, 11, 31, 21), ball: 'pearl', dust: '#ffe6c4', stars: -0.7, card: 'moon', crown: '👑', paper: '#120b22', gold: '#f6cf94', arena: 'walk/deep.jpg',
  colors: ['#f7ece4', '#7fd6d0', '#f0b26b', '#ff7fae', '#ffb48a', '#b9a4f2', '#ffd28a'], ink: ['rgba(18,11,34,.05)', 'rgba(18,11,34,.45)', 'rgba(18,8,30,.94)'],
  places: [
    { at: -1, name: 'moon', film: 1 }, { ...door(0, 'shell'), from: -0.7 }, glimpse(0, 'rock'), door(1, 'coral', 1), glimpse(1, 'sea'), door(2, 'roshan'), glimpse(2, 'sunflower'), door(3, 'tulips', 1),
    glimpse(3, 'lamps'), door(4, 'table'), glimpse(4, 'stars'), door(5, 'balloons', 1), glimpse(5, 'clouds'), door(6, 'sunrise', 1),
  ],
  back: { letter: 'shell', hundred: 'coral', calendar: 'roshan', games: 'tulips', night: 'table', wish: 'balloons', surprise: 'dawn' },
  sound: [1, 0.8, 0.6, 0.35, 0.2, 0.7, 0.25, 1], music: { chords: [[2, 6, 9, 14], [3, 7, 10, 15], [0, 3, 7, 12], [2, 6, 9, 14]], tune: [[14, 15, 18, 19, 18], [19, 18, 15, 14, 15], [15, 14, 12, 10, 12], [10, 9, 7, 6, 14]], beat: 0.54, wave: 'triangle', low: 620 },
  games: [
    { kind: 'shells', icon: '🐚', name: 'وين اللؤلؤة؟', how: 'شوفي وين اللؤلؤة، وركزي مع الصدفات. 3 جولات.' },
    { kind: 'words', icon: '💌', name: 'رتبي الجملة', how: 'الكلام تلخبط. المسي الكلمات بترتيبها.' },
    { kind: 'puzzle', icon: '🌅', name: 'ركبي الشروق', how: 'المسي قطعتين، ويتبدلون.', picture: 'walk/puzzle.jpg' },
    { kind: 'memory', icon: '🎴', name: 'كل صورة وأختها', how: 'كل صورة لها توأم. اجمعيهم.', pictures: [1, 2, 3, 6, 8, 12] },
    { kind: 'gather', icon: '🧺', name: 'سلة الصدف', how: 'حركي السلة، واجمعي 12 صدفة. وابعدي عن السرطان.', good: '🐚', bad: '🦀', me: '🧺', oops: 'السرطان أخذ صدفة! ناقص وحدة.' },
    { kind: 'pour', icon: '🫖', name: 'صبي الشاي', how: 'اضغطي مطوّل، وارفعي إصبعك عند الخط الذهبي. 3 كاسات.' },
  ],
};
