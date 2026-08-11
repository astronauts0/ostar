import { useEffect } from 'react'
import { measureLatency } from '../db/database'
import { useStore } from '../store/useStore'

export function useLatency() {
  const setLatency = useStore((s) => s.setLatency)

  useEffect(() => {
    const measure = async () => {
      const ms = await measureLatency()
      setLatency(ms)
    }

    measure()
    const id = setInterval(measure, 60000) // Changed from 5s to 60s to avoid spamming the API
    return () => clearInterval(id)
  }, [setLatency])
}
