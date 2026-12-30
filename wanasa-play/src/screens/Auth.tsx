import { motion } from 'motion/react'
import { useState } from 'react'
import { MIN_AGE } from '../../shared/protocol.ts'
import { api } from '../api.ts'
import { useApp } from '../store.ts'
import { art, Button, Field, Sheet, Tabs } from '../ui.tsx'
import { Rules } from './Rules.tsx'

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-[0.25em] font-logo font-bold ${className}`}>
      <span className="sr-only">وناسة بلاي</span>
      <span aria-hidden dir="rtl"><bdi dir="ltr">WN</bdi>اسة</span>
      <span aria-hidden dir="ltr">PLAY</span>
    </span>
  )
}

export function Auth() {
  const { signIn, run, busy } = useApp()
  const [mode, setMode] = useState<'new' | 'old'>('new')
  const [rules, setRules] = useState(false)
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="relative isolate overflow-hidden bg-hero pt-4 text-center">
        <h1 className="outlined text-[2.6rem] leading-normal [--edge:#8a2f74]">وناسة بلاي</h1>
        <Wordmark className="text-2xl text-gilt-end" />
        <p className="text-base">العب. تواصل. عِش الوناسة.</p>
        <motion.img src={art('heroes')} alt="" className="-mt-12 -mb-9 w-full max-w-none -z-10 relative [mask-image:linear-gradient(transparent,#000_22%)]"
          initial={{ y: 60, scale: 0.94, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }} />
        <span aria-hidden className="shine" />
      </header>
      <div className="paper relative flex flex-1 flex-col gap-5 rounded-t-3xl px-5 pt-4 pb-4">
      <Tabs label="الدخول" value={mode} onChange={setMode} options={[['new', 'حساب جديد'], ['old', 'عندي حساب']]} />
      <form
        key={mode}
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          const { agree, ...data } = Object.fromEntries(new FormData(event.currentTarget))
          void run(async () => {
            const { token } = await api<{ token: string }>('POST', mode === 'new' ? '/register' : '/login', mode === 'new' ? { ...data, agree: agree === 'on' } : data)
            await signIn(token)
          })
        }}
      >
        <Field label="اسم الدخول" name="username" dir="ltr" autoCapitalize="none" autoCorrect="off" autoComplete="username" required
          hint={mode === 'new' ? 'حروف إنجليزية وأرقام. لا يظهر لأحد غيرك.' : undefined} />
        <Field label="كلمة المرور" name="password" type="password" dir="ltr" required minLength={mode === 'new' ? 8 : undefined}
          autoComplete={mode === 'new' ? 'new-password' : 'current-password'} hint={mode === 'new' ? '8 أحرف على الأقل. احفظها، ما فيه استعادة حالياً.' : undefined} />
        {mode === 'new' && (
          <>
            <Field label="اسمك في التطبيق" name="name" required maxLength={20} autoComplete="nickname" />
            <Field label="تاريخ ميلادك" name="born" type="date" required hint={`التطبيق لعمر ${MIN_AGE} سنة أو أكثر.`} />
            <div className="flex items-center gap-3">
              <input id="agree" name="agree" type="checkbox" required className="size-6 shrink-0 accent-brass" />
              <label htmlFor="agree" className="py-2">أوافق على القواعد والخصوصية.</label>
              <button type="button" className="min-h-11 font-bold text-brass underline underline-offset-4" onClick={() => setRules(true)}>اقرأها</button>
            </div>
          </>
        )}
        <Button type="submit" disabled={busy} className="sticky bottom-3 shadow-[0_0_0_12px_#f5ebf5]">{mode === 'new' ? 'أنشئ حسابي' : 'ادخل'}</Button>
      </form>
      </div>
      {rules && <Sheet title="القواعد والخصوصية" onClose={() => setRules(false)}><Rules /></Sheet>}
    </main>
  )
}
