import { useState } from 'react'
import { Field } from '../src/ui.tsx'
import { api } from './api.ts'
import { Btn, Problem, values } from './parts.tsx'

/** The second step of the sign-in: 6 numbers from an authenticator app. */
export function Safety({ on, username, onDone }: { on: boolean; username: string; onDone: () => void }) {
  const [secret, setSecret] = useState('')
  const [error, setError] = useState('')
  if (on) return <p className="max-w-prose rounded-xl border border-line bg-card p-5">التحقق بخطوتين <strong className="text-mint">شغال</strong>. نطلب رمز الجوال عند كل دخول. إذا ضاع جوالك، المالك يلغيه من صفحة الموظفين.</p>
  const start = () => void api<{ secret: string }>('POST', '/code/start').then((reply) => (setError(''), setSecret(reply.secret)), (problem: Error) => setError(problem.message))
  return (
    <div className="max-w-lg rounded-xl border border-line bg-card p-5">
      <p className="text-soft">بعد كلمة المرور نطلب رمز من جوالك. لو أحد عرف كلمة المرور، ما يقدر يدخل.</p>
      <div className="mt-4"><Problem text={error} /></div>
      {!secret ? <Btn look="gold" className="min-h-12 px-8" onClick={start}>ابدأ</Btn> : (
        <ol className="flex flex-col gap-5">
          <li><strong>1. ثبّت تطبيق رموز في جوالك.</strong><span className="block text-soft">مثل Google Authenticator، أو تطبيق كلمات المرور في الآيفون.</span></li>
          <li><strong>2. أضف هذا المفتاح فيه.</strong>
            <code dir="ltr" className="my-2 block rounded-xl bg-night p-3 text-center text-lg break-words select-all">{secret.match(/.{4}/g)!.join(' ')}</code>
            <a className="inline-flex min-h-11 items-center font-bold text-gold underline" href={`otpauth://totp/${encodeURIComponent(`Wanasa Play:${username}`)}?secret=${secret}&issuer=${encodeURIComponent('Wanasa Play')}`}>أنا على الجوال، أضفه مباشرة</a></li>
          <li><strong>3. اكتب الرمز اللي يطلع لك.</strong>
            <form className="mt-2 flex items-end gap-2" onSubmit={(event) => void api('POST', '/code/on', values(event)).then(onDone, (problem: Error) => setError(problem.message))}>
              <div className="flex-1"><Field label="الرمز" name="code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required /></div><Btn type="submit" look="gold" className="min-h-12!">شغّله</Btn>
            </form></li>
        </ol>
      )}
    </div>
  )
}

