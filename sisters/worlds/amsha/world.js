// The winter camp. No name and no private words here: this file is in clear.
export default {
  store: 'w1_2027', ball: 'lamp', hundred: 'stars', shape: 'star', air: 'ember', dust: '#ff9a3c', stars: [0.4, 3], start: 1055, card: 'dallah', crown: '🔥', paper: '#07141c', gold: '#ffb65c', hand: '#c2410c', arena: 'walk/rock.jpg',
  colors: ['#ffc46b', '#7fb0ff', '#ff9d5c', '#ff7a45', '#e8c27a', '#ff5a3c', '#ffe2a6'], ink: ['rgba(7,16,22,.15)', 'rgba(7,16,22,.62)', 'rgba(7,16,22,.95)'],
  places: [
    { at: -1, name: 'sunset', film: 1, eye: '55% 60%' }, { at: 0, name: 'tent', film: 1, eye: '50% 50%', far: 0.8 }, { at: 1, name: 'stars', film: 1, eye: '70% 20%', far: 0.4 }, { at: 2, name: 'rock', film: 1, eye: '42% 62%', far: 0.7 }, { at: 3, name: 'fire', film: 1, eye: '45% 55%', far: 0.7 },
    { at: 4, name: 'dallah', film: 1, eye: '60% 42%', far: 0.6 }, { at: 5, name: 'ember', film: 1, eye: '50% 60%', far: 0.8 }, { at: 6, name: 'sky', film: 1, eye: '42% 32%' },
  ],
  back: { letter: 'tent', hundred: 'stars', calendar: 'rock', games: 'fire', night: 'dallah', wish: 'ember', surprise: 'dawn' },
  noise: 'fire', sound: [0.25, 0.45, 0.2, 0.3, 1, 0.7, 1, 0.3], music: { chords: [[-3, 4, 9, 12], [-5, 2, 7, 11], [-7, 0, 5, 9], [-8, -1, 4, 8]], tune: [[16, 14, 12, 9, 12], [14, 12, 11, 7, 11], [12, 9, 12, 14, 12], [11, 12, 11, 8, 4]], beat: 0.7, wave: 'triangle', low: 2600 },
  games: [
    { kind: 'puzzle', icon: '🐪', name: 'ركّبي القافلة', how: 'المسي قطعتين وتتبدل أماكنهم، لين تكمل القافلة.', picture: 'land/06.jpg' },
    { kind: 'gather', icon: '🪵', name: 'لمّي الحطب', how: 'حركي السلة، واجمعي 12 حطبة. وابعديها عن الموية، الحطب الرطب ما يولع.', good: '🪵', bad: '💧', me: '🧺', oops: 'تبلل الحطب! ناقص وحدة.' },
    { kind: 'order', icon: '🏮', name: 'أنوار المخيم', how: 'شوفي ترتيب الأنوار، وعيديه. يوصل إلى 5.', colors: ['#ff5a3c', '#ffd257', '#4fb0ff', '#6fd39a'] },
    { kind: 'stack', icon: '🧱', name: 'ابني المركى', how: 'المسي الشاشة لما الطبقة تصير في النص بالضبط. 7 طبقات.', colors: ['#d8553a', '#7d1f1a'], top: '🫖' },
    { kind: 'avoid', icon: '🌵', name: 'قافلة وسط الرمل', how: 'اسحبي الجمل، وبعديه عن الشوك 15 ثانية.', ground: ['#d79a5c', '#7a4722'], bad: '🌵', me: '🐪', oops: 'شوكة! زادت ثانيتين.' },
    { kind: 'clock', icon: '🕛', name: 'وقفيها على 12', how: 'المسي الزر لما العقرب يوصل 12 بالضبط. 3 مرات.' },
  ],
};
