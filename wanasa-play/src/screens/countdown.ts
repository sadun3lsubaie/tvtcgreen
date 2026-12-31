import { useEffect, useState } from 'react'

/** The seconds that stay until the deadline of the server. */
export function useCountdown(deadline: number, skew: number) {
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 500)
    return () => clearInterval(timer)
  }, [])
  return Math.max(0, Math.ceil((deadline - Date.now() - skew) / 1000))
}
