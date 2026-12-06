import { isValidIsoDate } from '@/lib/cashflow'
import { todayWIB } from '@/lib/time'

export const MIN_PAYMENT_DATE = '2020-01-01'

export function resolvePaymentDate(
  input?: string | null,
  today: string = todayWIB(),
): { date: string; isBackdated: boolean; error?: string } {
  const trimmed = String(input ?? '').trim()
  if (!trimmed) {
    return { date: today, isBackdated: false }
  }
  if (!isValidIsoDate(trimmed)) {
    return { date: today, isBackdated: false, error: 'Format tanggal bayar tidak valid (YYYY-MM-DD).' }
  }
  if (trimmed > today) {
    return { date: today, isBackdated: false, error: 'Tanggal bayar tidak boleh melebihi hari ini.' }
  }
  if (trimmed < MIN_PAYMENT_DATE) {
    return { date: today, isBackdated: false, error: `Tanggal bayar minimal ${MIN_PAYMENT_DATE}.` }
  }
  return { date: trimmed, isBackdated: trimmed !== today }
}
