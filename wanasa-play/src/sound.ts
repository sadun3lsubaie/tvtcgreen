/** Short sounds that the phone makes itself, so the app has no sound files. */
const NOTES = {
  move: [[392, 0, 0.07]],
  hit: [[220, 0, 0.09], [147, 0.08, 0.16]],
  turn: [[587, 0, 0.08], [784, 0.09, 0.14]],
  win: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3]],
  lose: [[392, 0, 0.16], [330, 0.17, 0.28]],
  gift: [[784, 0, 0.08], [988, 0.08, 0.08], [1319, 0.16, 0.24]],
} as const

const KEY = 'wanasa-sound'
let on = localStorage.getItem(KEY) !== 'off'
let audio: AudioContext | null = null
export const soundOn = () => on
export function setSound(next: boolean) {
  on = next
  localStorage.setItem(KEY, next ? 'on' : 'off')
}
export function play(name: keyof typeof NOTES) {
  if (!on) return
  audio ??= new AudioContext()
  void audio.resume()
  for (const [pitch, start, length] of NOTES[name]) {
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    const from = audio.currentTime + start
    tone.type = 'triangle'
    tone.frequency.value = pitch
    gain.gain.setValueAtTime(0.16, from)
    gain.gain.exponentialRampToValueAtTime(0.001, from + length)
    tone.connect(gain).connect(audio.destination)
    tone.start(from)
    tone.stop(from + length)
  }
}
