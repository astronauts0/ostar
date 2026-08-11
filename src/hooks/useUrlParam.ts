import { useSearchParams, useRouter, usePathname } from 'next/navigation'

export function useUrlParam<T extends string>(key: string, defaultValue: T) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  
  const value = (searchParams.get(key) as T) || defaultValue

  const setValue = (newValue: T) => {
    const params = new URLSearchParams(searchParams.toString())
    if (newValue && newValue !== defaultValue) {
      params.set(key, newValue)
    } else {
      params.delete(key)
    }
    const query = params.toString() ? `?${params.toString()}` : ''
    router.replace(`${pathname}${query}`)
  }

  return [value, setValue] as const
}
