// The question game. The server keeps the solution and counts the score.
import { $, api, gsap, motion, text, toast } from '../lib/env.js';
import { confetti, sparkle } from '../lib/sparks.js';
import { levelMap, setupLevels, stopLevel } from './levels.js';

let questions = [], at = 0, ready = false, busy = false, reward = '';

function panel(name) {
  for (const p of document.querySelectorAll('.game-panel')) p.hidden = p.dataset.panel !== name;
}
async function start() {
  if (busy) return;
  busy = true;
  try {
    questions = (await api('game/start', { go: 1 })).questions;
    at = 0;
    if (!questions.length) { panel('empty'); return; }
    $('game-dots').replaceChildren(...questions.map(() => document.createElement('i')));
    panel('play'); show();
  } catch (e) { toast(e); } finally { busy = false; }
}
function show() {
  const q = questions[at];
  $('game-dots').children[at].className = 'now';
  $('game-count').textContent = text('question', { n: at + 1, total: questions.length });
  $('game-question').textContent = q.text;
  $('game-feedback').textContent = '';
  $('game-next').hidden = true;
  $('game-answers').replaceChildren(...q.answers.map((a) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'answer'; b.dir = 'auto'; b.textContent = a.text; b.dataset.id = a.id;
    b.onclick = () => answer(b, a.id);
    return b;
  }));
  if (gsap() && motion() !== 'off') {
    gsap().fromTo('#game-question', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5 });
    gsap().fromTo('.answer', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.07, delay: 0.15, ease: 'power2.out', clearProps: 'transform' });
  }
}
async function answer(button, id) {
  if (busy) return;
  busy = true;
  const all = [...$('game-answers').children];
  for (const b of all) b.disabled = true;
  try {
    const r = await api('game/answer', { question: questions[at].id, answer: id });
    all.find((b) => Number(b.dataset.id) === r.correctId)?.classList.add('is-right');
    if (!r.correct) button.classList.add('is-wrong');
    $('game-dots').children[at].className = r.correct ? 'hit' : 'miss';
    $('game-feedback').textContent = text(r.correct ? 'right' : 'wrong');
    if (r.correct) { const b = button.getBoundingClientRect(); sparkle(b.left + b.width / 2, b.top + b.height / 2); }
    const next = $('game-next');
    next.textContent = text(at + 1 < questions.length ? 'next' : 'finish');
    next.hidden = false; next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', behavior: motion() === 'off' ? 'auto' : 'smooth' });
  } catch (e) {
    toast(e);
    for (const b of all) b.disabled = false;
  } finally { busy = false; }
}
async function next() {
  if (busy) return;
  if (++at < questions.length) { show(); $('game-question').focus({ preventScroll: true }); return; }
  busy = true;
  try {
    const r = await api('game/finish', { go: 1 });
    reward = r.reward;
    $('game-score').textContent = text('score', { score: r.score, total: r.total });
    $('game-message').textContent = r.message;
    $('game-reward').hidden = true;
    $('game-reward-btn').hidden = !reward;
    panel('result');
    $('game-score').focus({ preventScroll: true });
    if (gsap() && motion() !== 'off') gsap().from('#game-score', { scale: 0.4, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.6)' });
    confetti(r.score === r.total ? 170 : 60);
  } catch (e) { at--; toast(e); } finally { busy = false; }
}
export function enter() {
  if (ready) return;
  ready = true;
  setupLevels(panel);
  for (const b of document.querySelectorAll('.game-map')) b.onclick = levelMap;
  $('game-start').onclick = start;
  $('game-again').onclick = start;
  $('game-next').onclick = next;
  $('game-reward-btn').onclick = () => {
    const el = $('game-reward');
    el.textContent = reward; el.hidden = false; $('game-reward-btn').hidden = true;
    if (gsap() && motion() !== 'off') gsap().from(el, { rotateX: -80, autoAlpha: 0, transformOrigin: 'top', duration: 0.8, ease: 'power3.out' });
    el.focus({ preventScroll: true });
    confetti(90);
  };
}
export function leave() { stopLevel(); levelMap(); }
