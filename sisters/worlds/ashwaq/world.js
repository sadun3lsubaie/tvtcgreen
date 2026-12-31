// The night train. No name and no private words here: this file is in clear.
export default {
  store: 'w2_2027', ball: 'lamp', hundred: 'mist', view: 'land/04.jpg', shape: 'train', air: 'snow', dust: '#ffffff', stars: [9, 9], start: 1050, card: 'cup', crown: '🚂', paper: '#08160f', gold: '#e9c46a', hand: '#8a1f2b', arena: 'walk/forest.jpg',
  colors: ['#ff7b6b', '#9fd6d0', '#e9c46a', '#ffb27d', '#f0d9a8', '#c7e08a', '#ffe2a6'], ink: ['rgba(6,18,12,.1)', 'rgba(6,18,12,.55)', 'rgba(6,18,12,.95)'],
  places: [
    { at: -1, name: 'sunset', film: 1, eye: '85% 50%' }, { at: 0, name: 'cabin', film: 1, eye: '55% 42%', far: 0.8 }, { at: 1, name: 'rain', film: 1, eye: '70% 40%', far: 0.5 }, { at: 2, name: 'map', eye: '45% 60%', far: 0.6 }, { at: 3, name: 'sea', film: 1, eye: '50% 50%', far: 0.8 },
    { at: 4, name: 'cup', eye: '58% 52%', far: 0.5 }, { at: 5, name: 'clock', film: 1, eye: '45% 43%', far: 1.2 }, { at: 5.5, name: 'tunnel', film: 1, eye: '32% 51%', far: 1.4 }, { at: 6, name: 'sky', film: 1, eye: '50% 50%' },
  ],
  back: { letter: 'cabin', hundred: 'rain', calendar: 'map', games: 'sea', night: 'cup', wish: 'clock', surprise: 'dawn' },
  noise: 'rail', sound: [0.35, 0.9, 0.8, 0.7, 0.8, 0.6, 0.25, 0], music: { chords: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], tune: [[16, 19, 16, 14, 12], [12, 16, 19, 16, 12], [12, 9, 12, 16, 14], [14, 11, 14, 17, 14]], beat: 0.5, wave: 'sine', low: 700 },
  games: [
    { kind: 'memory', icon: '🖼️', name: 'محطات متشابهة', how: 'كل منظر له توأم. اجمعيهم.', pictures: [1, 4, 6, 7, 9, 12] },
    { kind: 'gather', icon: '🎫', name: 'لمّي التذاكر', how: 'حركي الشنطة، واجمعي 12 تذكرة. وابعديها عن المظلات، ما هي لنا.', good: '🎫', bad: '☂️', me: '🧳', oops: 'مظلة غيرنا! ناقص وحدة.' },
    { kind: 'order', icon: '🚦', name: 'إشارات السكة', how: 'شوفي ترتيب الأنوار، وعيديه. يوصل إلى 5.', colors: ['#ff4b45', '#ffd257', '#4fce7a', '#58b4ff'] },
    { kind: 'odd', icon: '💡', name: 'النور المختلف', how: 'نور واحد لونه غير شوي. 5 جولات، والفرق يقل.', hues: [40, 350, 150, 200, 25], rich: 0.8, light: 0.54, what: 'نور' },
    { kind: 'avoid', icon: '🚂', name: 'قطار بين الصخور', how: 'اسحبي القطار، وبعديه عن الصخور 15 ثانية.', ground: ['#dfe9ec', '#8fa9b0'], bad: '🪨', me: '🚂', oops: 'لمسنا صخرة. زادت ثانيتين.' },
    { kind: 'clock', icon: '🕛', name: 'صافرة 12', how: 'المسي الزر لما العقرب يوصل 12 بالضبط. 3 مرات، ويتحرك القطار.' },
  ],
};
