import { type ReactNode, useId } from 'react'

/**
 * Our own icons. Each one is a flat shape in 2 tones, and the details are holes in the shape.
 * This keeps them clear at a small size.
 */
const STAR = 'M0-5 1.5-3.5 3.54-3.54 3.5-1.5 5 0 3.5 1.5 3.54 3.54 1.5 3.5 0 5-1.5 3.5-3.54 3.54-3.5 1.5-5 0-3.5-1.5-3.54-3.54-1.5-3.5Z'

function Duo({ on, holes, light, children, over, size = 38 }: { over?: ReactNode; on: boolean; holes: ReactNode; light: ReactNode; children: ReactNode; size?: number }) {
  const id = useId()
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size}>
      <linearGradient id={`${id}g`} x2="0" y2="1">
        <stop offset="0.1" stopColor={on ? '#ffffff' : '#b06f97'} /><stop offset="1" stopColor={on ? '#f6e2ff' : '#cf92ee'} />
      </linearGradient>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
        <g fill="#fff" stroke="none">{children}</g>
        <g fill="#000" stroke="#000" strokeWidth="0" strokeLinecap="round" strokeLinejoin="round">{holes}</g>
      </mask>
      <g mask={`url(#${id}m)`}>
        <rect width="48" height="48" fill={`url(#${id}g)`} />
        <g fill={on ? '#e9c8ff' : '#fff'} fillOpacity={on ? 0.55 : 0.2}>{light}</g>
      </g>
      {over}
    </svg>
  )
}

export const GamesIcon = ({ on }: { on: boolean }) => (
  <Duo on={on}
    light={<path d="M16 13.5c-5.5 0-8 4.5-8 9s3 8 8 8h16c5 0 8-3.5 8-8s-2.5-9-8-9c-3 0-4 1.5-8 1.5s-5-1.5-8-1.5Z" />}
    holes={<><path transform="translate(16.5 22) scale(.98)" d={STAR} /><circle cx="32" cy="17.7" r="1.9" /><circle cx="32" cy="26.3" r="1.9" /><circle cx="27.7" cy="22" r="1.9" /><circle cx="36.3" cy="22" r="1.9" /></>}>
    <path d="M14.5 8.5c3.6 0 5 2 9.5 2s5.9-2 9.5-2c6 0 8.3 5.5 9.9 12.5 1.7 7.5 2.6 18-3 19-5.4.9-6.9-7.5-10.4-9-1.5-.6-10.5-.6-12 0-3.5 1.5-5 9.9-10.4 9-5.6-1-4.7-11.5-3-19 1.6-7 3.9-12.5 9.9-12.5Z" />
  </Duo>
)

export const RoomsIcon = ({ on }: { on: boolean }) => (
  <Duo on={on}
    light={<path d="M24 4.5a8 8 0 0 1 8 8V21a8 8 0 0 1-8 8Z" />}
    holes={<g strokeWidth="2.2"><path d="M15.5 13.2h5.3M27.2 13.2h5.3M15.5 18.2h5.3M27.2 18.2h5.3" /></g>}>
    <rect x="16" y="3.5" width="16" height="26" rx="8" />
    <path d="M10.4 20.5a1.9 1.9 0 0 1 3.8 0V22a9.8 9.8 0 0 0 19.6 0v-1.5a1.9 1.9 0 0 1 3.8 0V22c0 6.9-5 12.5-11.7 13.4v3.8h6.3a2.3 2.3 0 0 1 0 4.6H15.8a2.3 2.3 0 0 1 0-4.6h6.3v-3.8C15.4 34.5 10.4 28.9 10.4 22Z" />
    <path transform="translate(39.5 9) scale(.95)" d={STAR} /><path transform="translate(7.5 13) scale(.5)" d={STAR} />
  </Duo>
)

export const ChatsIcon = ({ on }: { on: boolean }) => (
  <Duo on={on}
    light={<path d="M19 9h20a3 3 0 0 1 3 3v6L16 25V12a3 3 0 0 1 3-3Z" />}
    holes={<><path d="M10 20.5h3.4V23a6.6 6.6 0 0 0 6.6 6.6h9.2L33 33.4" fill="none" strokeWidth="2.4" /><path d="m21.5 14.6 3 3-3 3-3-3ZM29.3 14.6l3 3-3 3-3-3ZM37.1 14.6l3 3-3 3-3-3Z" /></>}>
    <path d="M9 18h6v5.5a5 5 0 0 0 5 5h12V32a5 5 0 0 1-5 5H15.5l-6.9 5.7c-.9.7-1.9.2-1.9-.9V37A4.7 4.7 0 0 1 3 32.3V23a5 5 0 0 1 5-5Z" />
    <path d="M19 6h21a5 5 0 0 1 5 5v13.5a5 5 0 0 1-3.3 4.7v5.1c0 1.1-1.2 1.6-2 .9l-6.3-5.7H19a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5Z" />
  </Duo>
)

/** A man with a shemagh and an agal. */
export const MeIcon = ({ on }: { on: boolean }) => (
  <Duo on={on}
    light={<path d="M24 2.5v7c-6 0-9.5 2.5-9.5 7v7c0 5-1.5 9-5 13L4 38c5-5 7-11 7-19C11 9 16 2.5 24 2.5Z" />}
    holes={<>
      <g fill="none" strokeWidth="1.6"><path d="M11.5 13.4C15.2 10.9 19.3 9.7 24 9.7s8.8 1.2 12.5 3.7" /><path d="M11 17.2c3.9-2.7 8.2-3.9 13-3.9s9.1 1.2 13 3.9" /></g>
      <path d="M16 19.3c2.3-1.3 5-1.9 8-1.9s5.7.6 8 1.9V26c0 5.4-3.4 9.3-8 9.3S16 31.4 16 26Z" />
      <path d="M16 29c-.2 4.5-1.3 8-3.6 11.2M32 29c.2 4.5 1.3 8 3.6 11.2" fill="none" strokeWidth="1.7" />
      <path d="m24 36.5 2.3 3L24 46l-2.3-6.5Z" />
    </>}
    over={<path d="M17.7 20.5c1.9-.9 4-1.4 6.3-1.4s4.4.5 6.3 1.4V26c0 4.5-2.7 7.6-6.3 7.6S17.7 30.5 17.7 26Z" fill={on ? '#fff' : '#d9a0d6'} />}>
    <path d="M24 2.5c8 0 13 6 13 13.5 0 8 1.5 13.5 6 18.5.8.9.6 2.2-.4 2.9l-6.2 4.3-10.8 4.2a4.4 4.4 0 0 1-3.2 0l-10.8-4.2-6.2-4.3c-1-.7-1.2-2-.4-2.9 4.5-5 6-10.5 6-18.5 0-7.5 5-13.5 13-13.5Z" />
  </Duo>
)

/** A solid microphone. `off` adds a line across it. */
export function MicIcon({ off = false, size = 24, label }: { off?: boolean; size?: number; label?: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}>
      {off && <mask id={id}><rect width="24" height="24" fill="#fff" /><path d="M4.7 2.3 21.3 19" stroke="#000" strokeWidth="2.6" /></mask>}
      <g mask={off ? `url(#${id})` : undefined}>
        <rect x="7.5" y="1.5" width="9" height="13.5" rx="4.5" />
        <path d="M3.9 10.7a1.15 1.15 0 0 1 2.3 0 5.8 5.8 0 0 0 11.6 0 1.15 1.15 0 0 1 2.3 0 8.1 8.1 0 0 1-6.95 8v2.2a1.15 1.15 0 0 1-2.3 0v-2.2a8.1 8.1 0 0 1-6.95-8Z" />
      </g>
      {off && <path d="M3.2 3.4 20.2 20.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  )
}
export const LockIcon = ({ size = 28 }: { size?: number }) => (
  <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="currentColor"><path fillRule="evenodd" d="M12 1.5A5.5 5.5 0 0 0 6.5 7v2.5H6a2.5 2.5 0 0 0-2.5 2.5v7.5A2.5 2.5 0 0 0 6 22h12a2.5 2.5 0 0 0 2.5-2.5V12A2.5 2.5 0 0 0 18 9.5h-.5V7A5.5 5.5 0 0 0 12 1.5Zm2.9 8V7a2.9 2.9 0 0 0-5.8 0v2.5ZM12 13a1.7 1.7 0 0 0-1 3.1V18a1 1 0 0 0 2 0v-1.9a1.7 1.7 0 0 0-1-3.1Z" /></svg>
)
export const HouseIcon = ({ size = 12, label }: { size?: number; label: string }) => (
  <svg role="img" aria-label={label} viewBox="0 0 24 24" width={size} height={size} fill="currentColor"><path d="M10.3 2.7a2.6 2.6 0 0 1 3.4 0l7 6A2.6 2.6 0 0 1 21.6 10.7V19A2.6 2.6 0 0 1 19 21.6h-3.4V16a3.6 3.6 0 0 0-7.2 0v5.6H5A2.6 2.6 0 0 1 2.4 19v-8.3c0-.8.3-1.5.9-2Z" /></svg>
)
export const GiftIcon = ({ size = 26 }: { size?: number }) => (
  <svg aria-hidden viewBox="0 0 28 28" width={size} height={size}>
    <path d="M14 8.2C12.5 4 9.5 2 7.3 3.2 4.8 4.6 6.5 8 10 8.5Zm0 0C15.5 4 18.5 2 20.7 3.2c2.5 1.4.8 4.8-2.7 5.3Z" fill="#ffd45e" />
    <rect x="2" y="8" width="24" height="6.5" rx="1.8" fill="#fff" /><path d="M3.5 16h21v7.5a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1-2.5-2.5Z" fill="#ffe3f6" />
    <path d="M11.7 8h4.6v18h-4.6Z" fill="#ffc53d" />
  </svg>
)

/** An empty seat: a ring of light with a Najdi tower and a palm. */
export const SeatRing = ({ size = 68 }: { size?: number }) => (
  <svg aria-hidden viewBox="0 0 72 72" width={size} height={size} fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" className="[filter:drop-shadow(0_0_2.5px_#ffffffb0)]">
    <circle cx="36" cy="36" r="34" strokeWidth="1" strokeOpacity="0.75" />
    <path d="M50.5 62.3A30.5 30.5 0 1 1 65.9 42" strokeWidth="2" />
    <g strokeWidth="1.3">
      <path d="M50.5 62.5 52 42.5h9.5l1.3 9.5" /><path d="M51.2 42.5V39h2v1.8h2V39h2.6v1.8h2V39h2v3.5" /><path d="M51.5 48h10.8" />
      <path d="m55 53.5 1.7-2.8 1.7 2.8ZM54.7 59v-1.5" />
      <path d="M46.5 63.8c.6-3.7.6-6.8-.2-10.3M46.3 53.5c-2.3-1.8-4.7-1.3-5.8.6M46.3 53.5c-1.3-2.7-3.7-3.3-5.3-2.3M46.3 53.5c.5-2.6 2.1-3.8 3.9-3.2M46.3 53.5c2-1.1 3.6-.5 4.2 1" />
    </g>
    <g fill="#fff" stroke="none"><circle cx="63.5" cy="23" r="1.7" /><circle cx="60" cy="17.8" r="1.1" /><circle cx="39" cy="66.3" r="1.5" /></g>
    <g transform="translate(23.5 21.5)" fill="#fff" stroke="none"><rect x="7.5" y="1.5" width="9" height="13.5" rx="4.5" /><path d="M3.9 10.7a1.15 1.15 0 0 1 2.3 0 5.8 5.8 0 0 0 11.6 0 1.15 1.15 0 0 1 2.3 0 8.1 8.1 0 0 1-6.95 8v2.2a1.15 1.15 0 0 1-2.3 0v-2.2a8.1 8.1 0 0 1-6.95-8Z" /></g>
  </svg>
)
