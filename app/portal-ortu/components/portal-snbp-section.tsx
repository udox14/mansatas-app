'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check,
  Medal,
  ChatCircle as MessageCircle,
  CheckCircle as CheckCircle2,
  DownloadSimple as Download,
  FileText,
  SpinnerGap as Loader2,
  Warning as AlertTriangle,
  XCircle,
} from '@phosphor-icons/react'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { openSnbpPdfOrPrintFallback } from '@/lib/pdf/snbp-download'
import {
  buildSnbpStatementText,
  validateParentSnbpConfirmation,
  type ParentSnbpBkContact,
  type ParentSnbpPortalSummary,
} from '@/lib/snbp-announcement-shared'
import { formatDateTimeWIB } from '@/lib/time'
import { submitParentSnbpDecision } from '../actions'
import { StandardCard } from './portal-ui'

function parentWaNumber(raw: string | null | undefined) {
  let value = String(raw || '').replace(/\D/g, '')
  if (value.startsWith('0')) value = `62${value.slice(1)}`
  if (value.startsWith('8')) value = `62${value}`
  return value
}

function getValidBkContacts(bkContacts: ParentSnbpBkContact[]) {
  return bkContacts
    .map((guru) => ({
      ...guru,
      phone: parentWaNumber(guru.nomor_whatsapp),
    }))
    .filter((guru) => Boolean(guru.phone))
}

function BkContactLinks({
  contacts,
  messagePrefix,
  variant = 'quiet',
}: {
  contacts: Array<ParentSnbpBkContact & { phone: string }>
  messagePrefix: string
  variant?: 'quiet' | 'pill'
}) {
  if (contacts.length === 0) return null

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      {contacts.map((guru) => {
        const msg = `Assalamu'alaikum Bapak/Ibu ${guru.nama_lengkap}. ${messagePrefix}`
        const label =
          variant === 'pill'
            ? `Konsultasi Guru BK · ${guru.nama_lengkap}`
            : `WA Guru BK · ${guru.nama_lengkap}`

        return (
          <a
            key={guru.id}
            href={`https://wa.me/${guru.phone}?text=${encodeURIComponent(msg)}`}
            target="_blank"
            rel="noreferrer"
            title={label}
            className={
              variant === 'pill'
                ? 'inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border border-[#BFD7C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#246142] transition-colors hover:bg-[#EEF7F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#246142] focus-visible:ring-offset-2'
                : 'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border border-transparent px-3 py-2 text-xs font-semibold text-[#246142] transition-colors hover:border-[#BFD7C8] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#246142] focus-visible:ring-offset-2'
            }
          >
            <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="min-w-0 truncate">{label}</span>
          </a>
        )
      })}
    </div>
  )
}

type TouchedFields = {
  parentName: boolean
  parentAddress: boolean
  parentPhone: boolean
  declineReason: boolean
  confirmKeyword: boolean
}

function SnbpConfirmDialogBody({
  summary,
  profil,
  kelasLabel,
  onClose,
}: {
  summary: ParentSnbpPortalSummary
  profil: { nama_lengkap?: string; nisn?: string }
  kelasLabel: string
  onClose: () => void
}) {
  const router = useRouter()
  const { config } = summary

  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const parentNameRef = useRef<HTMLInputElement>(null)
  const parentAddressRef = useRef<HTMLTextAreaElement>(null)
  const parentPhoneRef = useRef<HTMLInputElement>(null)
  const declineReasonRef = useRef<HTMLTextAreaElement>(null)
  const check1Ref = useRef<HTMLButtonElement>(null)
  const keywordRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [decision, setDecision] = useState<'mengikuti' | 'tidak_mengikuti'>('mengikuti')
  const [studentPhone, setStudentPhone] = useState(summary.defaultStudentPhone)
  const [parentName, setParentName] = useState(summary.defaultParentName)
  const [parentAddress, setParentAddress] = useState(summary.defaultParentAddress)
  const [parentPhone, setParentPhone] = useState(summary.defaultParentPhone)
  const [declineReason, setDeclineReason] = useState('')

  const [touched, setTouched] = useState<TouchedFields>({
    parentName: false,
    parentAddress: false,
    parentPhone: false,
    declineReason: false,
    confirmKeyword: false,
  })
  const [step2Submitted, setStep2Submitted] = useState(false)

  const [check1, setCheck1] = useState(false)
  const [check2, setCheck2] = useState(false)
  const [check3, setCheck3] = useState(false)
  const [confirmKeyword, setConfirmKeyword] = useState('')

  const [stepError, setStepError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const expectedKeyword = decision === 'mengikuti' ? 'SETUJU' : 'TIDAK IKUT'
  const allChecked = check1 && check2 && check3
  const typedMatches =
    confirmKeyword.trim().replace(/\s+/g, ' ').toUpperCase() === expectedKeyword

  const parentNameErr =
    touched.parentName && parentName.trim().length < 2
      ? 'Nama orang tua/wali wajib diisi minimal 2 karakter.'
      : null
  const parentAddressErr =
    touched.parentAddress && parentAddress.trim().length < 4
      ? 'Alamat orang tua wajib diisi lengkap.'
      : null
  const parentDigits = parentPhone.replace(/\D/g, '')
  const parentPhoneErr =
    touched.parentPhone && (parentDigits.length < 8 || parentDigits.length > 16)
      ? 'Nomor HP aktif orang tua minimal 8 digit angka.'
      : null
  const declineReasonErr =
    decision === 'tidak_mengikuti' && touched.declineReason && declineReason.trim().length < 5
      ? 'Tuliskan alasan tidak mengikuti SNBP minimal 5 karakter.'
      : null
  const keywordErr =
    touched.confirmKeyword && !typedMatches
      ? `Ketik tepat "${expectedKeyword}" untuk mengonfirmasi.`
      : null

  const moveToStep = (nextStep: 1 | 2 | 3) => {
    setStepError(null)
    setStep(nextStep)
    window.requestAnimationFrame(() => {
      stepHeadingRef.current?.focus()
    })
  }

  const handleDecisionChange = (nextDecision: 'mengikuti' | 'tidak_mengikuti') => {
    setDecision(nextDecision)
    setCheck2(false)
    setConfirmKeyword('')
    setStepError(null)
    setTouched((prev) => ({
      ...prev,
      declineReason: false,
      confirmKeyword: false,
    }))
  }

  const handleNextFromStep1 = () => {
    setStepError(null)
    setTouched((prev) => ({
      ...prev,
      parentName: true,
      parentAddress: true,
      parentPhone: true,
      declineReason: decision === 'tidak_mengikuti',
    }))

    if (parentName.trim().length < 2) {
      setStepError('Nama orang tua/wali wajib diisi minimal 2 karakter.')
      window.requestAnimationFrame(() => parentNameRef.current?.focus())
      return
    }
    if (parentAddress.trim().length < 4) {
      setStepError('Alamat orang tua wajib diisi lengkap.')
      window.requestAnimationFrame(() => parentAddressRef.current?.focus())
      return
    }
    if (parentDigits.length < 8 || parentDigits.length > 16) {
      setStepError('Nomor HP aktif orang tua wajib diisi dengan benar (minimal 8 digit).')
      window.requestAnimationFrame(() => parentPhoneRef.current?.focus())
      return
    }
    if (decision === 'tidak_mengikuti' && declineReason.trim().length < 5) {
      setStepError('Mohon tuliskan alasan tidak mengikuti seleksi SNBP (minimal 5 karakter).')
      window.requestAnimationFrame(() => declineReasonRef.current?.focus())
      return
    }
    moveToStep(2)
  }

  const handleNextFromStep2 = () => {
    setStepError(null)
    setStep2Submitted(true)
    if (!allChecked) {
      setStepError('Centang ketiga pernyataan kesanggupan di atas untuk melanjutkan.')
      window.requestAnimationFrame(() => check1Ref.current?.focus())
      return
    }
    moveToStep(3)
  }

  const handleSubmitFinal = async () => {
    if (submitting) return
    setStepError(null)
    setTouched((prev) => ({ ...prev, confirmKeyword: true }))

    const payload = {
      decision,
      parentName,
      parentAddress,
      parentPhone,
      studentPhone,
      declineReason,
      checks: [check1, check2, check3],
      confirmKeyword,
    }
    const clientCheck = validateParentSnbpConfirmation(payload)
    if ('error' in clientCheck) {
      setStepError(clientCheck.error)
      window.requestAnimationFrame(() => keywordRef.current?.focus())
      return
    }

    setSubmitting(true)
    const res = await submitParentSnbpDecision(payload)
    setSubmitting(false)

    if (res.error) {
      setStepError(res.error)
      return
    }

    onClose()
    router.refresh()
  }

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (step === 1) {
      handleNextFromStep1()
      return
    }
    if (step === 2) {
      handleNextFromStep2()
      return
    }
    void handleSubmitFinal()
  }

  const steps = [
    { num: 1 as const, label: 'Pilihan' },
    { num: 2 as const, label: 'Pernyataan' },
    { num: 3 as const, label: 'Konfirmasi' },
  ]

  return (
    <div>
      <DialogHeader className="border-b border-[#ECE8E0] px-5 pt-5 pb-4 text-left">
        <div className="space-y-1 pr-8">
          <DialogTitle className="text-base font-bold leading-[1.35] text-[#1A1A18] text-balance">
            Konfirmasi Pernyataan SNBP {config.tahun_snbp}
          </DialogTitle>
          <DialogDescription className="text-xs leading-[1.5] text-[#6B6B63]">
            Langkah {step} dari 3 —{' '}
            {step === 1
              ? 'Pilih keputusan dan periksa identitas penandatangan'
              : step === 2
                ? 'Tinjau naskah pernyataan dan centang persetujuan'
                : 'Kunci pernyataan resmi dengan kata kunci'}
          </DialogDescription>
        </div>

        {/* Stepper horizontal sejajar tanpa wrapping canggung */}
        <nav aria-label="Tahapan konfirmasi" className="pt-2.5">
          <ol className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {steps.map((item) => {
              const isActive = step === item.num
              const isDone = step > item.num
              return (
                <li
                  key={item.num}
                  aria-current={isActive ? 'step' : undefined}
                  className={`flex min-w-0 items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-[11px] font-semibold transition-colors sm:gap-1.5 sm:px-2 sm:text-xs ${
                    isActive
                      ? 'border-[#C2522D]/40 bg-[#FFF1EF] text-[#C2522D]'
                      : isDone
                        ? 'border-[#BFD7C8] bg-[#EEF7F1] text-[#246142]'
                        : 'border-[#ECE8E0] bg-[#FAF9F7] text-[#6B6B63]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[10px] font-bold sm:h-5 sm:w-5 sm:text-[11px] ${
                      isActive
                        ? 'bg-[#C2522D] text-white'
                        : isDone
                          ? 'bg-[#246142] text-white'
                          : 'bg-[#E6E2DA] text-[#6B6B63]'
                    }`}
                  >
                    {isDone ? <Check weight="bold" className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> : item.num}
                  </span>
                  <span className="whitespace-nowrap">{item.label}</span>
                </li>
              )
            })}
          </ol>
        </nav>
      </DialogHeader>

      <form noValidate onSubmit={handleFormSubmit} className="snbp-confirm-form">
        <div className="space-y-4 px-5 py-4">
          {step === 1 && (
            <div className="space-y-4">
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-sm font-bold text-[#1A1A18] outline-none"
              >
                Keputusan & Identitas Penandatangan
              </h3>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold text-[#1A1A18]">
                  Keputusan Mengikuti Seleksi SNBP {config.tahun_snbp}
                </legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="relative">
                    <input
                      id="snbp-decision-agree"
                      type="radio"
                      name="snbp_decision"
                      value="mengikuti"
                      checked={decision === 'mengikuti'}
                      onChange={() => handleDecisionChange('mengikuti')}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor="snbp-decision-agree"
                      className={`block cursor-pointer rounded-xl border p-3.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#246142] peer-focus-visible:ring-offset-2 ${
                        decision === 'mengikuti'
                          ? 'border-[#246142] bg-[#EEF7F1]/80 ring-1 ring-[#246142]'
                          : 'border-[#D8D4CC] bg-white hover:bg-[#FAF9F7]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-[#1A1A18]">
                        <CheckCircle2
                          aria-hidden="true"
                          weight={decision === 'mengikuti' ? 'fill' : 'regular'}
                          className={`h-4 w-4 shrink-0 ${
                            decision === 'mengikuti' ? 'text-[#246142]' : 'text-[#6B6B63]'
                          }`}
                        />
                        Mengikuti SNBP
                      </span>
                      <span className="mt-1.5 block text-xs leading-[1.5] text-[#6B6B63] text-pretty">
                        Sanggup daftar ulang dan tidak mengundurkan diri bila diterima di PTN/Prodi pilihan.
                      </span>
                    </label>
                  </div>

                  <div className="relative">
                    <input
                      id="snbp-decision-decline"
                      type="radio"
                      name="snbp_decision"
                      value="tidak_mengikuti"
                      checked={decision === 'tidak_mengikuti'}
                      onChange={() => handleDecisionChange('tidak_mengikuti')}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor="snbp-decision-decline"
                      className={`block cursor-pointer rounded-xl border p-3.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-rose-600 peer-focus-visible:ring-offset-2 ${
                        decision === 'tidak_mengikuti'
                          ? 'border-rose-600 bg-rose-50/90 ring-1 ring-rose-600'
                          : 'border-[#D8D4CC] bg-white hover:bg-[#FAF9F7]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-[#1A1A18]">
                        <XCircle
                          aria-hidden="true"
                          weight={decision === 'tidak_mengikuti' ? 'fill' : 'regular'}
                          className={`h-4 w-4 shrink-0 ${
                            decision === 'tidak_mengikuti' ? 'text-rose-600' : 'text-[#6B6B63]'
                          }`}
                        />
                        Tidak Mengikuti
                      </span>
                      <span className="mt-1.5 block text-xs leading-[1.5] text-[#6B6B63] text-pretty">
                        Melepas kuota eligible sehingga madrasah dapat menunjuk siswa pengganti.
                      </span>
                    </label>
                  </div>
                </div>
              </fieldset>

              {/* Ringkasan Identitas Siswa */}
              <div className="rounded-xl border border-[#ECE8E0] bg-[#FAF9F7] p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B63]">
                  Identitas Siswa (Data Madrasah)
                </p>
                <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#6B6B63]">Nama Lengkap</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#1A1A18] text-pretty">
                      {profil.nama_lengkap || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6B6B63]">NISN</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#1A1A18]">
                      {profil.nisn || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#6B6B63]">Kelas</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-[#1A1A18]">
                      {kelasLabel}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-1.5 pt-1">
                  <label htmlFor="snbp-student-phone" className="block text-xs font-semibold text-[#1A1A18]">
                    No. HP Aktif Siswa <span className="font-normal text-[#6B6B63]">(opsional)</span>
                  </label>
                  <input
                    id="snbp-student-phone"
                    name="studentPhone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    enterKeyHint="next"
                    value={studentPhone}
                    onChange={(e) => setStudentPhone(e.target.value)}
                    placeholder="Kosongkan jika siswa tidak membawa HP"
                    className="snbp-field-input min-h-11 w-full rounded-lg border border-[#D8D4CC] bg-white px-3 text-base leading-[1.5] text-[#1A1A18] outline-none transition-colors focus-visible:border-[#C2522D] focus-visible:ring-2 focus-visible:ring-[#C2522D]/20 sm:text-sm"
                  />
                </div>
              </div>

              {/* Identitas Orang Tua / Wali */}
              <div className="rounded-xl border border-[#ECE8E0] bg-white p-4 space-y-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B63]">
                  Identitas Orang Tua / Wali Penandatangan
                </p>

                <div className="space-y-1.5">
                  <label htmlFor="snbp-parent-name" className="block text-xs font-semibold text-[#1A1A18]">
                    Nama Orang Tua / Wali <span aria-hidden="true" className="text-[#C2522D]">*</span>
                  </label>
                  <input
                    ref={parentNameRef}
                    id="snbp-parent-name"
                    name="parentName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    enterKeyHint="next"
                    aria-invalid={parentNameErr ? 'true' : 'false'}
                    aria-describedby={parentNameErr ? 'snbp-parent-name-err' : undefined}
                    value={parentName}
                    onChange={(e) => {
                      setParentName(e.target.value)
                      if (stepError) setStepError(null)
                    }}
                    onBlur={() => setTouched((prev) => ({ ...prev, parentName: true }))}
                    placeholder="Nama lengkap ayah/ibu/wali"
                    className="snbp-field-input min-h-11 w-full rounded-lg border border-[#D8D4CC] bg-[#FAF9F7] px-3 text-base leading-[1.5] text-[#1A1A18] outline-none transition-colors focus-visible:border-[#C2522D] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#C2522D]/20 sm:text-sm"
                  />
                  {parentNameErr && (
                    <p id="snbp-parent-name-err" className="text-xs font-medium text-rose-700">
                      {parentNameErr}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="snbp-parent-address" className="block text-xs font-semibold text-[#1A1A18]">
                    Alamat Lengkap Orang Tua <span aria-hidden="true" className="text-[#C2522D]">*</span>
                  </label>
                  <textarea
                    ref={parentAddressRef}
                    id="snbp-parent-address"
                    name="parentAddress"
                    required
                    minLength={4}
                    maxLength={350}
                    rows={4}
                    autoComplete="street-address"
                    enterKeyHint="next"
                    aria-invalid={parentAddressErr ? 'true' : 'false'}
                    aria-describedby={parentAddressErr ? 'snbp-parent-address-err' : undefined}
                    value={parentAddress}
                    onChange={(e) => {
                      setParentAddress(e.target.value)
                      if (stepError) setStepError(null)
                    }}
                    onBlur={() => setTouched((prev) => ({ ...prev, parentAddress: true }))}
                    placeholder="Alamat lengkap sesuai domisili"
                    className="snbp-field-input snbp-field-textarea min-h-[6.5rem] w-full rounded-lg border border-[#D8D4CC] bg-[#FAF9F7] px-3 py-2.5 text-base leading-[1.55] text-[#1A1A18] outline-none transition-colors focus-visible:border-[#C2522D] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#C2522D]/20 sm:text-sm"
                  />
                  {parentAddressErr && (
                    <p id="snbp-parent-address-err" className="text-xs font-medium text-rose-700">
                      {parentAddressErr}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="snbp-parent-phone" className="block text-xs font-semibold text-[#1A1A18]">
                    No. HP Aktif Orang Tua <span aria-hidden="true" className="text-[#C2522D]">*</span>
                  </label>
                  <input
                    ref={parentPhoneRef}
                    id="snbp-parent-phone"
                    name="parentPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    enterKeyHint={decision === 'tidak_mengikuti' ? 'next' : 'done'}
                    aria-invalid={parentPhoneErr ? 'true' : 'false'}
                    aria-describedby={parentPhoneErr ? 'snbp-parent-phone-err' : undefined}
                    value={parentPhone}
                    onChange={(e) => {
                      setParentPhone(e.target.value)
                      if (stepError) setStepError(null)
                    }}
                    onBlur={() => setTouched((prev) => ({ ...prev, parentPhone: true }))}
                    placeholder="08..."
                    className="snbp-field-input min-h-11 w-full rounded-lg border border-[#D8D4CC] bg-[#FAF9F7] px-3 text-base leading-[1.5] text-[#1A1A18] outline-none transition-colors focus-visible:border-[#C2522D] focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-[#C2522D]/20 sm:text-sm"
                  />
                  {parentPhoneErr && (
                    <p id="snbp-parent-phone-err" className="text-xs font-medium text-rose-700">
                      {parentPhoneErr}
                    </p>
                  )}
                </div>
              </div>

              {decision === 'tidak_mengikuti' && (
                <div className="space-y-1.5 rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                  <label htmlFor="snbp-decline-reason" className="block text-xs font-semibold text-rose-900">
                    Alasan Tidak Mengikuti SNBP <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    ref={declineReasonRef}
                    id="snbp-decline-reason"
                    name="declineReason"
                    required
                    minLength={5}
                    maxLength={500}
                    rows={2}
                    enterKeyHint="done"
                    aria-invalid={declineReasonErr ? 'true' : 'false'}
                    aria-describedby={declineReasonErr ? 'snbp-decline-reason-err' : undefined}
                    value={declineReason}
                    onChange={(e) => {
                      setDeclineReason(e.target.value)
                      if (stepError) setStepError(null)
                    }}
                    onBlur={() => setTouched((prev) => ({ ...prev, declineReason: true }))}
                    placeholder="Contoh: Fokus UTBK-SNBT / sekolah kedinasan / pesantren / pilihan lain..."
                    className="snbp-field-input min-h-[4.5rem] w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-base leading-[1.5] text-[#1A1A18] outline-none transition-colors focus-visible:border-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/20 sm:text-sm"
                  />
                  {declineReasonErr && (
                    <p id="snbp-decline-reason-err" className="text-xs font-medium text-rose-700">
                      {declineReasonErr}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-sm font-bold text-[#1A1A18] outline-none"
              >
                Naskah Surat Pernyataan & Persetujuan
              </h3>

              <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F7] p-4 space-y-3">
                <p className="text-center text-xs font-bold uppercase tracking-wide text-[#1A1A18]">
                  Surat Pernyataan SNBP {config.tahun_snbp}
                </p>

                <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 border-y border-[#E6E2DA] py-3 text-xs sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="text-[#6B6B63]">Nama Siswa</dt>
                    <dd className="mt-0.5 font-semibold text-[#1A1A18] text-pretty">
                      {profil.nama_lengkap || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B6B63]">NISN</dt>
                    <dd className="mt-0.5 font-semibold text-[#1A1A18]">
                      {profil.nisn || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B6B63]">Kelas</dt>
                    <dd className="mt-0.5 font-semibold text-[#1A1A18]">
                      {kelasLabel}
                    </dd>
                  </div>
                  {studentPhone.trim() && (
                    <div className="sm:col-span-2">
                      <dt className="text-[#6B6B63]">No. HP Siswa</dt>
                      <dd className="mt-0.5 font-semibold text-[#1A1A18]">
                        {studentPhone.trim()}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-[#6B6B63]">Orang Tua / Wali</dt>
                    <dd className="mt-0.5 font-semibold text-[#1A1A18] text-pretty">
                      {parentName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B6B63]">No. HP Orang Tua</dt>
                    <dd className="mt-0.5 font-semibold text-[#1A1A18]">
                      {parentPhone}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#6B6B63]">Alamat Orang Tua</dt>
                    <dd className="mt-0.5 font-medium leading-[1.5] text-[#1A1A18] text-pretty">
                      {parentAddress}
                    </dd>
                  </div>
                </dl>

                <p className="max-w-[60ch] rounded-lg border border-[#E6E2DA] bg-white p-3.5 text-sm leading-[1.65] text-[#1A1A18] text-pretty">
                  {buildSnbpStatementText({ tahunSnbp: config.tahun_snbp, decision })}
                </p>

                {decision === 'tidak_mengikuti' && declineReason.trim() && (
                  <p className="text-xs leading-[1.5] text-rose-700 text-pretty">
                    <strong>Alasan:</strong> {declineReason.trim()}
                  </p>
                )}
              </div>

              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold text-[#1A1A18]">
                  Centang seluruh poin kesanggupan berikut:
                </legend>

                <label
                  className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border bg-white p-3.5 transition-colors hover:bg-[#FAF9F7] ${
                    step2Submitted && !check1 ? 'border-rose-300' : 'border-[#D8D4CC]'
                  }`}
                >
                  <Checkbox
                    ref={check1Ref}
                    checked={check1}
                    onCheckedChange={(v) => {
                      setCheck1(v === true)
                      if (stepError) setStepError(null)
                    }}
                    className="mt-0.5"
                  />
                  <span className="text-sm leading-[1.55] text-[#1A1A18] text-pretty">
                    Saya adalah orang tua/wali sah dari siswa di atas dan memastikan seluruh data identitas tersebut benar.
                  </span>
                </label>

                <label
                  className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                    step2Submitted && !check2
                      ? 'border-rose-300 bg-amber-50/70'
                      : 'border-amber-200 bg-amber-50/60 hover:bg-amber-50'
                  }`}
                >
                  <Checkbox
                    checked={check2}
                    onCheckedChange={(v) => {
                      setCheck2(v === true)
                      if (stepError) setStepError(null)
                    }}
                    className="mt-0.5"
                  />
                  <span className="text-sm leading-[1.55] text-amber-950 text-pretty">
                    {decision === 'mengikuti'
                      ? `Saya menyanggupi bahwa apabila anak saya diterima di PTN dan Program Studi pilihan pada seleksi SNBP tahun ${config.tahun_snbp}, kami sanggup melakukan daftar ulang dan tidak akan mengundurkan diri dengan alasan apapun.`
                      : `Saya memahami bahwa dengan memilih Tidak Mengikuti SNBP ${config.tahun_snbp}, hak kuota eligible anak saya dilepaskan dan madrasah berhak menunjuk siswa lain sebagai pengganti.`}
                  </span>
                </label>

                <label
                  className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border bg-white p-3.5 transition-colors hover:bg-[#FAF9F7] ${
                    step2Submitted && !check3 ? 'border-rose-300' : 'border-[#D8D4CC]'
                  }`}
                >
                  <Checkbox
                    checked={check3}
                    onCheckedChange={(v) => {
                      setCheck3(v === true)
                      if (stepError) setStepError(null)
                    }}
                    className="mt-0.5"
                  />
                  <span className="text-sm leading-[1.55] text-[#1A1A18] text-pretty">
                    Pernyataan ini saya buat dalam keadaan sadar dan tanpa ada paksaan dari pihak mana pun.
                  </span>
                </label>
              </fieldset>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="text-sm font-bold text-[#1A1A18] outline-none"
              >
                Konfirmasi Akhir Pernyataan Resmi
              </h3>

              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  decision === 'mengikuti'
                    ? 'border-[#BFD7C8] bg-[#EEF7F1]/70'
                    : 'border-rose-200 bg-rose-50/80'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B63]">
                  Ringkasan Keputusan Final
                </p>
                <p
                  className={`text-sm font-bold ${
                    decision === 'mengikuti' ? 'text-[#246142]' : 'text-rose-800'
                  }`}
                >
                  {decision === 'mengikuti'
                    ? `Mengikuti Seleksi SNBP ${config.tahun_snbp}`
                    : `Tidak Mengikuti Seleksi SNBP ${config.tahun_snbp}`}
                </p>
                <p className="max-w-[60ch] text-sm leading-[1.6] text-[#1A1A18] text-pretty">
                  Setelah dikirim, pernyataan akan <strong>dikunci</strong> beserta catatan waktu dan dapat diunduh sebagai Surat Pernyataan PDF untuk diserahkan ke{' '}
                  <strong>{config.tujuan_pengumpulan}</strong> paling lambat{' '}
                  <strong>{config.batas_konfirmasi_label}</strong>.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="snbp-final-keyword" className="block text-xs font-semibold text-[#1A1A18]">
                  Konfirmasi Kata Kunci <span aria-hidden="true" className="text-[#C2522D]">*</span>
                </label>
                <p id="snbp-keyword-hint" className="text-xs leading-[1.5] text-[#6B6B63]">
                  Ketik kata kunci{' '}
                  <span className="rounded bg-[#F2F0EC] px-1.5 py-0.5 font-mono font-bold text-[#C2522D]">
                    {expectedKeyword}
                  </span>{' '}
                  di kolom berikut untuk mengunci keputusan Anda.
                </p>
                <input
                  ref={keywordRef}
                  id="snbp-final-keyword"
                  name="confirmKeyword"
                  type="text"
                  required
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="done"
                  aria-invalid={keywordErr ? 'true' : 'false'}
                  aria-describedby={
                    keywordErr ? 'snbp-keyword-hint snbp-keyword-error' : 'snbp-keyword-hint'
                  }
                  value={confirmKeyword}
                  onChange={(e) => {
                    setConfirmKeyword(e.target.value)
                    if (stepError) setStepError(null)
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirmKeyword: true }))}
                  placeholder={expectedKeyword}
                  className="snbp-field-input min-h-12 w-full rounded-lg border border-[#D8D4CC] bg-white px-3 font-mono text-base font-bold uppercase tracking-wider text-[#1A1A18] outline-none transition-colors focus-visible:border-[#C2522D] focus-visible:ring-2 focus-visible:ring-[#C2522D]/20"
                />
                {typedMatches ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#246142]">
                    <CheckCircle2 weight="fill" aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    Kata kunci sesuai
                  </p>
                ) : keywordErr ? (
                  <p id="snbp-keyword-error" className="text-xs font-medium text-rose-700">
                    {keywordErr}
                  </p>
                ) : null}
              </div>
            </div>
          )}

          {stepError && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span className="leading-[1.5] text-pretty">{stepError}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECE8E0] bg-[#FAF9F7] px-5 py-4">
          {step > 1 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => moveToStep(step === 3 ? 2 : 1)}
              className="min-h-11 rounded-lg border border-[#D8D4CC] bg-white px-4 text-sm font-semibold whitespace-nowrap text-[#1A1A18] transition-colors hover:bg-[#F2F0EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A18] focus-visible:ring-offset-2 disabled:opacity-50"
            >
              Kembali
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-lg border border-[#D8D4CC] bg-white px-4 text-sm font-semibold whitespace-nowrap text-[#1A1A18] transition-colors hover:bg-[#F2F0EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A18] focus-visible:ring-offset-2"
            >
              Batal
            </button>
          )}

          {step === 1 && (
            <button
              type="submit"
              className="min-h-11 rounded-lg bg-[#C2522D] px-5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#A94426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] focus-visible:ring-offset-2"
            >
              Lanjut ke Pernyataan
            </button>
          )}

          {step === 2 && (
            <button
              type="submit"
              className="min-h-11 rounded-lg bg-[#C2522D] px-5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#A94426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] focus-visible:ring-offset-2"
            >
              Lanjut ke Konfirmasi
            </button>
          )}

          {step === 3 && (
            <button
              type="submit"
              disabled={submitting}
              className={`min-h-11 inline-flex items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold whitespace-nowrap text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                decision === 'mengikuti'
                  ? 'bg-[#246142] hover:bg-[#1D4E35] focus-visible:ring-[#246142]'
                  : 'bg-rose-700 hover:bg-rose-800 focus-visible:ring-rose-700'
              }`}
            >
              {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {submitting ? 'Menyimpan...' : 'Kirim Pernyataan Resmi'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

export function PortalSnbpSection({
  snbpSummary,
  profil,
  kelasLabel,
}: {
  snbpSummary: ParentSnbpPortalSummary
  profil: { nama_lengkap?: string; nisn?: string }
  kelasLabel: string
}) {
  const { config, isEligible, entry, bkContacts } = snbpSummary
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogSession, setDialogSession] = useState(0)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [downloadErr, setDownloadErr] = useState<string | null>(null)

  const validBkContacts = getValidBkContacts(bkContacts)

  const handleDownloadStatement = async () => {
    setDownloadingPdf(true)
    setDownloadErr(null)
    try {
      await openSnbpPdfOrPrintFallback(
        '/api/pdf/snbp-pernyataan',
        `Surat_Pernyataan_SNBP_${config.tahun_snbp}_${String(profil.nama_lengkap || 'siswa').replace(/\s+/g, '_')}.pdf`
      )
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : 'Gagal mengunduh Surat Pernyataan.')
    } finally {
      setDownloadingPdf(false)
    }
  }

  // Siswa kelas 12 yang belum masuk kuota tahap 30%
  if (!isEligible || !entry) {
    return (
      <StandardCard className="snbp-portal-card order-2 overflow-hidden p-0">
        <div className="border-b border-[#ECE8E0] bg-white px-5 pt-5 pb-4">
          <div className="snbp-card-header">
            <div className="flex min-w-0 items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#F2F0EC] text-[#6B6B63]">
                <Medal aria-hidden="true" className="h-5 w-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-base font-bold leading-[1.35] tracking-[-0.01em] text-[#1A1A18] text-balance">
                  Pengumuman Eligible SNBP {config.tahun_snbp}
                </h2>
                <p className="text-[0.8125rem] leading-[1.45] text-[#6B6B63] text-pretty">
                  Kuota sementara {config.kuota_persen}% dari {config.kuota_penuh_persen}% · Sebelum nilai TKA
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 self-start items-center whitespace-nowrap rounded-full border border-[#D8D4CC] bg-[#FAF9F7] px-3 py-1 text-xs font-semibold text-[#6B6B63]">
              Belum masuk tahap 1
            </span>
          </div>
        </div>

        <div className="px-5 py-4">
          <p className="max-w-[62ch] text-sm leading-[1.6] text-[#4B4B45] text-pretty">
            Pada tahap sementara ini (kuota <strong>{config.kuota_persen}%</strong> dari total kuota{' '}
            <strong>{config.kuota_penuh_persen}%</strong> berdasarkan nilai rapor semester 1–5 sebelum nilai TKA diterbitkan), Ananda{' '}
            <strong>{profil.nama_lengkap || 'Siswa'}</strong> belum termasuk dalam daftar sementara. Penetapan kuota penuh{' '}
            <strong>{config.kuota_penuh_persen}%</strong> akan diumumkan kembali setelah nilai TKA resmi diterbitkan.
          </p>
        </div>

        {validBkContacts.length > 0 && (
          <div className="border-t border-[#ECE8E0] bg-[#FAF9F7] px-5 py-3.5">
            <div className="snbp-action-bar">
              <span className="text-xs font-medium text-[#6B6B63]">
                Perlu informasi pemeringkatan lebih lanjut?
              </span>
              <BkContactLinks
                contacts={validBkContacts}
                variant="pill"
                messagePrefix={`Saya orang tua/wali dari ${profil.nama_lengkap || ''} (${kelasLabel}). Mohon informasi terkait pemeringkatan SNBP ${config.tahun_snbp} tahap sementara.`}
              />
            </div>
          </div>
        )}
      </StandardCard>
    )
  }

  const isConfirmed = entry.parent_decision !== 'belum'
  const isAgree = entry.parent_decision === 'mengikuti'
  const subtitle =
    entry.eligibility_source === 'pengganti'
      ? `Peserta Pengganti · Kuota sementara ${config.kuota_persen}% dari ${config.kuota_penuh_persen}%`
      : `Kuota sementara ${config.kuota_persen}% dari ${config.kuota_penuh_persen}% · Sebelum nilai TKA`

  return (
    <StandardCard className="snbp-portal-card order-2 overflow-hidden p-0">
      {/* Header tenang berlatar putih dengan 1 pill status */}
      <div className="border-b border-[#ECE8E0] bg-white px-5 pt-5 pb-4">
        <div className="snbp-card-header">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#EEF7F1] text-[#246142]">
              <Medal weight="fill" aria-hidden="true" className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <h2 className="text-base font-bold leading-[1.35] tracking-[-0.01em] text-[#1A1A18] text-balance">
                Pengumuman Eligible SNBP {config.tahun_snbp}
              </h2>
              <p className="text-[0.8125rem] leading-[1.45] text-[#6B6B63] text-pretty">
                {subtitle}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 self-start items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${
              !isConfirmed
                ? 'border-amber-200/80 bg-amber-50 text-amber-800'
                : isAgree
                  ? 'border-[#BFD7C8] bg-[#EEF7F1] text-[#246142]'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
            }`}
          >
            {!isConfirmed ? (
              <>
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-500" />
                Menunggu konfirmasi
              </>
            ) : isAgree ? (
              <>
                <CheckCircle2 weight="fill" aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                Mengikuti SNBP
              </>
            ) : (
              <>
                <XCircle weight="fill" aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                Tidak mengikuti
              </>
            )}
          </span>
        </div>
      </div>

      {/* Isi utama langsung di atas permukaan putih */}
      <div className="space-y-4 px-5 py-4">
        <div className="space-y-2">
          <p className="max-w-[60ch] text-[0.9375rem] leading-[1.6] text-[#1A1A18] text-pretty">
            Selamat, Ananda <strong>{profil.nama_lengkap}</strong> ({kelasLabel}) ditetapkan sebagai{' '}
            <strong>
              {entry.eligibility_source === 'pengganti'
                ? `Peserta Pengganti Eligible SNBP ${config.tahun_snbp}`
                : `Siswa Eligible SNBP ${config.tahun_snbp}`}
            </strong>
            .
          </p>
          <p className="max-w-[62ch] text-sm leading-[1.6] text-[#6B6B63] text-pretty">
            {config.catatan_pengumuman}
          </p>
        </div>

        {/* Strip ringkasan terstruktur */}
        <dl className="snbp-meta-grid border-t border-[#ECE8E0] pt-4">
          <div>
            <dt className="text-xs font-medium text-[#6B6B63]">Status Kuota</dt>
            <dd className="mt-0.5 text-sm font-semibold text-[#1A1A18] text-pretty">
              {entry.eligibility_source === 'pengganti'
                ? 'Peserta Pengganti'
                : `Eligible Tahap 1 (${config.kuota_persen}%)`}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#6B6B63]">Batas Konfirmasi</dt>
            <dd
              className={`mt-0.5 text-sm font-semibold text-pretty ${
                !isConfirmed ? 'text-[#C2522D]' : 'text-[#1A1A18]'
              }`}
            >
              {config.batas_konfirmasi_label}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#6B6B63]">Penyerahan Berkas</dt>
            <dd className="mt-0.5 text-sm font-semibold text-[#1A1A18] text-pretty">
              {config.tujuan_pengumpulan} (bermaterai Rp10.000)
            </dd>
          </div>
        </dl>

        {/* Strip status terkonfirmasi */}
        {isConfirmed && (
          <div className="space-y-1.5 border-t border-[#ECE8E0] pt-4">
            <p className={`text-sm font-semibold ${isAgree ? 'text-[#246142]' : 'text-rose-700'}`}>
              {isAgree
                ? `Terkonfirmasi mengikuti seleksi SNBP ${config.tahun_snbp}`
                : `Terkonfirmasi tidak mengikuti seleksi SNBP ${config.tahun_snbp}`}
            </p>
            <p className="text-xs text-[#6B6B63]">
              Penandatangan: <strong className="text-[#1A1A18]">{entry.parent_name || '-'}</strong>
              {entry.confirmed_at ? ` · ${formatDateTimeWIB(entry.confirmed_at)} WIB` : ''}
            </p>
            {entry.decline_reason && (
              <p className="max-w-[62ch] text-xs leading-[1.55] text-rose-700 text-pretty">
                Alasan: {entry.decline_reason}
              </p>
            )}
            <p className="max-w-[62ch] text-xs leading-[1.55] text-[#6B6B63] text-pretty">
              Silakan unduh dan cetak surat pernyataan di bawah, bubuhkan tanda tangan dan materai Rp10.000, lalu serahkan ke{' '}
              <strong className="text-[#1A1A18]">{config.tujuan_pengumpulan}</strong> paling lambat{' '}
              <strong className="text-[#1A1A18]">{config.batas_konfirmasi_label}</strong>.
            </p>
          </div>
        )}

        {downloadErr && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
          >
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{downloadErr}</span>
          </div>
        )}
      </div>

      {/* Footer aksi bersih */}
      <div className="border-t border-[#ECE8E0] bg-[#FAF9F7] px-5 py-4">
        <div className="snbp-action-bar">
          <div className="flex flex-wrap items-center gap-3">
            {!isConfirmed ? (
              <button
                type="button"
                onClick={() => {
                  setDialogSession((s) => s + 1)
                  setDialogOpen(true)
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#C2522D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A94426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] focus-visible:ring-offset-2"
              >
                <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />
                Isi Pernyataan &amp; Konfirmasi
              </button>
            ) : (
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadStatement}
                className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#D8D4CC] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1A18] transition-colors hover:bg-[#F5F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#246142] focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {downloadingPdf ? (
                  <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <Download aria-hidden="true" className="h-4 w-4 shrink-0 text-[#246142]" />
                )}
                Unduh Surat Pernyataan (PDF)
              </button>
            )}
          </div>

          <BkContactLinks
            contacts={validBkContacts}
            variant="quiet"
            messagePrefix={`Saya orang tua/wali dari ${profil.nama_lengkap || ''} (${kelasLabel}) terkait pengumuman Eligible SNBP ${config.tahun_snbp}.`}
          />
        </div>
      </div>

      {/* Dialog Konfirmasi Berlapis 3 Tahap */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-h-[90dvh] overflow-y-auto rounded-2xl border-[#D8D4CC] bg-white p-0 sm:max-w-[36rem]">
          <SnbpConfirmDialogBody
            key={dialogSession}
            summary={snbpSummary}
            profil={profil}
            kelasLabel={kelasLabel}
            onClose={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </StandardCard>
  )
}
