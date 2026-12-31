import { z } from 'zod'
import { all, run } from './db.ts'

// Control characters and marks that change the text direction can hide or fake a text.
const hidden = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu
export const cleanText = (min: number, max: number, message: string) =>
  z.string().transform((text) => text.replace(hidden, ' ').replace(/ {2,}/g, ' ').trim())
    .refine((text) => text.length >= min && text.length <= max, message)

export const displayName = cleanText(2, 20, 'الاسم من 2 إلى 20 حرفاً.').refine(
  (text) => /^[\p{L}\p{M}\p{N} ._-]+$/u.test(text),
  'الاسم حروف وأرقام فقط.',
)
export const chatText = cleanText(1, 300, 'اكتب رسالة من 1 إلى 300 حرف.')

/** Arabic letters with different forms become one form, so a small change does not pass the filter. */
const plain = (text: string) =>
  text.toLowerCase().replace(/[\p{M}\u0640]/gu, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')

let banned: string[] | null = null
export const listWords = () => (banned ??= all<{ word: string }>('SELECT word FROM words ORDER BY word').map((row) => row.word))
export function addWord(word: string, staff = '') {
  run('INSERT OR IGNORE INTO words (word, staff, created) VALUES (?, ?, ?)', plain(word), staff, Date.now())
  banned = null
}
export function removeWord(word: string) {
  run('DELETE FROM words WHERE word = ?', word)
  banned = null
}
export const hasBannedWord = (text: string) => listWords().some((word) => plain(text).includes(word))
/** Hides each word that contains a banned word. */
export function maskText(text: string) {
  const found = listWords().filter((word) => plain(text).includes(word))
  if (found.length === 0) return text
  for (const word of found) run('UPDATE words SET hits = hits + 1 WHERE word = ?', word)
  return text.split(' ').map((part) => (hasBannedWord(part) ? '***' : part)).join(' ')
}
