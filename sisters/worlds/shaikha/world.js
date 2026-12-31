// The hall. No name and no private words here: this file is in clear.
export default {
  store: 'w3_2027', ball: 'pearl', hundred: 'pearls', shape: 'moon', air: 'gold', dust: '#ffd98c', stars: [9, 9], start: 1200, card: 'dates', crown: '👑', paper: '#170a1e', gold: '#f0cf8e', hand: '#6b2a6e', arena: 'walk/riyadh.jpg',
  colors: ['#ffc46b', '#f3dfe6', '#f0b35e', '#ffd76a', '#e39a6b', '#d9a0e0', '#ffe2a6'], ink: ['rgba(20,8,26,.1)', 'rgba(20,8,26,.6)', 'rgba(20,8,26,.95)'],
  places: [
    { at: -1, name: 'riyadh', film: 1, eye: '55% 40%' }, { at: 0, name: 'lantern', film: 1, eye: '58% 50%', far: 0.9 }, { at: 1, name: 'pearls', film: 1, eye: '50% 60%', far: 0.5 }, { at: 2, name: 'lamps', film: 1, eye: '50% 90%', far: 0.8 }, { at: 3, name: 'chess', eye: '52% 60%', far: 0.6 },
    { at: 4, name: 'dates', film: 1, eye: '72% 70%', far: 0.6 }, { at: 5, name: 'smoke', film: 1, eye: '48% 45%', far: 0.8 }, { at: 6, name: 'sky', film: 1, eye: '45% 25%' },
  ],
  back: { letter: 'lantern', hundred: 'pearls', calendar: 'lamps', games: 'chess', night: 'dates', wish: 'smoke', surprise: 'dawn' },
  noise: 'air', sound: [0.35, 0.15, 0.1, 0.12, 0.1, 0.12, 0.2, 0.2], music: { chords: [[-3, 2, 5, 9], [-5, 2, 5, 10], [-8, 1, 4, 7], [-10, 2, 5, 9]], tune: [[17, 16, 14, 13, 14], [17, 19, 17, 16, 14], [13, 16, 19, 16, 13], [14, 17, 21, 17, 14]], beat: 0.58, wave: 'triangle', low: 520 },
  games: [
    { kind: 'memory', icon: '🏛️', name: 'صور المجلس', how: 'كل صورة لها توأم. اجمعيهم.', pictures: [2, 3, 6, 7, 9, 11] },
    { kind: 'odd', icon: '🦪', name: 'اللؤلؤة المختلفة', how: 'لؤلؤة وحدة لونها غير شوي. 5 جولات، والفرق يقل.', hues: [340, 40, 280, 190, 20], rich: 0.55, light: 0.76, what: 'لؤلؤة' },
    { kind: 'stack', icon: '🏙️', name: 'ابني البرج', how: 'المسي الشاشة لما الدور يصير في النص بالضبط. 7 أدوار.', colors: ['#8fb7e8', '#2d4f86'], top: '👑' },
    { kind: 'order', icon: '🏮', name: 'ترتيب الأنوار', how: 'شوفي ترتيب الأنوار، وعيديه. يوصل إلى 5.', colors: ['#c04a8f', '#ffcf6b', '#5fb7c9', '#a97bff'] },
    { kind: 'avoid', icon: '🦅', name: 'الصقر بين الغيوم', how: 'اسحبي الصقر، وبعديه عن الغيوم 15 ثانية.', ground: ['#6fa9df', '#24507f'], bad: '☁️', me: '🦅', oops: 'غيمة! زادت ثانيتين.' },
    { kind: 'clock', icon: '🕛', name: 'وقفيها على 12', how: 'المسي الزر لما العقرب يوصل 12 بالضبط. 3 مرات.' },
  ],
};
