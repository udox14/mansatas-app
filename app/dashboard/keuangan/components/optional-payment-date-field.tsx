'use client'

import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDateWIB, todayWIB } from '@/lib/time'
import { MIN_PAYMENT_DATE } from '@/lib/finance-date'

function formatMonthYear(isoDate: string) {
  return formatDateWIB(isoDate, { month: 'long', year: 'numeric' })
}

export function OptionalPaymentDateField({
  id = 'tanggal-bayar-opsional',
  value,
  onChange,
  compact = false,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  compact?: boolean
}) {
  const today = todayWIB()
  const [expanded, setExpanded] = useState(Boolean(value && value !== today))
  const isOpen = expanded || Boolean(value && value !== today)
  const effectiveDate = value || today
  const isDifferentMonth = Boolean(value) && value.slice(0, 7) !== today.slice(0, 7)

  if (!isOpen) {
    return (
      <div className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 ${compact ? 'py-1.5' : 'py-2'} text-xs dark:border-slate-800 dark:bg-slate-900/50`}>
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
          Tanggal bayar: <strong className="font-medium text-slate-800 dark:text-slate-100">Hari ini</strong>
          <span className="text-slate-400">({formatDateWIB(today, { day: 'numeric', month: 'short', year: 'numeric' })})</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setExpanded(true)
            if (!value) onChange(today)
          }}
          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          Ubah tanggal
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-medium text-slate-700 dark:text-slate-200">
          Tanggal Masuk Dana / Transfer
        </Label>
        <button
          type="button"
          onClick={() => {
            onChange('')
            setExpanded(false)
          }}
          className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline dark:text-slate-400 dark:hover:text-slate-200"
        >
          Pakai hari ini
        </button>
      </div>
      <Input
        id={id}
        type="date"
        min={MIN_PAYMENT_DATE}
        max={today}
        value={effectiveDate}
        onChange={event => onChange(event.target.value)}
        className="h-9 bg-white text-sm dark:bg-slate-950"
      />
      <p className={`text-[11px] leading-4 ${isDifferentMonth ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}`}>
        {isDifferentMonth
          ? `Akan masuk ke rekap & BKU bulan ${formatMonthYear(value)} (tanggal catat sistem tetap hari ini).`
          : 'Ubah hanya jika uang diterima atau ditransfer pada tanggal sebelumnya. Tanggal catat sistem tetap hari ini.'}
      </p>
    </div>
  )
}
