export function useToday() {
  const demo = useRuntimeConfig().public.demoDate
  return demo || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
}