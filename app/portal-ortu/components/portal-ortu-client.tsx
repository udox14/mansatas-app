'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  ArrowsClockwise as RefreshCw,
  Bank as Landmark,
  Bell,
  BookOpenText as BookOpenCheck,
  Brain,
  CalendarBlank as CalendarDays,
  CalendarDots as CalendarRange,
  CaretRight as ChevronRight,
  ChatCircle as MessageCircle,
  ChatText as MessageSquareText,
  CheckCircle as CheckCircle2,
  Clock as Clock3,
  DownloadSimple as Download,
  Gear as Settings,
  House,
  IdentificationCard,
  ImageSquare as ImageIcon,
  Megaphone,
  QrCode,
  Question as CircleHelp,
  ShieldWarning as ShieldAlert,
  SignOut as LogOut,
  SpinnerGap as Loader2,
  Student as GraduationCap,
  TrendUp as TrendingUp,
  UploadSimple as UploadCloud,
  Wallet,
  Warning as AlertTriangle,
  WarningOctagon as AlertOctagon,
} from '@phosphor-icons/react'
import { MobileBottomNav } from './mobile-bottom-nav'
import { PortalBiodataSection } from './portal-biodata-section'
import { PortalPsikotesSection } from './portal-psikotes-section'
import { PortalSnbpSection } from './portal-snbp-section'
import { PortalFinanceReminderDialog } from './portal-finance-reminder-dialog'
import { PortalPageHeader, StandardCard } from './portal-ui'
import { PortalTabRetryCard, PortalTabSkeleton } from './portal-tab-skeleton'
import { ScheduleTabs } from './schedule-tabs'
import { AttendanceHelp } from './attendance-help'
import { formatParentCalendarDetail, parentDailyLabel, parentSessionLabel } from '@/lib/parent-attendance-presentation'
import { ChangePasswordForm } from './change-password-form'
import { ParentWhatsAppForm } from './parent-whatsapp-form'
import { SummonResponseForm } from './summon-response-form'
import { PortalTour, type PortalTourStep } from './portal-tour'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
  approveParentTkaSelection,
  archiveReadParentNotifications,
  createParentDsptPaymentSubmission,
  createParentSuggestion,
  getParentAttendanceByAcademicYear,
  getParentDisciplineByAcademicYear,
  getParentDokumentasiTabData,
  getParentJadwalTabData,
  getParentKedisiplinanTabData,
  getParentKehadiranTabData,
  getParentKeuanganTabData,
  getParentNilaiTabData,
  getParentPsikotesTabData,
  getParentSaranTabData,
  getParentSemesterGrades,
  markAllParentNotificationsRead,
  markParentNotificationRead,
  uploadParentPaymentProof,
  submitDisciplineClarification,
} from '../actions'
import { AvatarSiswa } from '@/components/ui/avatar-siswa'
import { Checkbox } from '@/components/ui/checkbox'
import { PARENT_SUGGESTION_CATEGORIES } from '@/lib/parent-suggestions'
import { PushNotificationBanner } from '@/components/shared/PushNotificationBanner'
import { MarkdownViewer } from '@/components/documentation/markdown-viewer'
import { currentTimeWIB, dateInputWIB, formatDateTimeWIB, formatDateWIB } from '@/lib/time'
import { DSPT_REMINDER_EVENT } from '@/lib/dspt-reminder-config'

function rupiah(v: number) {
  return new Intl.NumberFormat('id-ID').format(v || 0)
}

const ATTENDANCE_WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function attendanceMonthKey(date: string | null | undefined) {
  return String(date || '').slice(0, 7)
}

function getLatestAttendanceMonth(detail: any) {
  const latestDay = (detail?.calendarDays || [])
    .map((day: any) => String(day.tanggal || ''))
    .sort()
    .at(-1)
  return attendanceMonthKey(latestDay || detail?.range?.endDate)
}

function attendanceMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split('-').map(Number)
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
    .format(new Date(year, month - 1, 1))
}

function formatDateRangeWIB(start: string | null | undefined, end: string | null | undefined) {
  if (!start && !end) return '-'
  if (!start) return formatDateWIB(end)
  if (!end || start === end) return formatDateWIB(start)
  const startMatch = String(start).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const endMatch = String(end).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (startMatch && endMatch) {
    const [, startYear, startMonth, startDay] = startMatch
    const [, endYear, endMonth] = endMatch
    if (startYear === endYear && startMonth === endMonth) {
      return `${Number(startDay)}–${formatDateWIB(end)}`
    }
    if (startYear === endYear) {
      return `${formatDateWIB(start, { day: 'numeric', month: 'long' })}–${formatDateWIB(end)}`
    }
  }
  return `${formatDateWIB(start)}–${formatDateWIB(end)}`
}

function parentWaNumber(raw: string | null | undefined) {
  let value = String(raw || '').replace(/\D/g, '')
  if (value.startsWith('0')) value = `62${value.slice(1)}`
  if (value.startsWith('8')) value = `62${value}`
  return value
}

function categoryLabel(value: string | null | undefined) {
  const labels: Record<string, string> = {
    KULIAH: 'Kuliah / Melanjutkan Pendidikan',
    BEKERJA: 'Bekerja',
    WIRAUSAHA: 'Wirausaha',
    TNI_POLRI: 'TNI / Polri',
    MENIKAH: 'Menikah',
    PESANTREN: 'Pesantren',
    KURSUS_PELATIHAN: 'Kursus / Pelatihan',
    BELUM_MENENTUKAN: 'Belum Menentukan',
    LAINNYA: 'Lainnya',
  }
  return labels[String(value || '')] || String(value || '-').replaceAll('_', ' ')
}

type SemesterGrade = { mapel: string; nilai: number }
type SemesterDetailState = {
  loading?: boolean
  error?: string
  average?: number | null
  grades?: SemesterGrade[]
}

async function compressPaymentProofImage(file: File, targetKb = 80): Promise<File> {
  const imageUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = imageUrl
    })
    const maxSide = 1280
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas tidak tersedia')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    let quality = 0.82
    let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    while (blob && blob.size > targetKb * 1024 && quality > 0.42) {
      quality -= 0.08
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    }
    if (!blob) throw new Error('Gagal memproses gambar')
    return new File([blob], 'bukti-pembayaran.webp', { type: 'image/webp' })
  } finally {
    URL.revokeObjectURL(imageUrl)
  }
}

const LAZY_PORTAL_TABS = new Set([
  'jadwal',
  'kehadiran',
  'kedisiplinan',
  'nilai',
  'psikotes',
  'keuangan',
  'saran',
  'dokumentasi',
])

export function PortalOrtuClient({ data }: { data: any }) {
  const router = useRouter()
  const [isRefreshing, startRefreshTransition] = useTransition()
  const [activeTab, setActiveTab] = useState(data.initialPortalTab || 'beranda')
  const hasAllDataLegacy = !Array.isArray(data.loadedTabs)
  const [loadedTabs, setLoadedTabs] = useState<Record<string, boolean>>(() => {
    if (hasAllDataLegacy) {
      return Object.fromEntries(Array.from(LAZY_PORTAL_TABS).map(tab => [tab, true]))
    }
    const map: Record<string, boolean> = {}
    for (const tab of data.loadedTabs) map[tab] = true
    return map
  })
  const loadedTabsRef = useRef<Record<string, boolean>>(loadedTabs)
  const [loadingTabs, setLoadingTabs] = useState<Record<string, boolean>>({})
  const [tabErrors, setTabErrors] = useState<Record<string, string>>({})
  const inFlightTabsRef = useRef<Record<string, Promise<void> | undefined>>({})
  const isFirstDataSyncRef = useRef(true)

  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentStep, setPaymentStep] = useState<1 | 2 | 3>(1)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'transfer'>('qris')
  const [selectedBankId, setSelectedBankId] = useState('')
  const [copyAccountMessage, setCopyAccountMessage] = useState('')
  const [currentSubmissionId, setCurrentSubmissionId] = useState('')
  const [paymentSubmitting, setPaymentSubmitting] = useState(false)
  const [paymentMessage, setPaymentMessage] = useState('')
  const [proofPreviewUrl, setProofPreviewUrl] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [expandedSemester, setExpandedSemester] = useState<number | null>(null)
  const [semesterDetails, setSemesterDetails] = useState<Record<number, SemesterDetailState>>({})
  const [suggestionCategory, setSuggestionCategory] = useState('')
  const [suggestionTitle, setSuggestionTitle] = useState('')
  const [suggestionMessage, setSuggestionMessage] = useState('')
  const [suggestionSubmitting, setSuggestionSubmitting] = useState(false)
  const [suggestionFeedback, setSuggestionFeedback] = useState('')
  const [tourOpen, setTourOpen] = useState(false)
  const [selectedDocId, setSelectedDocId] = useState('')
  const [jadwalState, setJadwalState] = useState<any>(() => data.jadwalObject || {})
  const [todayAttendanceState, setTodayAttendanceState] = useState<any>(() => data.todayAttendance ?? null)
  const [attendanceYearsState, setAttendanceYearsState] = useState<any[]>(() => data.attendanceYears || [])
  const [selectedAttendanceYearId, setSelectedAttendanceYearId] = useState(data.attendanceInitial?.tahunAjaran?.id || '')
  const [attendanceDetail, setAttendanceDetail] = useState<any>(data.attendanceInitial || null)
  const [attendanceMonth, setAttendanceMonth] = useState(() => getLatestAttendanceMonth(data.attendanceInitial))
  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string | null>(null)
  const [attendanceLoading, setAttendanceLoading] = useState(false)
  const [selectedDisciplineYearId, setSelectedDisciplineYearId] = useState(data.disciplineInitial?.tahunAjaran?.id || '')
  const [disciplineDetail, setDisciplineDetail] = useState<any>(data.disciplineInitial || null)
  const [disciplineLoading, setDisciplineLoading] = useState(false)
  const [nilaiState, setNilaiState] = useState<{ semesters: any[]; semesterAvg: number | null }>(() => ({
    semesters: data.semesters || [],
    semesterAvg: data.semesterAvg ?? null,
  }))
  const [psikotesState, setPsikotesState] = useState<any>(() => data.psikotesData ?? null)
  const [keuanganState, setKeuanganState] = useState<any>(() =>
    hasAllDataLegacy || data.loadedTabs?.includes('keuangan')
      ? {
          dsptTarget: data.dsptTarget,
          dsptBayar: data.dsptBayar,
          dsptDiskon: data.dsptDiskon,
          dsptSisa: data.dsptSisa,
          dsptStatus: data.dsptStatus,
          dsptIsInput: data.dsptIsInput,
          dsptIsLunas: data.dsptIsLunas,
          dsptNeedsInput: data.dsptNeedsInput,
          sppNominal: data.sppNominal,
          sppBayar: data.sppBayar,
          sppSisa: data.sppSisa,
          pendingConfirmationTotal: data.pendingConfirmationTotal,
          paymentSubmissions: data.paymentSubmissions,
          transaksiTerbaru: data.transaksiTerbaru,
          komitePaymentSettings: data.komitePaymentSettings,
        }
      : null,
  )
  const [saranState, setSaranState] = useState<any>(() => data.parentSuggestions || { results: [] })
  const [docsState, setDocsState] = useState<any[]>(() => data.documentationArticles || [])
  const [clarificationRecordId, setClarificationRecordId] = useState('')
  const [clarificationMessage, setClarificationMessage] = useState('')
  const [clarificationBusy, setClarificationBusy] = useState(false)
  const [clarificationFeedback, setClarificationFeedback] = useState('')
  const [notificationBusy, setNotificationBusy] = useState(false)
  const [locallyReadNotifications, setLocallyReadNotifications] = useState<Set<string>>(new Set())
  const [locallyArchivedNotifications, setLocallyArchivedNotifications] = useState<Set<string>>(new Set())
  const [tkaReviewOpen, setTkaReviewOpen] = useState(false)
  const [tkaFinalOpen, setTkaFinalOpen] = useState(false)
  const [tkaStatementChecked, setTkaStatementChecked] = useState(false)
  const [tkaApprovalBusy, setTkaApprovalBusy] = useState(false)
  const [tkaApprovalFeedback, setTkaApprovalFeedback] = useState('')
  const [tkaApprovalError, setTkaApprovalError] = useState(false)
  const [tkaExpanded, setTkaExpanded] = useState(false)

  const {
    profil,
    kelasLabel,
    waliKelasRow,
    waUrl,
    pengumumanRows,
    weeklyAttendanceSummary,
    weekRange,
    disciplineSummary,
    disciplineSettings,
    notifications,
    summons,
    notes,
    tkaSummary,
  } = data

  const attendanceYears = attendanceYearsState
  const { semesters, semesterAvg } = nilaiState
  const jadwalObject = jadwalState
  const todayAttendance = todayAttendanceState ?? data.todayAttendance
  const psikotesData = psikotesState
  const parentSuggestions = saranState
  const documentationArticles = docsState
  const dsptTarget = keuanganState?.dsptTarget ?? data.dsptTarget
  const dsptBayar = keuanganState?.dsptBayar ?? data.dsptBayar
  const dsptDiskon = keuanganState?.dsptDiskon ?? data.dsptDiskon
  const dsptSisa = keuanganState?.dsptSisa ?? data.dsptSisa
  const dsptStatus = keuanganState?.dsptStatus ?? data.dsptStatus
  const dsptIsInput = keuanganState?.dsptIsInput ?? data.dsptIsInput
  const dsptIsLunas = keuanganState?.dsptIsLunas ?? data.dsptIsLunas
  const dsptNeedsInput = keuanganState?.dsptNeedsInput ?? data.dsptNeedsInput
  const sppNominal = keuanganState?.sppNominal ?? data.sppNominal
  const sppBayar = keuanganState?.sppBayar ?? data.sppBayar
  const sppSisa = keuanganState?.sppSisa ?? data.sppSisa
  const paymentSubmissions = keuanganState?.paymentSubmissions ?? data.paymentSubmissions
  const komitePaymentSettings = keuanganState?.komitePaymentSettings ?? data.komitePaymentSettings
  const transaksiTerbaru = keuanganState?.transaksiTerbaru ?? data.transaksiTerbaru

  const initialLetter = String(profil.nama_lengkap || 'S').slice(0, 1)
  const paymentAmountNumber = Number(paymentAmount || 0)
  const isPaymentAmountValid = paymentAmountNumber > 0
  const isPaymentOverSisa = paymentAmountNumber > Number(dsptSisa || 0)
  const paymentTargetAfterOverpay = Math.max(
    Number(dsptTarget || 0),
    Number(dsptBayar || 0) + paymentAmountNumber + Number(dsptDiskon || 0),
  )
  const komiteWaNumber = komitePaymentSettings?.whatsapp || '6282215860650'
  const activePaymentAccounts = (komitePaymentSettings?.accounts || []).filter((account: any) => account?.isActive !== false)
  const qrisEnabled = komitePaymentSettings?.qrisEnabled === true
  const komiteQrisUrl = komitePaymentSettings?.qrisUrl || ''
  const hasQrisMethod = qrisEnabled && Boolean(komiteQrisUrl)
  const hasTransferMethod = activePaymentAccounts.length > 0
  const visibleNotifications = (notifications.results || []).filter((notification: any) => !locallyArchivedNotifications.has(notification.id))
  const unreadNotificationCount = visibleNotifications.filter((notification: any) => !notification.is_read && !locallyReadNotifications.has(notification.id)).length
  const getDefaultPaymentMethod = (): 'qris' | 'transfer' => hasQrisMethod ? 'qris' : 'transfer'

  const resetPaymentWizard = () => {
    setPaymentStep(1)
    setPaymentAmount('')
    setSelectedBankId('')
    setCopyAccountMessage('')
    setPaymentMethod(getDefaultPaymentMethod())
    setCurrentSubmissionId('')
    setPaymentSubmitting(false)
    setPaymentMessage('')
    setProofFile(null)
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
    setProofPreviewUrl('')
  }

  const buildWaUrl = (message: string) => `https://wa.me/${komiteWaNumber}?text=${encodeURIComponent(message)}`

  const sppWaUrl = buildWaUrl([
    "Assalamu'alaikum Pak Dindin Solahudin.",
    '',
    'Saya orang tua/wali dari:',
    `Nama siswa: ${profil.nama_lengkap || '-'}`,
    `Kelas: ${kelasLabel}`,
    `NISN: ${profil.nisn || '-'}`,
    '',
    `Saya ingin konsultasi/konfirmasi penyelesaian tunggakan SPP sebesar Rp ${rupiah(Number(sppSisa || 0))}.`,
    '',
    'Mohon arahan untuk pembayaran via WhatsApp atau datang langsung ke sekolah.',
    '',
    'Terima kasih.',
  ].join('\n'))
  const quickPaymentAmounts = [
    { label: 'Bayar Sisa', value: Number(dsptSisa || 0) },
    { label: 'Rp 500.000', value: 500000 },
    { label: 'Rp 1.000.000', value: 1000000 },
  ].filter((item) => item.value > 0 && item.value <= Number(dsptSisa || 0))
  const disciplineEnabled = Boolean(disciplineSettings?.enabled)
  const needsDisciplineAttention = disciplineEnabled && Boolean(disciplineSummary?.needsFollowUp)
  const disciplineLevelLabel = disciplineSummary?.levelLabel || 'Baik'
  const suggestionRows = parentSuggestions?.results || []
  const docsRows = documentationArticles || []
  const selectedDoc = docsRows.find((article: any) => article.id === selectedDocId) || docsRows[0]
  const hasDsptBill = Boolean(dsptIsInput) && Number(dsptSisa || 0) > 0
  const dsptRemaining = hasDsptBill ? Number(dsptSisa || 0) : 0
  const sppRemaining = Number(sppSisa || 0) > 0 ? Number(sppSisa || 0) : 0
  const totalSisaTagihan = dsptRemaining + sppRemaining
  const pendingConfirmationTotal = keuanganState?.pendingConfirmationTotal !== undefined
    ? Number(keuanganState.pendingConfirmationTotal || 0)
    : data.pendingConfirmationTotal !== undefined
      ? Number(data.pendingConfirmationTotal || 0)
      : (paymentSubmissions?.results || [])
          .filter((s: any) => s.status === 'menunggu_konfirmasi')
          .reduce((sum: number, s: any) => sum + Number(s.jumlah || 0), 0)

  const loadTabData = useCallback(async (tabId: string, force = false) => {
    if (!LAZY_PORTAL_TABS.has(tabId)) return
    if (tabId === 'kedisiplinan' && !disciplineEnabled) return
    if (!force && loadedTabsRef.current[tabId]) return
    if (!force && inFlightTabsRef.current[tabId]) return inFlightTabsRef.current[tabId]

    setLoadingTabs(prev => ({ ...prev, [tabId]: true }))
    setTabErrors(prev => {
      if (!prev[tabId]) return prev
      const next = { ...prev }
      delete next[tabId]
      return next
    })

    const task = (async () => {
      try {
        if (tabId === 'jadwal') {
          const res = await getParentJadwalTabData()
          setJadwalState(res.jadwalObject || {})
          if (res.todayAttendance !== undefined) setTodayAttendanceState(res.todayAttendance)
        } else if (tabId === 'kehadiran') {
          const res = await getParentKehadiranTabData()
          setAttendanceYearsState(res.attendanceYears || [])
          setAttendanceDetail(res.attendanceInitial || null)
          setAttendanceMonth(getLatestAttendanceMonth(res.attendanceInitial))
          if (res.attendanceInitial?.tahunAjaran?.id) {
            setSelectedAttendanceYearId(res.attendanceInitial.tahunAjaran.id)
          }
        } else if (tabId === 'kedisiplinan') {
          const res = await getParentKedisiplinanTabData()
          if ('error' in res && res.error) throw new Error(res.error)
          setAttendanceYearsState(prev => (res.attendanceYears?.length ? res.attendanceYears : prev))
          setDisciplineDetail(res.disciplineInitial || null)
          if (res.disciplineInitial?.tahunAjaran?.id) {
            setSelectedDisciplineYearId(res.disciplineInitial.tahunAjaran.id)
          }
        } else if (tabId === 'nilai') {
          const res = await getParentNilaiTabData()
          setNilaiState({ semesters: res.semesters || [], semesterAvg: res.semesterAvg ?? null })
        } else if (tabId === 'psikotes') {
          const res = await getParentPsikotesTabData()
          setPsikotesState(res.psikotesData ?? null)
        } else if (tabId === 'keuangan') {
          const res = await getParentKeuanganTabData()
          setKeuanganState(res)
        } else if (tabId === 'saran') {
          const res = await getParentSaranTabData()
          setSaranState(res.parentSuggestions || { results: [] })
        } else if (tabId === 'dokumentasi') {
          const res = await getParentDokumentasiTabData()
          setDocsState(res.documentationArticles || [])
        }
        loadedTabsRef.current[tabId] = true
        setLoadedTabs(prev => ({ ...prev, [tabId]: true }))
      } catch {
        setTabErrors(prev => ({ ...prev, [tabId]: 'Gagal memuat data bagian ini.' }))
      } finally {
        delete inFlightTabsRef.current[tabId]
        setLoadingTabs(prev => ({ ...prev, [tabId]: false }))
      }
    })()

    inFlightTabsRef.current[tabId] = task
    return task
  }, [disciplineEnabled])

  const prefetchTab = useCallback((tabId: string) => {
    if (!LAZY_PORTAL_TABS.has(tabId)) return
    void loadTabData(tabId)
  }, [loadTabData])

  const isTabReady = (tabId: string) => Boolean(loadedTabs[tabId]) && !loadingTabs[tabId]
  const [financeReminderOpen, setFinanceReminderOpen] = useState(
    () => totalSisaTagihan > 0 && (data.initialPortalTab || 'beranda') !== 'keuangan'
  )
  const currentHour = currentTimeWIB().hours
  const greeting = currentHour < 4
    ? 'Selamat malam'
    : currentHour < 11
      ? 'Selamat pagi'
      : currentHour < 15
        ? 'Selamat siang'
        : currentHour < 18
          ? 'Selamat sore'
          : 'Selamat malam'
  const baseTourSteps: Record<string, PortalTourStep[]> = {
    beranda: [
      { target: 'beranda-profile', title: 'Profil siswa', description: 'Bagian ini menampilkan identitas anak, kelas, NISN, serta tombol cepat untuk membuka biodata lengkap siswa.' },
      { target: 'beranda-wali', title: 'Kontak wali kelas', description: 'Gunakan tombol WhatsApp di kartu ini untuk menghubungi wali kelas jika perlu koordinasi cepat.' },
      { target: 'beranda-stats', title: 'Ringkasan cepat', description: 'Angka-angka ini memberi gambaran singkat tentang kehadiran dan status pendampingan anak.' },
      { target: 'beranda-tka', title: 'Pilihan TKA', description: 'Untuk siswa kelas 12, bagian ini menampilkan pilihan TKA dan pendidikan lanjutan yang dapat ditinjau serta disetujui orang tua.' },
      ...(totalSisaTagihan > 0 ? [{ target: 'beranda-keuangan', title: 'Informasi keuangan', description: 'Menampilkan ringkasan sisa administrasi keuangan anak. Ketuk kartu ini untuk langsung membuka menu Keuangan.' }] : []),
      { target: 'beranda-notifications', title: 'Pusat notifikasi', description: 'Buka seluruh pemberitahuan dan pemanggilan sekolah dari satu halaman yang lebih rapi.' },
      { target: 'beranda-announcements', title: 'Pengumuman sekolah', description: 'Pengumuman resmi yang ditujukan untuk orang tua dapat dibuka dari daftar ini.' },
    ],
    biodata: [
      { target: 'biodata-summary', title: 'Ringkasan identitas', description: 'Menampilkan foto, nama lengkap, kelas, NISN, dan status aktif siswa.' },
      { target: 'biodata-personal', title: 'Data pribadi', description: 'Berisi data kependudukan dan riwayat masuk madrasah siswa secara lengkap.' },
      { target: 'biodata-domisili', title: 'Domisili & alamat', description: 'Menampilkan status tempat tinggal (pesantren atau non-pesantren) dan alamat lengkap.' },
      { target: 'biodata-orangtua', title: 'Data keluarga & orang tua', description: 'Berisi nomor KK serta biodata ayah dan ibu yang tercatat di sekolah.' },
    ],
    psikotes: [
      { target: 'psikotes-summary', title: 'Ringkasan psikotes', description: 'Menampilkan skor IQ (CFIT), tipe kepribadian MBTI, gaya belajar, dan rekomendasi jurusan.' },
      { target: 'psikotes-charts', title: 'Profil bakat & minat', description: 'Grafik radar dan daftar skor menampilkan kekuatan bakat serta ketertarikan bidang anak.' },
      { target: 'psikotes-kamus', title: 'Kamus istilah', description: 'Buka bagian ini untuk membaca arti kode dan istilah psikotes dengan bahasa sederhana.' },
    ],
    jadwal: [
      { target: 'jadwal-header', title: 'Jadwal pelajaran', description: 'Lihat catatan anak pada setiap sesi. Catatan sesi berbeda dengan hasil kehadiran harian.' },
      ...(data.todayAttendance ? [{ target: 'jadwal-daily-summary', title: 'Hasil harian', description: 'Rekap masih sementara sampai pelajaran selesai. Koreksi wali kelas berlaku untuk hasil harian; catatan sesi tetap dapat dilihat.' }] : []),
      { target: 'jadwal-day-tabs', title: 'Pilih hari', description: 'Gunakan tab hari untuk berpindah dari Senin sampai Sabtu. Titik biru menandai hari ini.' },
      { target: 'jadwal-list', title: 'Daftar jam pelajaran', description: 'Setiap baris menampilkan jam, mata pelajaran, guru, dan status absensi bila sudah diinput.' },
    ],
    kehadiran: [
      { target: 'kehadiran-help', title: 'Cara membaca kehadiran', description: 'Buka penjelasan cara menghitung kehadiran harian dan membaca izin resmi.' },
      { target: 'kehadiran-summary', title: 'Ringkasan kehadiran', description: 'Angka ini menghitung hari dengan hasil kehadiran setelah pelajaran selesai. Hari yang belum berdata tidak dianggap Hadir atau Alfa.' },
      { target: 'kehadiran-calendar', title: 'Kalender kehadiran', description: 'Pilih tanggal untuk melihat hasil harian dan catatan setiap sesi. Satu catatan Alfa dapat membuat hasil harian Alfa.' },
      { target: 'kehadiran-details', title: 'Rincian tanggal', description: 'Lihat alasan hasil harian, jam yang belum diisi, izin resmi, serta koreksi wali kelas bila ada.' },
    ],
    kedisiplinan: [
      { target: 'discipline-summary', title: 'Ringkasan kedisiplinan', description: 'Lihat poin tahun ajaran terpilih, poin kumulatif, dan level pendampingan anak.' },
      { target: 'discipline-year', title: 'Filter tahun ajaran', description: 'Pilih tahun ajaran untuk melihat catatan pada periode tersebut.' },
      { target: 'discipline-records', title: 'Riwayat resmi', description: 'Daftar ini hanya menampilkan catatan kedisiplinan yang sudah dipublikasikan sekolah.' },
    ],
    nilai: [
      { target: 'nilai-average', title: 'Rata-rata akademik', description: 'Bagian ini menampilkan rata-rata nilai keseluruhan yang sudah tersedia di portal.' },
      { target: 'nilai-semesters', title: 'Nilai per semester', description: 'Ketuk semester yang memiliki nilai untuk membuka rincian nilai mata pelajaran.' },
      { target: 'nilai-detail', title: 'Rincian mata pelajaran', description: 'Setelah semester dibuka, nilai tiap mata pelajaran akan tampil di area rincian ini.' },
    ],
    saran: [
      { target: 'saran-hero', title: 'Kotak saran', description: 'Section ini dipakai untuk menyampaikan masukan atau kebutuhan orang tua kepada sekolah.' },
      { target: 'saran-form', title: 'Form saran', description: 'Pilih kategori, isi judul, lalu tuliskan saran secara singkat dan jelas.' },
      { target: 'saran-submit', title: 'Kirim saran', description: 'Tekan tombol ini setelah isi saran lengkap. Status tindak lanjut akan muncul di riwayat.' },
      { target: 'saran-history', title: 'Riwayat saran', description: 'Pantau saran yang pernah dikirim beserta statusnya: baru, dibaca, diproses, atau selesai.' },
    ],
    dokumentasi: [
      { target: 'docs-list', title: 'Daftar dokumentasi', description: 'Pilih topik bantuan yang ingin dibaca dari daftar dokumentasi portal orang tua.' },
      { target: 'docs-content', title: 'Isi panduan', description: 'Panduan berisi langkah penggunaan, catatan penting, dan tips agar fitur portal lebih mudah dipakai.' },
    ],
    account: [
      { target: 'account-contact', title: 'Nomor WhatsApp', description: 'Perbarui nomor WhatsApp yang dapat dipakai sekolah untuk menghubungi orang tua atau wali.' },
      { target: 'account-security', title: 'Keamanan akun', description: 'Ganti password portal secara berkala untuk menjaga kerahasiaan data anak.' },
    ],
    notifications: [
      { target: 'notifications-actions', title: 'Kelola notifikasi', description: 'Tandai semua pemberitahuan sebagai dibaca atau kosongkan pemberitahuan yang sudah dibaca.' },
      { target: 'notifications-list', title: 'Daftar notifikasi', description: 'Pemberitahuan terbaru tersusun berdasarkan waktu, dengan pemanggilan aktif ditempatkan paling atas.' },
    ],
  }
  const financeTourSteps: PortalTourStep[] = dsptNeedsInput
    ? [
      { target: 'keuangan-dspt-card', title: 'DSPT belum diinput', description: 'Data tagihan DSPT anak belum tersedia dari bendahara komite, sehingga belum bisa dibayar melalui portal ini.' },
      { target: 'keuangan-submissions', title: 'Riwayat pengajuan', description: 'Jika nanti ada pengajuan pembayaran DSPT, status dan bukti pembayaran akan tersimpan di bagian ini.' },
      { target: 'keuangan-receipts', title: 'Kuitansi pembayaran', description: 'Kuitansi baru muncul setelah pembayaran diverifikasi dan dicatat oleh komite.' },
    ]
    : hasDsptBill
      ? [
        { target: 'keuangan-dspt-card', title: 'Sisa tagihan DSPT', description: 'Lihat sisa DSPT, target, dan pembayaran yang sudah tercatat. Jika sudah lunas, statusnya akan berubah menjadi lunas.' },
        { target: 'keuangan-pay-button', title: 'Mulai bayar DSPT', description: 'Tekan Bayar DSPT untuk membuka panduan pembayaran. Tour ini akan ikut menunjukkan langkah di dalam modal.' },
        { target: 'payment-step-amount', title: 'Masukkan nominal', description: 'Isi nominal pembayaran. Boleh membayar sebagian, melunasi sisa, atau membayar lebih besar; jika lebih besar, target DSPT akan disesuaikan setelah bendahara mengonfirmasi.' },
        { target: 'payment-step-method', title: 'Pilih metode pembayaran', description: 'Pilih QRIS atau Transfer sesuai metode yang tersedia dari pengaturan komite.' },
        { target: 'payment-qris', title: 'Bayar via QRIS', description: 'Jika memakai QRIS, ketuk gambar untuk memperbesar atau download QRIS lalu bayar dari aplikasi bank/e-wallet.' },
        { target: 'payment-transfer', title: 'Bayar via transfer', description: 'Jika memakai transfer, gunakan rekening aktif yang tampil di sini dan bayar sesuai nominal yang dimasukkan.' },
        { target: 'payment-paid-button', title: 'Catat pengajuan', description: 'Setelah benar-benar membayar di luar aplikasi, tekan Saya Sudah Bayar agar pengajuan tercatat. Tombol ini tidak otomatis menarik saldo.' },
        { target: 'payment-step-proof', title: 'Upload bukti pembayaran', description: 'Pilih foto atau screenshot bukti pembayaran. Gambar akan dikompres otomatis sebelum dikirim.' },
        { target: 'payment-upload-button', title: 'Kirim bukti', description: 'Tekan Upload Bukti setelah file dipilih. Bukti akan diperiksa bendahara komite sebelum kuitansi diterbitkan.' },
        { target: 'keuangan-submissions', title: 'Cek status pengajuan', description: 'Pantau status pengajuan: belum upload, menunggu konfirmasi, terkonfirmasi, atau ditolak.' },
        { target: 'keuangan-receipts', title: 'Kuitansi dan riwayat', description: 'Jika sudah terkonfirmasi, kuitansi bisa dibuka dari riwayat pembayaran atau kartu pengajuan terkait.' },
      ]
      : [
        { target: 'keuangan-dspt-card', title: 'DSPT sudah lunas', description: 'Kartu DSPT menampilkan status lunas saat tidak ada sisa tagihan yang perlu dibayar.' },
        { target: 'keuangan-submissions', title: 'Riwayat pengajuan', description: 'Bagian ini menyimpan riwayat pengajuan pembayaran dan bukti yang pernah dikirim.' },
        { target: 'keuangan-receipts', title: 'Kuitansi pembayaran', description: 'Pembayaran yang sudah diverifikasi bisa dicek di sini, termasuk tombol untuk membuka kuitansi.' },
      ]
  const activeTourSteps = activeTab === 'keuangan' ? financeTourSteps : (baseTourSteps[activeTab] || [])

  const startPortalTour = () => {
    setFinanceReminderOpen(false)
    if (activeTab === 'keuangan' && hasDsptBill) {
      setPaymentOpen(false)
      resetPaymentWizard()
    }
    setTourOpen(true)
  }

  const closePortalTour = () => {
    setTourOpen(false)
  }

  const changeTab = (id: string) => {
    if (id === 'kedisiplinan' && !disciplineEnabled) return
    if (id === activeTab) return
    setTourOpen(false)
    window.history.pushState({ ...window.history.state, portalOrtuTab: id }, '')
    setActiveTab(id)
    void loadTabData(id)
  }

  const returnToBeranda = () => {
    changeTab('beranda')
  }

  const refreshPortal = () => {
    const nextLoaded: Record<string, boolean> = {}
    for (const key of Object.keys(loadedTabsRef.current)) {
      if (!LAZY_PORTAL_TABS.has(key)) nextLoaded[key] = true
    }
    loadedTabsRef.current = nextLoaded
    setLoadedTabs(nextLoaded)
    startRefreshTransition(() => router.refresh())
    if (LAZY_PORTAL_TABS.has(activeTab)) {
      void loadTabData(activeTab, true)
    }
  }

  useEffect(() => {
    if (isFirstDataSyncRef.current) {
      isFirstDataSyncRef.current = false
      return
    }
    const legacyAll = !Array.isArray(data.loadedTabs)
    const hasTab = (tab: string) => legacyAll || Boolean(data.loadedTabs?.includes(tab))
    setTodayAttendanceState(data.todayAttendance ?? null)
    if (hasTab('jadwal')) {
      setJadwalState(data.jadwalObject || {})
      loadedTabsRef.current.jadwal = true
    }
    if (hasTab('kehadiran')) {
      setAttendanceYearsState(data.attendanceYears || [])
      setAttendanceDetail(data.attendanceInitial || null)
      setAttendanceMonth(getLatestAttendanceMonth(data.attendanceInitial))
      if (data.attendanceInitial?.tahunAjaran?.id) {
        setSelectedAttendanceYearId(data.attendanceInitial.tahunAjaran.id)
      }
      loadedTabsRef.current.kehadiran = true
    }
    if (hasTab('kedisiplinan')) {
      setAttendanceYearsState(prev => (data.attendanceYears?.length ? data.attendanceYears : prev))
      setDisciplineDetail(data.disciplineInitial || null)
      if (data.disciplineInitial?.tahunAjaran?.id) {
        setSelectedDisciplineYearId(data.disciplineInitial.tahunAjaran.id)
      }
      loadedTabsRef.current.kedisiplinan = true
    }
    if (hasTab('nilai')) {
      setNilaiState({ semesters: data.semesters || [], semesterAvg: data.semesterAvg ?? null })
      loadedTabsRef.current.nilai = true
    }
    if (hasTab('psikotes')) {
      setPsikotesState(data.psikotesData ?? null)
      loadedTabsRef.current.psikotes = true
    }
    if (hasTab('keuangan')) {
      setKeuanganState({
        dsptTarget: data.dsptTarget,
        dsptBayar: data.dsptBayar,
        dsptDiskon: data.dsptDiskon,
        dsptSisa: data.dsptSisa,
        dsptStatus: data.dsptStatus,
        dsptIsInput: data.dsptIsInput,
        dsptIsLunas: data.dsptIsLunas,
        dsptNeedsInput: data.dsptNeedsInput,
        sppNominal: data.sppNominal,
        sppBayar: data.sppBayar,
        sppSisa: data.sppSisa,
        pendingConfirmationTotal: data.pendingConfirmationTotal,
        paymentSubmissions: data.paymentSubmissions,
        transaksiTerbaru: data.transaksiTerbaru,
        komitePaymentSettings: data.komitePaymentSettings,
      })
      loadedTabsRef.current.keuangan = true
    }
    if (hasTab('saran')) {
      setSaranState(data.parentSuggestions || { results: [] })
      loadedTabsRef.current.saran = true
    }
    if (hasTab('dokumentasi')) {
      setDocsState(data.documentationArticles || [])
      loadedTabsRef.current.dokumentasi = true
    }
    setLoadedTabs({ ...loadedTabsRef.current })
  }, [data])

  useEffect(() => {
    void loadTabData(activeTab)
  }, [activeTab, loadTabData])

  useEffect(() => {
    window.history.replaceState({ ...window.history.state, portalOrtuTab: data.initialPortalTab || 'beranda' }, '')

    const handlePopState = (event: PopStateEvent) => {
      const tab = event.state?.portalOrtuTab
      if (typeof tab !== 'string') return
      setTourOpen(false)
      setActiveTab(tab)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [data.initialPortalTab])

  useEffect(() => {
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      document.scrollingElement?.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }

    resetScroll()
    const animationFrame = window.requestAnimationFrame(resetScroll)
    const afterTransition = window.setTimeout(resetScroll, 360)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      window.clearTimeout(afterTransition)
    }
  }, [activeTab])

  const handleTourStepChange = (_index: number, step: PortalTourStep) => {
    if (activeTab !== 'keuangan' || !hasDsptBill) return
    if (step.target.startsWith('payment-step-') || step.target.startsWith('payment-qris') || step.target.startsWith('payment-transfer') || step.target === 'payment-paid-button' || step.target === 'payment-upload-button') {
      setPaymentOpen(true)
    }
    if (step.target === 'payment-step-amount') {
      setPaymentStep(1)
    }
    if (step.target === 'payment-step-method' || step.target === 'payment-qris' || step.target === 'payment-transfer' || step.target === 'payment-paid-button') {
      setPaymentStep(2)
    }
    if (step.target === 'payment-qris' && hasQrisMethod) {
      setPaymentMethod('qris')
    }
    if (step.target === 'payment-transfer' && hasTransferMethod) {
      setPaymentMethod('transfer')
    }
    if (step.target === 'payment-step-proof' || step.target === 'payment-upload-button') {
      setPaymentStep(3)
    }
    if (step.target === 'keuangan-submissions' || step.target === 'keuangan-receipts') {
      setPaymentOpen(false)
    }
  }

  const startSubmission = async () => {
    if (!isPaymentAmountValid || paymentSubmitting) return
    if (paymentMethod === 'qris' && !hasQrisMethod) {
      setPaymentMessage('Metode QRIS sedang tidak aktif.')
      return
    }
    if (paymentMethod === 'transfer' && !hasTransferMethod) {
      setPaymentMessage('Metode transfer rekening sedang tidak aktif.')
      return
    }
    const bankAccountId = paymentMethod === 'transfer' ? (selectedBankId || activePaymentAccounts[0]?.id) : undefined
    if (paymentMethod === 'transfer' && !bankAccountId) {
      setPaymentMessage('Pilih bank tujuan transfer dulu.')
      return
    }
    setPaymentSubmitting(true)
    setPaymentMessage('')
    const res = await createParentDsptPaymentSubmission({ amount: paymentAmountNumber, method: paymentMethod, bankAccountId })
    setPaymentSubmitting(false)
    if (res.error || !res.submissionId) {
      setPaymentMessage(res.error || 'Gagal membuat pengajuan pembayaran')
      return
    }
    setCurrentSubmissionId(res.submissionId)
    setPaymentStep(3)
    void loadTabData('keuangan', true)
    router.refresh()
  }

  const handleProofFile = async (file?: File | null) => {
    if (!file) return
    setPaymentMessage('')
    if (!file.type.startsWith('image/')) {
      setPaymentMessage('File bukti harus berupa gambar.')
      return
    }
    try {
      const compressed = await compressPaymentProofImage(file)
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
      setProofFile(compressed)
      setProofPreviewUrl(URL.createObjectURL(compressed))
    } catch {
      setPaymentMessage('Gagal mengompres gambar bukti pembayaran.')
    }
  }

  const submitProof = async () => {
    if (!currentSubmissionId || !proofFile || paymentSubmitting) return
    setPaymentSubmitting(true)
    setPaymentMessage('')
    const fd = new FormData()
    fd.append('submissionId', currentSubmissionId)
    fd.append('bukti', proofFile)
    const res = await uploadParentPaymentProof(fd)
    setPaymentSubmitting(false)
    if (res.error) {
      setPaymentMessage(res.error)
      return
    }
    setPaymentMessage(res.success || 'Bukti pembayaran berhasil diupload')
    void loadTabData('keuangan', true)
    router.refresh()
  }

  const openProofUpload = (submission: any) => {
    setPaymentAmount(String(Number(submission.jumlah || 0)))
    setPaymentMethod(submission.metode_bayar === 'transfer' ? 'transfer' : getDefaultPaymentMethod())
    setCurrentSubmissionId(submission.id)
    setPaymentStep(3)
    setPaymentMessage('')
    setProofFile(null)
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
    setProofPreviewUrl('')
    setPaymentOpen(true)
  }

  const toggleSemesterDetail = async (semesterNumber: number, hasAverage: boolean) => {
    if (!hasAverage) return

    if (expandedSemester === semesterNumber) {
      setExpandedSemester(null)
      return
    }

    setExpandedSemester(semesterNumber)
    if (semesterDetails[semesterNumber]?.grades || semesterDetails[semesterNumber]?.loading) return

    setSemesterDetails(prev => ({
      ...prev,
      [semesterNumber]: { loading: true },
    }))

    try {
      const result = await getParentSemesterGrades(semesterNumber)
      if ('error' in result && result.error) {
        setSemesterDetails(prev => ({
          ...prev,
          [semesterNumber]: { loading: false, error: result.error },
        }))
        return
      }

      setSemesterDetails(prev => ({
        ...prev,
        [semesterNumber]: {
          loading: false,
          average: result.average,
          grades: result.grades || [],
        },
      }))
    } catch {
      setSemesterDetails(prev => ({
        ...prev,
        [semesterNumber]: { loading: false, error: 'Gagal memuat nilai semester.' },
      }))
    }
  }

  const continueToPayment = () => {
    const nextMethod = paymentMethod === 'qris' && hasQrisMethod
      ? 'qris'
      : paymentMethod === 'transfer' && hasTransferMethod
        ? 'transfer'
        : getDefaultPaymentMethod()
    setPaymentMethod(nextMethod)
    setPaymentStep(2)
  }

  const submitSuggestion = async () => {
    if (suggestionSubmitting) return
    setSuggestionFeedback('')
    setSuggestionSubmitting(true)
    const res = await createParentSuggestion({
      category: suggestionCategory,
      title: suggestionTitle,
      message: suggestionMessage,
    })
    setSuggestionSubmitting(false)
    if (res.error) {
      setSuggestionFeedback(res.error)
      return
    }
    setSuggestionCategory('')
    setSuggestionTitle('')
    setSuggestionMessage('')
    setSuggestionFeedback(res.success || 'Terima kasih, saran Bapak/Ibu sudah kami terima.')
    void loadTabData('saran', true)
    router.refresh()
  }

  const changeAttendanceYear = async (tahunAjaranId: string) => {
    setSelectedAttendanceYearId(tahunAjaranId)
    setAttendanceLoading(true)
    const result = await getParentAttendanceByAcademicYear(tahunAjaranId)
    if (!(result as any).error) {
      setAttendanceDetail(result)
      setAttendanceMonth(getLatestAttendanceMonth(result))
      setSelectedAttendanceDate(null)
    }
    setAttendanceLoading(false)
  }

  const changeDisciplineYear = async (tahunAjaranId: string) => {
    setSelectedDisciplineYearId(tahunAjaranId)
    setDisciplineLoading(true)
    const result = await getParentDisciplineByAcademicYear(tahunAjaranId)
    if (!(result as any).error) setDisciplineDetail(result)
    setDisciplineLoading(false)
  }

  const submitClarification = async () => {
    if (!clarificationRecordId || clarificationBusy) return
    setClarificationBusy(true)
    setClarificationFeedback('')
    const result = await submitDisciplineClarification(clarificationRecordId, clarificationMessage)
    setClarificationBusy(false)
    if (result.error) return setClarificationFeedback(result.error)
    setClarificationFeedback(result.success || 'Klarifikasi berhasil dikirim.')
    setClarificationMessage('')
    const refreshed = await getParentDisciplineByAcademicYear(selectedDisciplineYearId)
    if (!(refreshed as any).error) setDisciplineDetail(refreshed)
    setClarificationRecordId('')
  }

  const readNotification = async (notificationId: string) => {
    setLocallyReadNotifications(previous => new Set(previous).add(notificationId))
    await markParentNotificationRead(notificationId)
  }

  const readAllNotifications = async () => {
    if (notificationBusy) return
    setNotificationBusy(true)
    setLocallyReadNotifications(new Set(visibleNotifications.map((notification: any) => notification.id)))
    await markAllParentNotificationsRead()
    setNotificationBusy(false)
    router.refresh()
  }

  const archiveReadNotifications = async () => {
    if (notificationBusy) return
    setNotificationBusy(true)
    const readIds = visibleNotifications
      .filter((notification: any) => notification.is_read || locallyReadNotifications.has(notification.id))
      .map((notification: any) => notification.id)
    setLocallyArchivedNotifications(previous => new Set([...previous, ...readIds]))
    await archiveReadParentNotifications()
    setNotificationBusy(false)
    router.refresh()
  }

  const submitTkaApproval = async () => {
    if (tkaApprovalBusy) return
    setTkaApprovalBusy(true)
    setTkaApprovalFeedback('')
    setTkaApprovalError(false)
    const result = await approveParentTkaSelection()
    setTkaApprovalBusy(false)
    if (result.error) {
      setTkaApprovalError(true)
      setTkaApprovalFeedback(result.error)
      setTkaFinalOpen(false)
      return
    }
    setTkaApprovalFeedback(result.success || 'Persetujuan berhasil disimpan.')
    setTkaFinalOpen(false)
    setTkaReviewOpen(false)
    setTkaStatementChecked(false)
    router.refresh()
  }

  const renderBeranda = () => {
    const activeSummons = (summons.results || []).filter((s: any) => s.status === 'terkirim' && !s.parent_response)

    return (
      <motion.div
        key="beranda"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.3 }}
        className="portal-tab-panel flex flex-col gap-5"
      >
        <section
          data-tour-id="beranda-profile"
          className="order-1 overflow-hidden rounded-2xl border border-[#D8D4CC] bg-[#F2F0EC] p-4 sm:p-6"
        >
          <div className="grid min-w-0 grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-4 sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-x-6 md:grid-cols-[156px_minmax(0,1fr)]">
            <div className="portal-student-photo aspect-[3/4] min-w-0 overflow-hidden rounded-xl border border-[#D8D4CC] bg-[#E8E5E0] sm:row-span-2">
              <AvatarSiswa
                fotoUrl={profil.foto_url}
                nama={profil.nama_lengkap || initialLetter}
                size="full"
                className="h-full w-full rounded-none border-0 bg-[#E8E5E0] text-[#6B6B63]"
              />
            </div>

            <div className="flex min-w-0 flex-col justify-end">
              <p className="mb-2 whitespace-nowrap text-[11px] font-semibold text-[#C2522D] sm:text-xs">{greeting}, orang tua</p>
              <h1 className="line-clamp-3 max-w-2xl text-[clamp(1.2rem,5vw,2.35rem)] font-medium leading-[1.08] tracking-[-0.035em] text-[#1A1A18]">
                {profil.nama_lengkap}
              </h1>
            </div>

            <div className="col-span-2 flex flex-col gap-3 border-t border-[#D8D4CC] pt-3 sm:col-span-1 sm:col-start-2 sm:flex-row sm:items-end sm:justify-between">
              <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-4 gap-y-2 text-xs sm:max-w-sm sm:text-sm">
                <div className="min-w-0">
                  <dt className="shrink-0 text-[#6B6B63]">Kelas</dt>
                  <dd className="mt-0.5 truncate whitespace-nowrap font-semibold text-[#1A1A18]">{kelasLabel}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="shrink-0 text-[#6B6B63]">NISN</dt>
                  <dd className="mt-0.5 truncate whitespace-nowrap font-semibold tabular-nums text-[#1A1A18]">{profil.nisn || '-'}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => changeTab('biodata')}
                className="inline-flex w-full items-center justify-between gap-2 rounded-xl border border-[#D8D4CC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A1A18] transition-colors hover:border-[#C2522D]/50 hover:bg-[#FAF9F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] sm:w-auto sm:shrink-0 sm:justify-center"
              >
                <span className="inline-flex items-center gap-2">
                  <IdentificationCard className="h-4 w-4 shrink-0 text-[#C2522D]" />
                  <span>Biodata siswa</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#6B6B63]" />
              </button>
            </div>
          </div>
        </section>

        {data.snbpSummary && (
          <PortalSnbpSection
            snbpSummary={data.snbpSummary}
            profil={profil}
            kelasLabel={kelasLabel}
          />
        )}

        {tkaSummary && (
          <StandardCard data-tour-id="beranda-tka" className="order-2 overflow-hidden p-0">
            <button
              type="button"
              aria-expanded={tkaExpanded}
              aria-controls="parent-tka-details"
              onClick={() => setTkaExpanded(value => !value)}
              className="flex w-full items-center gap-3 px-4 py-4 text-left outline-none transition-colors hover:bg-[#FEFDFB] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C2522D] sm:px-5"
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFF1EF] text-[#C2522D]">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="text-sm font-bold text-[#1A1A18]">Rencana TKA &amp; Studi Lanjut</h2>
                  <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${tkaSummary.approval.isApproved ? 'bg-[#EEF7F1] text-[#246142]' : tkaSummary.approval.needsReapproval ? 'bg-amber-50 text-amber-700' : tkaSummary.isComplete ? 'bg-[#FFF1EF] text-[#C2522D]' : 'bg-[#F2F0EC] text-[#6B6B63]'}`}>
                    {tkaSummary.approval.isApproved ? 'Disetujui' : tkaSummary.approval.needsReapproval ? 'Perlu ditinjau ulang' : tkaSummary.isComplete ? 'Menunggu persetujuan' : 'Belum lengkap'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#6B6B63]">Mapel TKA, rencana setelah lulus, dan persetujuan orang tua</p>
              </div>
              <ChevronRight className={`h-4 w-4 shrink-0 text-[#A7A299] transition-transform duration-200 ${tkaExpanded ? 'rotate-90' : ''}`} />
            </button>

            <AnimatePresence initial={false}>
              {tkaExpanded && (
                <motion.div
                  id="parent-tka-details"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="overflow-hidden border-t border-[#D8D4CC]"
                >
                  <div className="space-y-5 p-4 sm:p-5">
                    {!tkaSummary.hasData || !tkaSummary.selection ? (
                      <div className="rounded-xl border border-dashed border-[#D8D4CC] bg-[#F2F0EC] px-4 py-6 text-center">
                        <p className="text-sm font-semibold text-[#1A1A18]">Pilihan belum diinput oleh sekolah</p>
                        <p className="mt-1 text-xs leading-5 text-[#6B6B63]">Silakan hubungi guru BK jika data seharusnya sudah tersedia.</p>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-[#6B6B63]">Mata pelajaran TKA</p>
                          <div className="mt-2 rounded-xl border border-[#D8D4CC] bg-white p-3">
                            <div className="flex flex-col gap-2">
                              {[tkaSummary.selection.mapelPilihan1, tkaSummary.selection.mapelPilihan2].map((mapel: string | null, index: number) => (
                                <span key={index} className={`flex w-full items-center gap-2 rounded-lg py-2 pl-2 pr-3 text-sm font-bold ${mapel ? 'bg-[#F2F0EC] text-[#1A1A18]' : 'bg-amber-50 text-amber-700'}`}>
                                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white text-[10px] font-black text-[#6B6B63]">{index + 1}</span>
                                  {mapel || 'Belum diisi'}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-[#6B6B63]">Rencana setelah lulus</p>
                          <p className="mt-1 text-sm font-bold text-[#1A1A18]">{categoryLabel(tkaSummary.selection.rencanaKategori)}</p>
                          {tkaSummary.selection.rencanaKategori === 'KULIAH' ? (
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {[1, 2].filter((slot) => slot === 1 || Boolean(tkaSummary.selection[`pilihan${slot}KampusNama`] || tkaSummary.selection[`pilihan${slot}Prodi`])).map((slot) => {
                                const kampus = tkaSummary.selection[`pilihan${slot}KampusNama`]
                                const prodi = tkaSummary.selection[`pilihan${slot}Prodi`]
                                return (
                                  <div key={slot} className="rounded-xl border border-[#D8D4CC] bg-[#FAF9F7] p-3">
                                    <p className="text-[10px] font-semibold text-[#C2522D]">Perguruan Tinggi {slot}</p>
                                    <p className="mt-1 text-sm font-bold leading-5 text-[#1A1A18]">{kampus || 'Belum diisi'}</p>
                                    <p className="mt-1 text-xs leading-5 text-[#6B6B63]">{prodi || 'Jurusan belum diisi'}</p>
                                  </div>
                                )
                              })}
                            </div>
                          ) : tkaSummary.selection.rencanaCatatan ? (
                            <p className="mt-2 rounded-xl border border-[#D8D4CC] bg-[#FAF9F7] p-3 text-sm leading-6 text-[#6B6B63]">{tkaSummary.selection.rencanaCatatan}</p>
                          ) : null}
                        </div>
                      </>
                    )}

                    <div className="border-t border-[#D8D4CC] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-[#6B6B63]">Status persetujuan</p>
                          <p className={`mt-1 text-sm font-bold ${tkaSummary.approval.isApproved ? 'text-[#246142]' : tkaSummary.approval.needsReapproval ? 'text-amber-700' : 'text-[#1A1A18]'}`}>
                            {tkaSummary.approval.isApproved
                              ? `Disetujui ${formatDateTimeWIB(tkaSummary.approval.approvedAt)} WIB`
                              : tkaSummary.approval.needsReapproval
                                ? 'Pilihan berubah · perlu persetujuan ulang'
                                : tkaSummary.isComplete
                                  ? 'Menunggu persetujuan orang tua'
                                  : 'Data belum lengkap'}
                          </p>
                        </div>
                        <Dialog open={tkaReviewOpen} onOpenChange={(open) => { setTkaReviewOpen(open); if (!open) setTkaStatementChecked(false) }}>
                          <DialogTrigger asChild>
                            <button
                              type="button"
                              disabled={!tkaSummary.isComplete || tkaSummary.approval.isApproved}
                              className="min-h-11 rounded-lg bg-[#C2522D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#A94426] disabled:cursor-not-allowed disabled:bg-[#D8D4CC] disabled:text-[#6B6B63]"
                            >
                              {tkaSummary.approval.isApproved ? 'Sudah disetujui' : 'Tinjau & setujui'}
                            </button>
                          </DialogTrigger>
                          <DialogContent className="portal-dialog max-h-[90dvh] overflow-y-auto rounded-2xl border-[#D8D4CC] bg-[#FAF9F7] sm:max-w-lg">
                            <DialogHeader>
                              <DialogTitle>Tinjau pilihan anak</DialogTitle>
                              <DialogDescription>Pastikan seluruh pilihan di bawah sesuai sebelum memberikan persetujuan.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-3 rounded-xl border border-[#D8D4CC] bg-white p-4 text-sm">
                              <p><span className="text-[#6B6B63]">Mapel TKA:</span> <strong>{tkaSummary.selection?.mapelPilihan1} dan {tkaSummary.selection?.mapelPilihan2}</strong></p>
                              <p><span className="text-[#6B6B63]">Rencana:</span> <strong>{categoryLabel(tkaSummary.selection?.rencanaKategori)}</strong></p>
                              {tkaSummary.selection?.rencanaKategori === 'KULIAH' && (
                                <>
                                  <p><span className="text-[#6B6B63]">Pilihan 1:</span> <strong>{tkaSummary.selection.pilihan1KampusNama} · {tkaSummary.selection.pilihan1Prodi}</strong></p>
                                  {(tkaSummary.selection.pilihan2KampusNama || tkaSummary.selection.pilihan2Prodi) && <p><span className="text-[#6B6B63]">Pilihan 2:</span> <strong>{tkaSummary.selection.pilihan2KampusNama} · {tkaSummary.selection.pilihan2Prodi}</strong></p>}
                                </>
                              )}
                            </div>
                            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                              <Checkbox checked={tkaStatementChecked} onCheckedChange={(checked) => setTkaStatementChecked(checked === true)} className="mt-0.5" />
                              <span className="text-sm leading-6 text-amber-950">Saya telah memeriksa dan menyetujui pilihan anak saya. Saya memahami bahwa pilihan ini menjadi dasar pendampingan sekolah dan tidak akan mempermasalahkannya di kemudian hari.</span>
                            </label>
                            <DialogFooter>
                              <button type="button" onClick={() => setTkaReviewOpen(false)} className="min-h-11 rounded-lg border border-[#D8D4CC] px-4 text-sm font-semibold">Batal</button>
                              <button type="button" disabled={!tkaStatementChecked} onClick={() => { setTkaReviewOpen(false); setTkaFinalOpen(true) }} className="min-h-11 rounded-lg bg-[#C2522D] px-4 text-sm font-bold text-white disabled:opacity-40">Lanjutkan</button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                        <Dialog open={tkaFinalOpen} onOpenChange={setTkaFinalOpen}>
                          <DialogContent className="portal-dialog rounded-2xl border-[#D8D4CC] bg-[#FAF9F7] sm:max-w-md">
                            <DialogHeader>
                              <DialogTitle>Konfirmasi persetujuan final</DialogTitle>
                              <DialogDescription>Persetujuan akan dicatat bersama waktu dan snapshot pilihan saat ini.</DialogDescription>
                            </DialogHeader>
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-950">Apakah Bapak/Ibu benar-benar menyetujui pilihan tersebut?</div>
                            <DialogFooter>
                              <button type="button" onClick={() => setTkaFinalOpen(false)} className="min-h-11 rounded-lg border border-[#D8D4CC] px-4 text-sm font-semibold">Kembali</button>
                              <button type="button" disabled={tkaApprovalBusy} onClick={submitTkaApproval} className="min-h-11 rounded-lg bg-[#C2522D] px-4 text-sm font-bold text-white disabled:opacity-50">{tkaApprovalBusy ? 'Menyimpan...' : 'Ya, saya menyetujui'}</button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                      {tkaApprovalFeedback && <p className={`mt-3 text-xs font-semibold ${tkaApprovalError ? 'text-rose-700' : 'text-[#246142]'}`}>{tkaApprovalFeedback}</p>}
                    </div>

                    <div className="border-t border-[#D8D4CC] pt-4">
                      <p className="text-xs font-semibold text-[#6B6B63]">Ada ketidaksesuaian atau permintaan?</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(tkaSummary.bkContacts || []).length === 0 ? (
                          <span className="rounded-lg bg-[#F2F0EC] px-3 py-2 text-xs font-semibold text-[#6B6B63]">Guru BK belum ditugaskan</span>
                        ) : (tkaSummary.bkContacts || []).map((guru: any) => {
                          const phone = parentWaNumber(guru.nomor_whatsapp)
                          const message = `Assalamu'alaikum Bapak/Ibu ${guru.nama_lengkap}. Saya orang tua/wali dari ${profil.nama_lengkap} (${kelasLabel}). Saya ingin mengonfirmasi pilihan TKA dan pendidikan lanjutan anak karena ada ketidaksesuaian atau permintaan perubahan. Mohon arahannya.`
                          return phone ? (
                            <a key={guru.id} href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#BFD7C8] bg-[#EEF7F1] px-3 text-xs font-bold text-[#246142] hover:bg-[#E2F1E7]">
                              <MessageCircle className="h-4 w-4" /> Hubungi {guru.nama_lengkap}
                            </a>
                          ) : (
                            <span key={guru.id} className="inline-flex min-h-11 items-center rounded-lg bg-[#F2F0EC] px-3 text-xs font-semibold text-[#6B6B63]">{guru.nama_lengkap} · kontak belum tersedia</span>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </StandardCard>
        )}

        {totalSisaTagihan > 0 && (
          <button
            type="button"
            data-tour-id="beranda-keuangan"
            onMouseEnter={() => prefetchTab('keuangan')}
            onFocus={() => prefetchTab('keuangan')}
            onClick={() => changeTab('keuangan')}
            className="order-3 w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] focus-visible:ring-offset-2"
          >
            <StandardCard className="flex items-center gap-3 p-4 transition-colors hover:bg-[#FEFDFB]">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFF1EF] text-[#C2522D]">
                <Wallet className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#6B6B63]">Informasi keuangan</p>
                <p className="mt-0.5 text-base font-black tabular-nums text-[#C2522D]">
                  Sisa Rp {rupiah(totalSisaTagihan)}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#6B6B63]">
                  {dsptRemaining > 0 && sppRemaining > 0
                    ? `DSPT Rp ${rupiah(dsptRemaining)} · Saldo SPP Rp ${rupiah(sppRemaining)}`
                    : dsptRemaining > 0
                      ? 'Ketuk untuk melihat rincian DSPT di menu Keuangan'
                      : 'Ketuk untuk melihat rincian saldo SPP di menu Keuangan'}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#A7A299]" />
            </StandardCard>
          </button>
        )}

        <button type="button" data-tour-id="beranda-notifications" onClick={() => changeTab('notifications')} className="order-4 w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] focus-visible:ring-offset-2">
          <StandardCard className="flex items-center gap-3 p-4 transition-colors hover:bg-[#FEFDFB]">
            <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFF1EF] text-[#C2522D]">
              <Bell className="h-5 w-5" />
              {unreadNotificationCount > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#C2522D] px-1 text-[10px] font-bold text-white">{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</span>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#1A1A18]">Pusat notifikasi</p>
              <p className="mt-0.5 text-xs text-[#6B6B63]">{activeSummons.length > 0 ? `${activeSummons.length} pemanggilan menunggu respons` : unreadNotificationCount > 0 ? `${unreadNotificationCount} pemberitahuan belum dibaca` : 'Semua pemberitahuan sudah dibaca'}</p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#A7A299]" />
          </StandardCard>
        </button>

        <StandardCard data-tour-id="beranda-stats" className="order-5 overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5">
            <div>
              <p className="text-sm font-bold text-slate-900">Rekap harian minggu ini</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Senin–Sabtu · {formatDateRangeWIB(weekRange.start, weekRange.end)}</p>
            </div>
            <CalendarRange className="h-5 w-5 text-teal-700" />
          </div>
          {weeklyAttendanceSummary?.belumLengkap > 0 && <p className="px-4 pt-2 text-xs text-slate-500">{weeklyAttendanceSummary.belumLengkap} hari belum memiliki hasil kehadiran harian.</p>}
          {weeklyAttendanceSummary?.perluKonfirmasi > 0 && <p className="px-4 pt-2 text-xs text-slate-500">Data pada {weeklyAttendanceSummary.perluKonfirmasi} hari perlu ditinjau oleh sekolah.</p>}
          <div className="grid grid-cols-4 divide-x divide-slate-100">
            {[
              { label: 'Hadir', value: weeklyAttendanceSummary?.hadir || 0, tone: 'text-[#246142]' },
              { label: 'Sakit', value: weeklyAttendanceSummary?.sakit || 0, tone: 'text-amber-600' },
              { label: 'Izin', value: weeklyAttendanceSummary?.izin || 0, tone: 'text-sky-600' },
              { label: 'Alfa', value: weeklyAttendanceSummary?.alfa || 0, tone: 'text-rose-600' },
            ].map((item) => (
              <div key={item.label} className="px-2 py-4 text-center">
                <p className={`text-2xl font-black tabular-nums ${item.tone}`}>{item.value}</p>
                <p className="mt-1 whitespace-nowrap text-[11px] font-semibold text-[#6B6B63]">{item.label}</p>
              </div>
            ))}
          </div>
        </StandardCard>

        <div className="order-6 grid gap-3 sm:grid-cols-2">
          <StandardCard data-tour-id="beranda-wali" className="flex items-center gap-3 p-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><ShieldAlert className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Wali kelas</p>
              <p className="truncate text-sm font-bold text-slate-900">{waliKelasRow?.nama_lengkap || 'Belum diatur'}</p>
            </div>
            {waUrl && <a href={waUrl} target="_blank" aria-label="Hubungi wali kelas" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100"><MessageCircle className="h-4 w-4" /></a>}
          </StandardCard>
          {disciplineEnabled && <button type="button" onMouseEnter={() => prefetchTab('kedisiplinan')} onFocus={() => prefetchTab('kedisiplinan')} onClick={() => changeTab('kedisiplinan')} className="w-full text-left"><StandardCard className="flex items-center gap-3 p-4 transition-colors hover:bg-slate-50">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${needsDisciplineAttention ? 'bg-amber-50 text-amber-700' : 'bg-teal-50 text-teal-700'}`}><ShieldAlert className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Pendampingan</p><p className={`truncate text-sm font-bold ${needsDisciplineAttention ? 'text-amber-800' : 'text-teal-800'}`}>{disciplineLevelLabel}</p></div><ChevronRight className="h-4 w-4 text-slate-400" />
          </StandardCard></button>}
        </div>

        {/* Announcements */}
        <div data-tour-id="beranda-announcements" className="order-7 pt-2">
          <div className="flex items-center justify-between mb-3 ml-1">
            <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">Pengumuman Sekolah</h2>
          </div>

          <div className="space-y-3">
            {(pengumumanRows.results || []).length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                <p className="text-sm text-slate-500">Tidak ada pengumuman terbaru.</p>
              </div>
            ) : (pengumumanRows.results || []).map((item: any) => (
              <Dialog key={item.id}>
                <DialogTrigger asChild>
                  <button className="w-full text-left outline-none">
                    <StandardCard className="border-l-4 border-l-sky-500 hover:shadow-md transition-shadow">
                      <div className="flex gap-4 items-center">
                        <div className="p-2 rounded-lg bg-sky-50 text-sky-600 shrink-0">
                          <Megaphone className="w-5 h-5" />
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <h3 className="text-sm font-semibold text-slate-800 truncate">{item.title}</h3>
                          <p className="text-xs text-slate-500 mt-1">{formatDateWIB(item.publish_at)}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    </StandardCard>
                  </button>
                </DialogTrigger>
                <DialogContent className="portal-dialog overflow-hidden rounded-2xl border border-[#D8D4CC] bg-[#FAF9F7] p-0 sm:max-w-md">
                  <DialogHeader className="p-6 pb-4 border-b border-slate-100 bg-sky-50/50">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-sky-100 text-sky-600 shrink-0 mt-0.5">
                        <Megaphone className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <DialogTitle className="text-lg font-semibold text-slate-800 leading-tight">
                          {item.title}
                        </DialogTitle>
                        <p className="text-xs text-slate-500 mt-1">{item.publish_at}</p>
                      </div>
                    </div>
                  </DialogHeader>
                  <div className="p-6 max-h-[60vh] overflow-y-auto">
                    <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{item.body}</p>
                  </div>
                </DialogContent>
              </Dialog>
            ))}
          </div>
        </div>

        {/* Riwayat Respons Orang Tua */}
        {(notes.results || []).length > 0 && (
          <div className="order-8 pt-2">
            <div className="flex items-center justify-between mb-3 ml-1">
              <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">Riwayat Respons Anda</h2>
            </div>

            <div className="space-y-3">
              {(notes.results || []).map((note: any) => (
                <StandardCard key={note.id} className="flex gap-4 items-start">
                  <div className="p-2 rounded-lg shrink-0 bg-indigo-50 text-indigo-600">
                    <MessageSquareText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-slate-800">Anda (Orang Tua)</h3>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md uppercase">{note.note_type.replace('_', ' ')}</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{note.content}</p>
                    <p className="text-[11px] text-slate-400 mt-2">{formatDateTimeWIB(note.created_at)} WIB</p>
                  </div>
                </StandardCard>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    )
  }

  const renderNotifications = () => {
    const activeSummons = (summons.results || []).filter((summon: any) => summon.status === 'terkirim' && !summon.parent_response)
    const hasReadNotifications = visibleNotifications.some((notification: any) => notification.is_read || locallyReadNotifications.has(notification.id))

    return (
      <motion.div key="notifications" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="portal-tab-panel space-y-5">
        <div>
          <button type="button" onClick={returnToBeranda} className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#6B6B63] hover:bg-[#F2F0EC] hover:text-[#1A1A18]">
            <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
          </button>
          <PortalPageHeader title="Pusat notifikasi" description="Seluruh pemberitahuan dan pemanggilan sekolah tersusun dalam satu tempat." Icon={Bell} />
        </div>

        <div data-tour-id="notifications-actions" className="flex flex-col gap-2 rounded-xl border border-[#D8D4CC] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="px-1">
            <p className="text-sm font-bold text-[#1A1A18]">{unreadNotificationCount} belum dibaca</p>
            <p className="mt-0.5 text-xs text-[#6B6B63]">Pemanggilan aktif tidak terpengaruh oleh aksi ini.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={notificationBusy || unreadNotificationCount === 0} onClick={readAllNotifications} className="min-h-10 flex-1 rounded-lg border border-[#D8D4CC] px-3 text-xs font-bold text-[#1A1A18] hover:bg-[#F2F0EC] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none">Tandai semua dibaca</button>
            <button type="button" disabled={notificationBusy || !hasReadNotifications} onClick={archiveReadNotifications} className="min-h-10 flex-1 rounded-lg bg-[#1A1A18] px-3 text-xs font-bold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none">Kosongkan yang dibaca</button>
          </div>
        </div>

        <div data-tour-id="notifications-list" className="space-y-4">
          {activeSummons.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <AlertOctagon className="h-4 w-4 text-rose-600" />
                <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-rose-800">Pemanggilan aktif</h2>
              </div>
              {activeSummons.map((summon: any) => (
                <Dialog key={summon.id}>
                  <DialogTrigger asChild>
                    <button type="button" className="w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[#C2522D] focus-visible:ring-offset-2">
                      <StandardCard className="border-l-4 border-l-rose-500 p-3 transition-colors hover:bg-[#FEFDFB]">
                        <div className="flex items-center gap-2.5">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600"><AlertOctagon className="h-4 w-4" /></div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-rose-700">Perlu tanggapan orang tua</p>
                            <h3 className="mt-0.5 text-[13px] font-bold leading-5 text-[#1A1A18]">{summon.reason}</h3>
                            <p className="mt-0.5 text-[11px] text-[#6B6B63]">{summon.event_date || 'Jadwal belum ditentukan'} {summon.event_time || ''}</p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#A7A299]" />
                        </div>
                      </StandardCard>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="portal-dialog max-h-[92dvh] overflow-y-auto rounded-2xl border-[#D8D4CC] bg-[#FAF9F7] sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-rose-900"><AlertOctagon className="h-5 w-5 text-rose-600" /> Panggilan Orang Tua</DialogTitle>
                      <DialogDescription>Mohon periksa rincian dan kirim tanggapan ke sekolah.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div><p className="text-xs font-bold text-[#6B6B63]">Alasan pemanggilan</p><p className="mt-1 text-sm leading-6 text-[#1A1A18]">{summon.reason}</p></div>
                      <div className="rounded-xl border border-[#D8D4CC] bg-white p-3 text-sm text-[#1A1A18]">
                        <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#6B6B63]" /> {summon.event_date || '-'} {summon.event_time || ''}</p>
                        {summon.location && <p className="mt-2 flex items-center gap-2"><House className="h-4 w-4 text-[#6B6B63]" /> {summon.location}</p>}
                      </div>
                      {summon.note && <div><p className="text-xs font-bold text-[#6B6B63]">Catatan sekolah</p><p className="mt-1 text-sm leading-6 text-[#1A1A18]">{summon.note}</p></div>}
                      <div className="border-t border-[#D8D4CC] pt-4"><SummonResponseForm summonId={summon.id} status={summon.status} /></div>
                    </div>
                  </DialogContent>
                </Dialog>
              ))}
            </section>
          )}

          <section className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <Bell className="h-4 w-4 text-[#C2522D]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#6B6B63]">Pemberitahuan</h2>
            </div>
            {visibleNotifications.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D4CC] bg-white px-5 py-10 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-[#246142]" />
                <p className="mt-2 text-sm font-bold text-[#1A1A18]">Tidak ada pemberitahuan</p>
                <p className="mt-1 text-xs text-[#6B6B63]">Pemberitahuan baru dari sekolah akan muncul di sini.</p>
              </div>
            ) : visibleNotifications.map((notification: any) => {
              const isRead = Boolean(notification.is_read || locallyReadNotifications.has(notification.id))
              const tone = notification.level === 'critical'
                ? 'border-l-rose-500 bg-rose-50 text-rose-700'
                : notification.level === 'warning'
                  ? 'border-l-amber-500 bg-amber-50 text-amber-700'
                  : 'border-l-sky-500 bg-sky-50 text-sky-700'
              return (
                <StandardCard key={notification.id} className={`border-l-4 p-3 ${isRead ? 'opacity-70' : ''}`}>
                  <div className="flex items-start gap-2.5">
                    <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${tone}`}><Bell className="h-3.5 w-3.5" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-[13px] font-bold leading-5 text-[#1A1A18]">{notification.title}</h3>
                        {!isRead && <span className="rounded-full bg-[#FFF1EF] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#C2522D]">Baru</span>}
                      </div>
                      <p className="mt-0.5 text-xs leading-5 text-[#6B6B63]">{notification.message}</p>
                      {notification.type === DSPT_REMINDER_EVENT && <button type="button"
                        className="mt-1 min-h-8 text-xs font-bold text-teal-800 underline"
                        onClick={() => {
                          if (!isRead) void readNotification(notification.id).catch(() => undefined)
                          changeTab('keuangan')
                        }}>Buka Pembayaran DSPT</button>}
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-[10px] text-[#A7A299]">{formatDateTimeWIB(notification.created_at)} WIB</p>
                        {!isRead && <button type="button" onClick={() => readNotification(notification.id)} className="min-h-8 rounded-lg bg-[#F2F0EC] px-2.5 text-[10px] font-bold text-[#1A1A18] hover:bg-[#E8E5E0]">Tandai dibaca</button>}
                      </div>
                    </div>
                  </div>
                </StandardCard>
              )
            })}
          </section>
        </div>
      </motion.div>
    )
  }

  const renderJadwal = () => (
    <motion.div
      key="jadwal"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="portal-tab-panel space-y-5"
    >
      <PortalPageHeader
        tourId="jadwal-header"
        title="Jadwal pelajaran"
        description="Lihat catatan kehadiran anak pada setiap sesi pelajaran. Rekap harian tersedia setelah pembelajaran selesai."
        Icon={CalendarDays}
      />

      {todayAttendance && (() => {
        const todaySummary = formatParentCalendarDetail(todayAttendance)
        return (
          <StandardCard className="space-y-3 p-4" data-tour-id="jadwal-daily-summary">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#1A1A18]">Rekap hari ini</h2>
              <span className="inline-flex rounded-full bg-[#F2F0EC] px-2.5 py-1 text-[11px] font-bold text-[#1A1A18]">{parentDailyLabel(todayAttendance)}</span>
            </div>
            {(todaySummary.phaseBadge || todaySummary.sessionProgressLabel || todaySummary.pendingLabel) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {todaySummary.phaseBadge && <span className="inline-flex items-center rounded-md border border-[#D8D4CC] bg-[#F2F0EC] px-2 py-0.5 text-[11px] font-medium text-[#1A1A18]">{todaySummary.phaseBadge}</span>}
                {todaySummary.sessionProgressLabel && <span className="inline-flex items-center rounded-md border border-[#D8D4CC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6B6B63]">{todaySummary.sessionProgressLabel}</span>}
                {todaySummary.pendingLabel && <span className="inline-flex items-center rounded-md border border-[#E8C5B8] bg-[#FDF6F3] px-2 py-0.5 text-[11px] font-medium text-[#9A3B1E]">{todaySummary.pendingLabel}</span>}
              </div>
            )}
            <div className="rounded-xl border border-[#D8D4CC] bg-[#FAF9F7] px-3.5 py-2.5 text-xs leading-5 text-[#1A1A18]">
              <p>{todaySummary.summaryText}</p>
              {todaySummary.changeNote && <p className="mt-1 text-[11px] text-[#6B6B63]">{todaySummary.changeNote}</p>}
            </div>
            {todayAttendance.wali_status && (
              <p className="rounded-xl border border-[#D8D4CC] bg-white px-3.5 py-2.5 text-xs leading-5 text-[#1A1A18]">
                Penyesuaian wali kelas: <span className="font-semibold capitalize">{todayAttendance.wali_status.toLowerCase()}</span>.{' '}
                <span className="text-[#6B6B63]">{todayAttendance.keterangan_wali_kelas || 'Catatan per jam pelajaran tetap tercantum di bawah.'}</span>
              </p>
            )}
          </StandardCard>
        )
      })()}
      <div>
        {tabErrors.jadwal ? (
          <PortalTabRetryCard message={tabErrors.jadwal} onRetry={() => void loadTabData('jadwal', true)} />
        ) : !isTabReady('jadwal') ? (
          <PortalTabSkeleton variant="jadwal" />
        ) : (
          <ScheduleTabs jadwalByDay={jadwalObject as any} />
        )}
      </div>
    </motion.div>
  )

  const renderKehadiran = () => {
    const summary = attendanceDetail?.summary || {}
    const monthly = attendanceDetail?.monthly || []
    const statusMeta: Record<string, { label: string; className: string; swatchClassName: string }> = {
      HADIR: { label: 'Hadir', className: 'bg-[#E1F3E8] text-[#1D5236] border border-[#96CCA9]', swatchClassName: 'bg-[#246142]' },
      SAKIT: { label: 'Sakit', className: 'bg-amber-100 text-amber-900 border border-amber-300', swatchClassName: 'bg-amber-600' },
      IZIN: { label: 'Izin', className: 'bg-sky-100 text-sky-900 border border-sky-300', swatchClassName: 'bg-sky-600' },
      ALFA: { label: 'Alfa', className: 'bg-rose-100 text-rose-900 border border-rose-300', swatchClassName: 'bg-rose-600' },
      PARSIAL: { label: 'Data perlu ditinjau', className: 'bg-violet-100 text-violet-900 border border-violet-300', swatchClassName: 'bg-violet-600' },
      PERLU_KONFIRMASI_WALI: { label: 'Data perlu ditinjau', className: 'bg-indigo-100 text-indigo-900 border border-indigo-300', swatchClassName: 'bg-indigo-600' },
      BELUM_ADA_INPUT: { label: 'Belum ada catatan kehadiran', className: 'bg-slate-100 text-slate-700 border border-slate-300', swatchClassName: 'bg-white border-2 border-slate-500' },
      BELUM_ADA_DATA: { label: 'Belum lengkap', className: 'bg-slate-200 text-slate-800 border border-slate-400', swatchClassName: 'bg-slate-500' },
    }
    const calendarDays = attendanceDetail?.calendarDays || []
    const calendarDaysByDate = new Map<string, any>(calendarDays.map((day: any) => [String(day.tanggal), day]))
    const holidaysByDate = new Map<string, any>((attendanceDetail?.calendarExceptions || []).map((day: any) => [day.tanggal, day]))
    const startMonth = attendanceMonthKey(attendanceDetail?.range?.startDate)
    const endMonth = attendanceMonthKey(attendanceDetail?.range?.endDate)
    const calendarMonths: string[] = []
    if (/^\d{4}-\d{2}$/.test(startMonth) && /^\d{4}-\d{2}$/.test(endMonth)) {
      const [startYear, startMonthNumber] = startMonth.split('-').map(Number)
      const [endYear, endMonthNumber] = endMonth.split('-').map(Number)
      const cursor = new Date(startYear, startMonthNumber - 1, 1)
      const end = new Date(endYear, endMonthNumber - 1, 1)
      while (cursor <= end) {
        calendarMonths.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`)
        cursor.setMonth(cursor.getMonth() + 1)
      }
    }
    const visibleMonthIndex = Math.max(0, calendarMonths.indexOf(attendanceMonth))
    const visibleMonth = calendarMonths[visibleMonthIndex] || getLatestAttendanceMonth(attendanceDetail)
    const [visibleYear, visibleMonthNumber] = visibleMonth.split('-').map(Number)
    const firstDayOffset = Number.isFinite(visibleYear) ? (new Date(visibleYear, visibleMonthNumber - 1, 1).getDay() + 6) % 7 : 0
    const daysInVisibleMonth = Number.isFinite(visibleYear) ? new Date(visibleYear, visibleMonthNumber, 0).getDate() : 0
    const calendarCells: Array<{ date: string | null; day: number | null }> = []
    for (let index = 0; index < firstDayOffset; index++) calendarCells.push({ date: null, day: null })
    for (let day = 1; day <= daysInVisibleMonth; day++) {
      calendarCells.push({ date: `${visibleMonth}-${String(day).padStart(2, '0')}`, day })
    }
    while (calendarCells.length > 0 && calendarCells.length % 7 !== 0) calendarCells.push({ date: null, day: null })
    const selectedCalendarDay = selectedAttendanceDate ? calendarDaysByDate.get(selectedAttendanceDate) : null
    const selectedHoliday = selectedAttendanceDate ? holidaysByDate.get(selectedAttendanceDate) : null
    const selectedBlockDetails = (selectedCalendarDay?.detail_guru || []).filter((detail: any) => (
      String(detail.status || '').toUpperCase() !== 'HADIR' || Boolean(detail.catatan)
    ))
    const calendarLegend = ['HADIR', 'SAKIT', 'IZIN', 'ALFA', 'BELUM_ADA_DATA', 'BELUM_ADA_INPUT']

    return (
      <motion.div key="kehadiran" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="portal-tab-panel space-y-5">
        <PortalPageHeader
          title="Rekap kehadiran"
          description="Lihat hasil kehadiran harian dan catatan sesi anak per tahun ajaran dan semester."
          Icon={CalendarRange}
        />

        <div data-tour-id="kehadiran-help"><AttendanceHelp /></div>
        {attendanceYears.length > 0 && (
          <div className="rounded-2xl border border-[#D8D4CC] bg-white p-3">
            <label className="relative block min-w-0">
              <span className="sr-only">Pilih tahun ajaran dan semester</span>
              <CalendarRange className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B63]" />
              <select value={selectedAttendanceYearId} onChange={(event) => changeAttendanceYear(event.target.value)} disabled={!isTabReady('kehadiran') || attendanceLoading} className="h-11 w-full appearance-none rounded-lg border border-[#D8D4CC] bg-[#F2F0EC] pl-9 pr-8 text-sm font-semibold text-[#1A1A18] outline-none transition-colors focus:border-[#C2522D] focus:ring-2 focus:ring-[#C2522D]/20 disabled:opacity-60">
                {(attendanceYears || []).map((item: any) => <option key={item.id} value={item.id}>{item.nama} · Semester {item.semester}</option>)}
              </select>
            </label>
          </div>
        )}

        {tabErrors.kehadiran ? (
          <PortalTabRetryCard message={tabErrors.kehadiran} onRetry={() => void loadTabData('kehadiran', true)} />
        ) : (!isTabReady('kehadiran') || attendanceLoading) ? (
          <PortalTabSkeleton variant="kehadiran" />
        ) : (
          <>
            <div data-tour-id="kehadiran-summary" className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3">
              <div className="col-span-3 rounded-2xl border border-[#D8D4CC] bg-[#E8E5E0] p-5 text-[#1A1A18] sm:col-span-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#6B6B63]">Tingkat kehadiran</p>
                    <p className="mt-1 text-4xl font-black tracking-tight">{summary.attendanceRate ?? '-'}{summary.attendanceRate !== null && summary.attendanceRate !== undefined ? '%' : ''}</p>
                  </div>
                  <TrendingUp className="h-5 w-5 text-[#C2522D]" />
                </div>
                <p className="mt-4 text-xs leading-5 text-[#6B6B63]">{summary.hadir || 0} hari Hadir dari {summary.completedDays || 0} hari dengan hasil harian setelah pelajaran selesai.</p>
                {summary.perluKonfirmasi > 0 && <p className="mt-2 text-xs leading-5 text-[#6B6B63]">Data pada {summary.perluKonfirmasi} hari perlu ditinjau oleh sekolah dan tidak masuk perhitungan persentase.</p>}
              </div>
              {[
                { label: 'Sakit', value: summary.sakit || 0, tone: 'text-amber-700', bg: 'bg-amber-50' },
                { label: 'Izin', value: summary.izin || 0, tone: 'text-sky-700', bg: 'bg-sky-50' },
                { label: 'Alfa', value: summary.alfa || 0, tone: 'text-rose-700', bg: 'bg-rose-50' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
                  <div className={`grid h-8 w-8 place-items-center rounded-lg ${item.bg}`}><Clock3 className={`h-4 w-4 ${item.tone}`} /></div>
                  <p className={`mt-3 text-2xl font-black tabular-nums sm:mt-4 ${item.tone}`}>{item.value}</p>
                  <p className="mt-1 whitespace-nowrap text-[10px] font-bold uppercase tracking-wide text-slate-400">hari {item.label}</p>
                </div>
              ))}
            </div>

            <StandardCard className="space-y-4" data-tour-id="kehadiran-trend">
              <div>
                <p className="text-sm font-bold text-slate-900">Perubahan bulanan</p>
                <p className="mt-0.5 text-xs text-slate-500">Jumlah hari dengan hasil kehadiran setelah pelajaran selesai pada setiap bulan.</p>
              </div>
              {monthly.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Belum ada data pada periode ini.</p> : (
                <div className="space-y-3">
                  {monthly.map((item: any) => {
                    const total = item.hadir + item.sakit + item.izin + item.alfa
                    return (
                      <div key={item.month} className="grid grid-cols-[74px_1fr_34px] items-center gap-3">
                        <span className="text-xs font-bold text-slate-600">{new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' }).format(new Date(`${item.month}-01T00:00:00`))}</span>
                        <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
                          {total > 0 && <>
                            <span className="bg-[#246142]" style={{ width: `${(item.hadir / total) * 100}%` }} />
                            <span className="bg-amber-600" style={{ width: `${(item.sakit / total) * 100}%` }} />
                            <span className="bg-sky-600" style={{ width: `${(item.izin / total) * 100}%` }} />
                            <span className="bg-rose-600" style={{ width: `${(item.alfa / total) * 100}%` }} />
                          </>}
                        </div>
                        <span className="text-right text-xs font-bold text-slate-500">{total}</span>
                      </div>
                    )
                  })}
                </div>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">
                {[['bg-[#246142]', 'Hadir'], ['bg-amber-600', 'Sakit'], ['bg-sky-600', 'Izin'], ['bg-rose-600', 'Alfa']].map(([color, label]) => <span key={label} className="flex items-center gap-1.5"><i aria-hidden="true" className={`h-2.5 w-2.5 rounded-full shrink-0 ${color}`} />{label}</span>)}
              </div>
            </StandardCard>

            <section data-tour-id="kehadiran-calendar" className="space-y-3">
              <div className="ml-1"><h2 className="text-sm font-bold text-slate-900">Kalender kehadiran</h2><p className="mt-0.5 text-xs text-slate-500">Pilih tanggal untuk melihat keterangan kehadiran anak.</p></div>
              <StandardCard className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-label="Bulan sebelumnya"
                    disabled={visibleMonthIndex === 0}
                    onClick={() => { setAttendanceMonth(calendarMonths[visibleMonthIndex - 1]); setSelectedAttendanceDate(null) }}
                    className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  ><ChevronRight className="h-4 w-4 rotate-180" /></button>
                  <p className="text-sm font-bold capitalize text-slate-900">{visibleMonth ? attendanceMonthLabel(visibleMonth) : '-'}</p>
                  <button
                    type="button"
                    aria-label="Bulan berikutnya"
                    disabled={visibleMonthIndex >= calendarMonths.length - 1}
                    onClick={() => { setAttendanceMonth(calendarMonths[visibleMonthIndex + 1]); setSelectedAttendanceDate(null) }}
                    className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  ><ChevronRight className="h-4 w-4" /></button>
                </div>

                <div className="grid grid-cols-7 gap-1" aria-label={`Kalender kehadiran ${visibleMonth}`}>
                  {ATTENDANCE_WEEKDAYS.map(day => <div key={day} className="py-1 text-center text-[10px] font-bold text-slate-400">{day}</div>)}
                  {calendarCells.map((cell, index) => {
                    const dayData = cell.date ? calendarDaysByDate.get(cell.date) : null
                    const normalizedStatus = String(dayData?.status_akhir || '').replace(/\s+/g, '_').toUpperCase()
                    const baseMeta = statusMeta[normalizedStatus]
                    const meta = baseMeta && dayData ? { ...baseMeta, label: parentDailyLabel(dayData) } : baseMeta
                    const holiday = cell.date ? holidaysByDate.get(cell.date) : null
                    return cell.date ? (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => setSelectedAttendanceDate(cell.date)}
                        aria-label={`${formatDateWIB(cell.date)}: ${meta?.label || (holiday ? 'Hari libur' : 'Tidak ada sesi pelajaran aktif yang tercatat')}`}
                        className={`min-h-12 rounded-lg p-1.5 text-left transition-colors hover:ring-1 hover:ring-slate-300 ${meta?.className || 'bg-slate-50 text-slate-600'} ${selectedAttendanceDate === cell.date ? 'ring-2 ring-inset ring-[#C2522D]' : ''}`}
                      ><span className="text-xs font-bold">{cell.day}</span></button>
                    ) : <div key={`blank-${index}`} aria-hidden="true" />
                  })}
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">
                  {calendarLegend.map(status => <span key={status} className="flex items-center gap-1.5"><i aria-hidden="true" className={`h-3 w-3 rounded-sm shrink-0 ${statusMeta[status].swatchClassName}`} />{statusMeta[status].label}</span>)}
                  <span className="text-slate-600">Hari libur / tanpa sesi aktif: lihat rincian tanggal</span>
                </div>
              </StandardCard>

              <StandardCard className="space-y-3" data-tour-id="kehadiran-details">
                {!selectedAttendanceDate ? <p className="text-sm text-[#6B6B63]">Pilih tanggal pada kalender untuk melihat rinciannya.</p> : (() => {
                  const calendarDetail = formatParentCalendarDetail(selectedCalendarDay, selectedHoliday)
                  const dayStatusKey = String(selectedCalendarDay?.status_akhir || '').replace(/\s+/g, '_').toUpperCase()
                  const dayStatusMeta = statusMeta[dayStatusKey]
                  return <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#1A1A18]">{formatDateWIB(selectedAttendanceDate)}</p>
                      {selectedHoliday && !dayStatusMeta ? (
                        <span className="inline-flex rounded-full border border-[#D8D4CC] bg-[#F2F0EC] px-2.5 py-1 text-[11px] font-bold text-[#1A1A18]">Hari libur</span>
                      ) : dayStatusMeta ? (
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${dayStatusMeta.className}`}>{parentDailyLabel(selectedCalendarDay)}</span>
                      ) : null}
                    </div>
                    {(!selectedHoliday && (calendarDetail.phaseBadge || calendarDetail.sessionProgressLabel || calendarDetail.pendingLabel)) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {calendarDetail.phaseBadge && <span className="inline-flex items-center rounded-md border border-[#D8D4CC] bg-[#F2F0EC] px-2 py-0.5 text-[11px] font-medium text-[#1A1A18]">{calendarDetail.phaseBadge}</span>}
                        {calendarDetail.sessionProgressLabel && <span className="inline-flex items-center rounded-md border border-[#D8D4CC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#6B6B63]">{calendarDetail.sessionProgressLabel}</span>}
                        {calendarDetail.pendingLabel && <span className="inline-flex items-center rounded-md border border-[#E8C5B8] bg-[#FDF6F3] px-2 py-0.5 text-[11px] font-medium text-[#9A3B1E]">{calendarDetail.pendingLabel}</span>}
                      </div>
                    )}
                    <div className="rounded-xl border border-[#D8D4CC] bg-[#FAF9F7] px-3.5 py-2.5 text-xs leading-5 text-[#1A1A18]">
                      <p>{calendarDetail.summaryText}</p>
                      {calendarDetail.changeNote && <p className="mt-1 text-[11px] text-[#6B6B63]">{calendarDetail.changeNote}</p>}
                    </div>
                    {selectedCalendarDay?.wali_status && (
                      <p className="rounded-xl border border-[#D8D4CC] bg-white px-3.5 py-2.5 text-xs leading-5 text-[#1A1A18]">
                        Penyesuaian wali kelas: <span className="font-semibold capitalize">{selectedCalendarDay.wali_status.toLowerCase()}</span>.{' '}
                        <span className="text-[#6B6B63]">{selectedCalendarDay.keterangan_wali_kelas}</span>
                      </p>
                    )}
                    {selectedBlockDetails.length === 0 ? (
                      calendarDetail.emptyDetailsNote ? <p className="text-xs text-[#6B6B63]">{calendarDetail.emptyDetailsNote}</p> : null
                    ) : (
                      <div className="divide-y divide-[#D8D4CC]/60 rounded-xl border border-[#D8D4CC] bg-white">
                        {selectedBlockDetails.map((detail: any, index: number) => {
                          const detailStatus = String(detail.status || '').replace(/\s+/g, '_').toUpperCase()
                          const detailMeta = statusMeta[detailStatus]
                          const jamLabel = detail.jam_ke_mulai === detail.jam_ke_selesai ? `${detail.jam_ke_mulai}` : `${detail.jam_ke_mulai}-${detail.jam_ke_selesai}`
                          return <div key={`${detail.nama_mapel}-${detail.jam_ke_mulai}-${index}`} className="p-3">
                            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-bold text-[#1A1A18]">{detail.nama_mapel || 'Pelajaran'}</p><p className="mt-0.5 text-[11px] font-medium text-[#6B6B63]">Jam ke-{jamLabel} · {detail.sumber === 'perizinan_siswa' ? 'Izin resmi sekolah' : 'Catatan guru'}</p></div>{detailMeta && <span className={`max-w-full rounded-full px-2.5 py-0.5 text-[11px] font-bold ${detailMeta.className}`}>{parentSessionLabel(detailStatus, detail.sumber === 'perizinan_siswa')}</span>}</div>
                            {detail.catatan && <p className="mt-2 text-xs leading-5 text-[#6B6B63]">{detail.catatan}</p>}
                          </div>
                        })}
                      </div>
                    )}
                  </>
                })()}
              </StandardCard>
            </section>
          </>
        )}
      </motion.div>
    )
  }

  const renderKedisiplinan = () => {
    const detail = disciplineDetail
    const selected = detail?.selectedSummary || { totalKasus: 0, totalPoin: 0, lastDate: null }
    const lifetime = detail?.lifetimeSummary || { totalKasus: 0, totalPoin: 0, levelLabel: 'Baik', lastDate: null }
    const clarificationByRecord = new Map((detail?.clarifications || []).map((row: any) => [row.siswa_pelanggaran_id, row]))
    const waliPhone = parentWaNumber(waliKelasRow?.nomor_kontak)
    return (
      <motion.div key="kedisiplinan" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="portal-tab-panel space-y-5">
        <PortalPageHeader title="Kedisiplinan" description="Pantau catatan resmi, poin, dan tindak lanjut pendampingan anak bersama sekolah." Icon={ShieldAlert} />

        {tabErrors.kedisiplinan ? (
          <PortalTabRetryCard message={tabErrors.kedisiplinan} onRetry={() => void loadTabData('kedisiplinan', true)} />
        ) : !isTabReady('kedisiplinan') ? (
          <PortalTabSkeleton variant="kedisiplinan" />
        ) : (
          <>
            <section data-tour-id="discipline-summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Kasus periode', value: selected.totalKasus, tone: 'text-slate-800' },
                { label: 'Poin periode', value: selected.totalPoin, tone: 'text-rose-700' },
                { label: 'Poin kumulatif', value: lifetime.totalPoin, tone: 'text-amber-700' },
                { label: 'Status', value: lifetime.levelLabel, tone: 'text-teal-700' },
              ].map(item => <StandardCard key={item.label} className="p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{item.label}</p><p className={`mt-1 text-xl font-bold ${item.tone}`}>{item.value}</p></StandardCard>)}
            </section>

            <StandardCard data-tour-id="discipline-year" className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-sm font-bold text-slate-900">Periode catatan</p><p className="mt-0.5 text-xs text-slate-500">Poin kumulatif tetap dihitung sepanjang masa sekolah.</p></div>
              <select value={selectedDisciplineYearId} onChange={event => changeDisciplineYear(event.target.value)} disabled={disciplineLoading} className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-[#C2522D]">
                {(attendanceYears || []).map((year: any) => <option key={year.id} value={year.id}>{year.nama} · Semester {year.semester}</option>)}
              </select>
            </StandardCard>

            <section data-tour-id="discipline-records" className="space-y-3">
              <div className="ml-1"><h2 className="text-sm font-bold text-slate-900">Riwayat pelanggaran resmi</h2><p className="mt-0.5 text-xs text-slate-500">Identitas pelapor dan bukti internal tidak ditampilkan di portal.</p></div>
              {disciplineLoading ? (
                <StandardCard className="grid min-h-32 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-[#C2522D]" /></StandardCard>
              ) : (detail?.records || []).length === 0 ? (
                <StandardCard className="py-10 text-center"><ShieldAlert className="mx-auto h-9 w-9 text-teal-400" /><p className="mt-3 text-sm font-bold text-slate-700">Tidak ada catatan pada periode ini</p><p className="mt-1 text-xs text-slate-500">Semoga kebiasaan baik ini terus dipertahankan.</p></StandardCard>
              ) : (detail.records || []).map((record: any) => {
                const clarification: any = clarificationByRecord.get(record.id)
                const waMessage = `Assalamu'alaikum Bapak/Ibu ${waliKelasRow?.nama_lengkap || 'Wali Kelas'}. Saya orang tua/wali dari ${profil.nama_lengkap} (${kelasLabel}) ingin mengklarifikasi catatan kedisiplinan tanggal ${formatDateWIB(record.tanggal)}: ${record.nama_pelanggaran}. Mohon arahannya.`
                return (
                  <StandardCard key={record.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><p className="text-sm font-bold text-slate-900">{record.nama_pelanggaran}</p><p className="mt-1 text-xs text-slate-500">{formatDateWIB(record.tanggal)}{record.jam_input ? ` · ${record.jam_input}` : ''} · {record.kategori || 'Tanpa kategori'}</p></div>
                      <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700">+{Number(record.poin || 0)} poin</span>
                    </div>
                    {record.keterangan && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">{record.keterangan}</p>}
                    {clarification && <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50 p-3 text-xs leading-5 text-sky-800"><p className="font-bold uppercase tracking-wide">Klarifikasi: {clarification.status}</p><p className="mt-1">{clarification.request_message}</p>{clarification.response_message && <p className="mt-2 border-t border-sky-200 pt-2"><strong>Jawaban sekolah:</strong> {clarification.response_message}</p>}</div>}
                    {!clarification && disciplineSettings?.clarificationMode === 'whatsapp' && waliPhone && <a href={`https://wa.me/${waliPhone}?text=${encodeURIComponent(waMessage)}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-700"><MessageCircle className="h-4 w-4" /> Klarifikasi ke wali kelas</a>}
                    {!clarification && disciplineSettings?.clarificationMode === 'form' && (
                      <Dialog open={clarificationRecordId === record.id} onOpenChange={open => { setClarificationRecordId(open ? record.id : ''); setClarificationMessage(''); setClarificationFeedback('') }}>
                        <DialogTrigger asChild><button type="button" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-700"><MessageSquareText className="h-4 w-4" /> Ajukan klarifikasi</button></DialogTrigger>
                        <DialogContent className="portal-dialog max-w-lg rounded-2xl"><DialogHeader><DialogTitle>Klarifikasi catatan kedisiplinan</DialogTitle><DialogDescription>{record.nama_pelanggaran} · {formatDateWIB(record.tanggal)}</DialogDescription></DialogHeader><textarea value={clarificationMessage} onChange={event => setClarificationMessage(event.target.value.slice(0, 2000))} rows={6} placeholder="Jelaskan hal yang ingin diklarifikasi..." className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-400" /><div className="flex items-center justify-between text-[11px] text-slate-500"><span>{clarificationFeedback}</span><span>{clarificationMessage.length}/2000</span></div><DialogFooter><button type="button" onClick={submitClarification} disabled={clarificationBusy || !clarificationMessage.trim()} className="min-h-11 rounded-lg bg-sky-700 px-4 text-sm font-bold text-white disabled:opacity-50">{clarificationBusy ? 'Mengirim...' : 'Kirim klarifikasi'}</button></DialogFooter></DialogContent>
                      </Dialog>
                    )}
                  </StandardCard>
                )
              })}
            </section>
          </>
        )}
      </motion.div>
    )
  }

  const renderNilai = () => (
    <motion.div
      key="nilai"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="portal-tab-panel space-y-5"
    >
      <PortalPageHeader
        title="Akademik"
        description="Pantau ringkasan nilai rapor dan rincian mata pelajaran pada setiap semester."
        Icon={GraduationCap}
      />

      {tabErrors.nilai ? (
        <PortalTabRetryCard message={tabErrors.nilai} onRetry={() => void loadTabData('nilai', true)} />
      ) : !isTabReady('nilai') ? (
        <PortalTabSkeleton variant="nilai" />
      ) : (
        <>
          <div data-tour-id="nilai-average" className="bg-white border border-slate-200 shadow-sm rounded-2xl p-6 text-center">
        <div className="w-12 h-12 bg-indigo-50 text-indigo-500 mx-auto rounded-full flex items-center justify-center mb-4">
          <GraduationCap className="h-6 w-6" />
        </div>
        <p className="text-slate-500 text-sm font-medium mb-1">Rata-rata Nilai Keseluruhan</p>
        <h1 className="text-4xl font-bold text-slate-800">{semesterAvg ?? '-'}</h1>
        {semesterAvg === null && (
          <p className="mt-3 text-sm leading-6 text-slate-500">Rekap nilai semester belum tersedia di portal orang tua.</p>
        )}
        <div className="mx-auto mt-4 flex max-w-md items-start gap-2 rounded-xl bg-indigo-50 px-3 py-2.5 text-left">
          <BookOpenCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <p className="text-xs leading-5 text-indigo-800">Data yang tampil adalah <strong>nilai rapor</strong> dan diperbarui oleh sekolah pada setiap akhir semester.</p>
        </div>
      </div>

      <div data-tour-id="nilai-semesters" className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide ml-1">Rata-rata Per Semester</h2>
        <div className="space-y-3">
          {semesters.map((s: any, index: number) => {
            const semesterNumber = index + 1
            const isFilled = s.value !== null && s.value !== undefined && s.value !== ''
            const isExpanded = expandedSemester === semesterNumber
            const detail = semesterDetails[semesterNumber]
            return (
              <div key={s.label} className={`overflow-hidden rounded-2xl border transition-all ${isFilled
                  ? 'bg-white border-slate-200 shadow-sm'
                  : 'bg-slate-50 border-slate-100 border-dashed'
                }`}>
                <button
                  type="button"
                  disabled={!isFilled}
                  onClick={() => toggleSemesterDetail(semesterNumber, isFilled)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-4 p-4 text-left disabled:cursor-not-allowed"
                >
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800">{s.label}</span>
                    <span className="mt-1 block text-xs text-slate-500">Nilai rapor semester</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <span className={`block whitespace-nowrap text-2xl font-bold tabular-nums ${isFilled ? 'text-indigo-600' : 'text-slate-300'}`}>
                        {s.value ?? '-'}
                      </span>
                      <span className="block whitespace-nowrap text-[10px] font-medium text-slate-400">rata-rata</span>
                    </div>
                    <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors ${isFilled ? 'border-indigo-100 bg-indigo-50 text-indigo-600' : 'border-slate-100 bg-white text-slate-300'
                      }`}>
                      <ChevronRight className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                    </div>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      data-tour-id="nilai-detail"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="border-t border-slate-100"
                    >
                      <div className="p-4 pt-3">
                        {detail?.loading ? (
                          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-3 text-sm font-medium text-slate-500">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Memuat nilai semester...
                          </div>
                        ) : detail?.error ? (
                          <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-3 text-sm font-medium text-rose-700">
                            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" />
                            {detail.error}
                          </div>
                        ) : detail?.grades?.length ? (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3 px-1">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Nilai per mata pelajaran</p>
                              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                                Rata-rata {detail.average ?? s.value}
                              </span>
                            </div>
                            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/60">
                              {detail.grades.map((item) => (
                                <div key={item.mapel} className="flex items-center justify-between gap-3 px-3 py-2.5">
                                  <span className="min-w-0 text-sm font-medium leading-snug text-slate-700">{item.mapel}</span>
                                  <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-slate-800 shadow-sm ring-1 ring-slate-100">
                                    {item.nilai}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-sm font-medium text-slate-500">
                            Belum ada rincian nilai mata pelajaran untuk semester ini.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
        </>
      )}
    </motion.div>
  )

  const renderKeuangan = () => (
    <motion.div
      key="keuangan"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="portal-tab-panel space-y-5"
    >
      <div className="space-y-4">
        {/* Card for DSPT */}
        <div data-tour-id="keuangan-dspt-card" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Wallet className="w-32 h-32 -mr-8 -mt-8" />
          </div>
          <div className="relative z-10 flex flex-col h-full justify-between gap-6">
            <div className="flex justify-between items-center gap-3">
              <span className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <span className="p-1.5 bg-slate-100 rounded-md"><Wallet className="w-4 h-4 text-slate-600" /></span>
                DSPT
              </span>
              {dsptNeedsInput ? (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                  Belum diinput
                </span>
              ) : dsptIsLunas ? (
                <span className="whitespace-nowrap rounded-md bg-[#EEF7F1] px-2.5 py-1 text-[10px] font-bold text-[#246142]">
                  Lunas
                </span>
              ) : null}
            </div>

            <div>
              <p className="text-slate-500 text-xs font-medium uppercase tracking-wide mb-1">
                {dsptNeedsInput ? 'Status Tagihan' : 'Sisa Tagihan'}
              </p>
              <p className={`text-2xl font-bold ${dsptNeedsInput ? 'text-amber-700' : dsptSisa > 0 ? 'text-rose-600' : 'text-teal-700'}`}>
                {dsptNeedsInput ? 'Belum diinput' : `Rp ${rupiah(dsptSisa)}`}
              </p>
              {dsptNeedsInput && (
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Nominal DSPT belum tersedia dari bendahara komite. Pembayaran portal akan aktif setelah data tagihan diinput.
                </p>
              )}
            </div>

            <div className="flex justify-between items-end border-t border-slate-100 pt-4 mt-2">
              <div>
                <p className="text-slate-400 text-[10px] font-medium uppercase tracking-wide">Target</p>
                <p className="text-sm font-semibold text-slate-700 mt-0.5">{dsptNeedsInput ? '-' : `Rp ${rupiah(dsptTarget)}`}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-400 text-[10px] font-medium uppercase tracking-wide">Lunas</p>
                <p className={`text-sm font-semibold mt-0.5 ${dsptNeedsInput ? 'text-slate-500' : 'text-teal-700'}`}>
                  {dsptNeedsInput ? '-' : `Rp ${rupiah(dsptBayar + dsptDiskon)}`}
                </p>
              </div>
            </div>
            {hasDsptBill && (
              <Dialog
                open={paymentOpen}
                onOpenChange={(open) => {
                  setPaymentOpen(open)
                  if (!open) resetPaymentWizard()
                }}
              >
                <DialogTrigger asChild>
                  <button
                    data-tour-id="keuangan-pay-button"
                    disabled={!isTabReady('keuangan')}
                    className="h-11 w-full whitespace-nowrap rounded-lg bg-teal-700 px-4 text-sm font-bold text-white transition-colors hover:bg-teal-800 disabled:cursor-wait disabled:opacity-65"
                  >
                    {!isTabReady('keuangan') ? 'Menyiapkan metode bayar...' : 'Bayar DSPT'}
                  </button>
                </DialogTrigger>
                <DialogContent className="portal-dialog max-h-[92dvh] overflow-hidden rounded-2xl border border-[#D8D4CC] bg-[#FAF9F7] p-0 sm:max-w-md">
                  <DialogHeader className="border-b border-[#D8D4CC] bg-[#F2F0EC] p-5 text-left text-[#1A1A18]">
                    <DialogTitle className="text-lg font-medium tracking-[-0.02em]">Pembayaran DSPT</DialogTitle>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((step) => (
                        <div key={step} className={`h-1.5 rounded-full ${paymentStep >= step ? 'bg-[#C2522D]' : 'bg-[#D8D4CC]'}`} />
                      ))}
                    </div>
                  </DialogHeader>

                  <div className="max-h-[calc(92vh-104px)] overflow-y-auto p-5">
                    {paymentStep === 1 && (
                      <div data-tour-id="payment-step-amount" className="space-y-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Masukkan nominal pembayaran</p>
                          <p className="mt-1 text-xs leading-5 text-slate-500">Boleh membayar sebagian, melunasi sisa, atau membayar lebih besar dari sisa DSPT.</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Sisa DSPT</p>
                          <p className="mt-1 text-2xl font-bold text-rose-600">Rp {rupiah(dsptSisa)}</p>
                        </div>
                        <div>
                          <label className="text-xs font-bold uppercase tracking-wide text-slate-500">Nominal dibayar</label>
                          <div className="relative mt-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">Rp</span>
                            <input
                              inputMode="numeric"
                              value={paymentAmount ? rupiah(paymentAmountNumber) : ''}
                              onChange={(e) => setPaymentAmount(e.target.value.replace(/\D/g, ''))}
                              placeholder="0"
                              className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-base font-bold text-slate-900 outline-none focus:border-teal-700"
                            />
                          </div>
                          {paymentAmount && !isPaymentAmountValid && (
                            <p className="mt-2 text-xs font-medium text-rose-600">Nominal harus lebih dari 0.</p>
                          )}
                          {paymentAmount && isPaymentOverSisa && (
                            <p className="mt-2 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold leading-5 text-teal-800">
                              Nominal melebihi sisa DSPT. Setelah dikonfirmasi bendahara, target DSPT akan otomatis menjadi Rp {rupiah(paymentTargetAfterOverpay)}.
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {quickPaymentAmounts.map((item) => (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => setPaymentAmount(String(item.value))}
                              className="h-11 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:border-teal-700 hover:text-teal-900"
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={!isPaymentAmountValid}
                          onClick={continueToPayment}
                          className="h-11 w-full whitespace-nowrap rounded-lg bg-teal-700 px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Lanjut ke Pembayaran
                        </button>
                      </div>
                    )}

                    {paymentStep === 2 && (
                      <div data-tour-id="payment-step-method" className="space-y-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Pilih metode pembayaran</p>
                          <p className="mt-1 text-xs leading-5 text-slate-500">{komitePaymentSettings?.tingkat ? `Tujuan pembayaran untuk siswa kelas ${komitePaymentSettings.tingkat}.` : 'Tingkat kelas siswa belum tersedia. Silakan hubungi bendahara komite.'}</p>
                        </div>
                        {(hasQrisMethod || hasTransferMethod) ? (
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              hasQrisMethod ? { value: 'qris', label: 'QRIS', icon: QrCode } : null,
                              hasTransferMethod ? { value: 'transfer', label: 'Transfer', icon: Landmark } : null,
                            ].filter(Boolean).map((item: any) => {
                              const Icon = item.icon
                              const active = paymentMethod === item.value
                              return (
                                <button
                                  key={item.value}
                                  type="button"
                                  onClick={() => setPaymentMethod(item.value as 'qris' | 'transfer')}
                                  className={`flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3 text-xs font-bold ${active ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-200 bg-white text-slate-600'}`}
                                >
                                  <Icon className="h-4 w-4" />
                                  {item.label}
                                </button>
                              )
                            })}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm font-medium text-rose-700">
                            Metode pembayaran untuk tingkat siswa belum tersedia. Silakan hubungi bendahara komite.
                          </div>
                        )}
                        {paymentMethod === 'qris' && hasQrisMethod && (
                          <>
                            <Dialog>
                              <DialogTrigger asChild>
                                <button data-tour-id="payment-qris" type="button" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100" aria-label="Perbesar QRIS Komite">
                                  <img src={komiteQrisUrl} alt="QRIS Komite MAN 1 Tasikmalaya" className="mx-auto max-h-[260px] w-full rounded-lg object-contain bg-white" />
                                  <span className="mt-2 block text-center text-[11px] font-semibold text-slate-500">Ketuk gambar untuk memperbesar</span>
                                </button>
                              </DialogTrigger>
                              <DialogContent className="portal-dialog overflow-hidden rounded-2xl border border-[#D8D4CC] bg-[#FAF9F7] p-0 sm:max-w-xl">
                                <DialogHeader className="border-b border-slate-100 p-5">
                                  <DialogTitle className="text-lg font-semibold text-slate-800">QRIS Komite</DialogTitle>
                                </DialogHeader>
                                <div className="bg-slate-50 p-4">
                                  <img src={komiteQrisUrl} alt="QRIS Komite MAN 1 Tasikmalaya diperbesar" className="mx-auto max-h-[78vh] w-full rounded-xl object-contain bg-white" />
                                </div>
                              </DialogContent>
                            </Dialog>
                            <a
                              href={komiteQrisUrl}
                              download={`QRIS-komite-kelas-${komitePaymentSettings?.tingkat}.${komiteQrisUrl.match(/\.(png|jpe?g|webp)$/i)?.[1] || 'png'}`}
                              className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:border-teal-700 hover:text-teal-900"
                            >
                              <Download className="h-4 w-4" />
                              Download QRIS
                            </a>
                          </>
                        )}
                        <div className="grid gap-3">
                          {paymentMethod === 'qris' && hasQrisMethod && (
                            <div className="rounded-xl border border-slate-200 p-4">
                              <div className="flex items-start gap-3">
                                <QrCode className="mt-0.5 h-5 w-5 text-teal-700" />
                                <div>
                                  <p className="text-sm font-bold text-slate-800">QRIS Komite</p>
                                  <p className="text-xs text-slate-500">Gunakan QRIS di atas jika membayar dari e-wallet/mobile banking.</p>
                                </div>
                              </div>
                            </div>
                          )}
                          {paymentMethod === 'transfer' && hasTransferMethod && (
                            <p className="text-xs font-semibold text-slate-600">Pilih bank tujuan transfer:</p>
                          )}
                          {paymentMethod === 'transfer' && hasTransferMethod && activePaymentAccounts.map((account: any) => {
                            const isSelected = (selectedBankId || activePaymentAccounts[0]?.id) === account.id
                            return (
                              <div key={account.id} className="space-y-1">
                                <button
                                  type="button"
                                  data-tour-id="payment-transfer"
                                  onClick={() => setSelectedBankId(account.id)}
                                  className={`w-full rounded-xl border p-4 text-left transition ${isSelected ? 'border-sky-500 ring-2 ring-sky-200 bg-sky-50' : 'border-slate-200'}`}
                                >
                                  <div className="flex items-start gap-3">
                                    <Landmark className={`mt-0.5 h-5 w-5 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} />
                                    <div>
                                      <p className="text-sm font-bold text-slate-800">{account.bankLabel}: {account.rekening}</p>
                                      <p className="mt-1 text-xs text-slate-500">a.n. {account.atasNama}</p>
                                      <p className="mt-1 text-xs text-slate-500">Nominal DSPT: Rp {rupiah(paymentAmountNumber)}</p>
                                    </div>
                                  </div>
                                </button>
                                <button type="button" className="min-h-9 px-2 text-xs font-semibold text-teal-700" onClick={async () => {
                                  setSelectedBankId(account.id)
                                  try {
                                    await navigator.clipboard.writeText(account.rekening)
                                    setCopyAccountMessage('Nomor rekening berhasil disalin.')
                                  } catch {
                                    setCopyAccountMessage('Nomor rekening belum dapat disalin. Silakan salin secara manual.')
                                  }
                                }}>Salin nomor rekening {account.bankLabel}</button>
                              </div>
                            )
                          })}
                          {paymentMethod === 'transfer' && copyAccountMessage && <p role="status" className="text-xs text-slate-600">{copyAccountMessage}</p>}
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setPaymentStep(1)} className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700">
                            <ArrowLeft className="mr-1 inline h-4 w-4" />
                            Kembali
                          </button>
                          <button data-tour-id="payment-paid-button" type="button" onClick={startSubmission} disabled={paymentSubmitting || (!hasQrisMethod && !hasTransferMethod)} className="h-11 flex-1 whitespace-nowrap rounded-lg bg-teal-700 px-3 text-sm font-bold text-white disabled:opacity-50">
                            {paymentSubmitting ? 'Mencatat...' : 'Saya Sudah Bayar'}
                          </button>
                        </div>
                        {paymentMessage && <p className="text-xs font-medium text-rose-600">{paymentMessage}</p>}
                      </div>
                    )}

                    {paymentStep === 3 && (
                      <div data-tour-id="payment-step-proof" className="space-y-4">
                        <div className="rounded-xl border border-teal-100 bg-teal-50 p-4">
                          <p className="text-sm font-bold text-teal-900">Upload bukti pembayaran</p>
                          <p className="mt-2 text-xs leading-5 text-teal-800">Bukti akan masuk ke bendahara komite untuk dikonfirmasi. Transaksi resmi dibuat setelah bukti disetujui.</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
                          <div className="flex justify-between gap-3">
                            <span className="text-slate-500">Nama siswa</span>
                            <span className="text-right font-semibold">{profil.nama_lengkap}</span>
                          </div>
                          <div className="mt-2 flex justify-between gap-3">
                            <span className="text-slate-500">Kelas</span>
                            <span className="text-right font-semibold">{kelasLabel}</span>
                          </div>
                          <div className="mt-2 flex justify-between gap-3">
                            <span className="text-slate-500">Nominal</span>
                            <span className="text-right font-semibold">Rp {rupiah(paymentAmountNumber)}</span>
                          </div>
                          <div className="mt-2 flex justify-between gap-3">
                            <span className="text-slate-500">Metode</span>
                            <span className="text-right font-semibold">{paymentMethod === 'qris' ? 'QRIS' : 'Transfer'}</span>
                          </div>
                        </div>
                        <label className="block cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-teal-500">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleProofFile(e.target.files?.[0])}
                          />
                          {proofPreviewUrl ? (
                            <img src={proofPreviewUrl} alt="Preview bukti pembayaran" className="mx-auto max-h-56 w-full rounded-lg object-contain bg-white" />
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-slate-500">
                              <ImageIcon className="h-8 w-8" />
                              <span className="text-xs font-semibold">Pilih foto/screenshot bukti transfer</span>
                              <span className="text-[11px]">Gambar otomatis dikompres menjadi WebP.</span>
                            </div>
                          )}
                        </label>
                        <button
                          data-tour-id="payment-upload-button"
                          type="button"
                          disabled={!proofFile || !currentSubmissionId || paymentSubmitting}
                          onClick={submitProof}
                          className="flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {paymentSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                          {paymentSubmitting ? 'Mengupload...' : 'Upload Bukti'}
                        </button>
                        {paymentMessage && (
                          <p className={`rounded-xl px-3 py-2 text-xs font-medium ${paymentMessage.includes('berhasil') ? 'bg-teal-50 text-teal-800' : 'bg-rose-50 text-rose-600'}`}>
                            {paymentMessage}
                          </p>
                        )}
                        <button type="button" onClick={() => setPaymentOpen(false)} className="h-11 w-full whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700">
                          Tutup
                        </button>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {sppSisa > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <div className="relative z-10 flex flex-col h-full justify-between gap-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-semibold text-slate-800">Tunggakan SPP</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  SPP bulanan sudah tidak diberlakukan. Tunggakan ini hanya berlaku untuk siswa/angkatan sebelum kebijakan penghapusan kewajiban SPP. Penyelesaian dapat dilakukan via WhatsApp komite atau datang langsung ke sekolah.
                </p>
              </div>

              <div className="flex items-end justify-between bg-slate-50 border border-slate-100 p-4 rounded-xl">
                <div>
                  <p className="text-slate-500 text-[10px] font-medium uppercase tracking-wide mb-1">Total Tagihan Awal</p>
                  <p className="text-lg font-bold text-slate-800">Rp {rupiah(sppNominal)}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-500 text-[10px] font-medium uppercase tracking-wide mb-1">Sisa Tunggakan</p>
                  <p className="text-xl font-bold text-rose-600">Rp {rupiah(sppSisa)}</p>
                </div>
              </div>

              <a
                href={sppWaUrl}
                target="_blank"
                className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-4 text-sm font-bold text-teal-850 hover:bg-teal-100"
              >
                <MessageCircle className="h-4 w-4" />
                Hubungi Komite
              </a>
            </div>
          </div>
        )}
      </div>

      {tabErrors.keuangan ? (
        <PortalTabRetryCard message={tabErrors.keuangan} onRetry={() => void loadTabData('keuangan', true)} />
      ) : !isTabReady('keuangan') ? (
        <PortalTabSkeleton variant="keuangan-detail" />
      ) : (
        <>
          <div data-tour-id="keuangan-submissions" className="pt-2">
        <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide ml-1 mb-1">Pengajuan Pembayaran DSPT</h2>
        <p className="text-xs text-slate-500 leading-5 ml-1 mb-3">
          Bukti yang sudah diupload akan diperiksa bendahara komite sebelum kuitansi diterbitkan.
        </p>
        <div className="space-y-3">
          {(paymentSubmissions?.results || []).length === 0 ? (
            <div className="text-center py-6 bg-white border border-slate-200 border-dashed rounded-2xl">
              <p className="text-sm text-slate-500">Belum ada pengajuan pembayaran.</p>
            </div>
          ) : (paymentSubmissions.results || []).map((s: any) => {
            const statusLabel: Record<string, string> = {
              belum_upload: 'Belum upload',
              menunggu_konfirmasi: 'Menunggu konfirmasi',
              terkonfirmasi: 'Terkonfirmasi',
              ditolak: 'Ditolak',
            }
            const statusClass: Record<string, string> = {
              belum_upload: 'bg-amber-50 text-amber-700',
              menunggu_konfirmasi: 'bg-sky-50 text-sky-700',
              terkonfirmasi: 'bg-[#EEF7F1] text-[#246142]',
              ditolak: 'bg-rose-50 text-rose-700',
            }
            const canUpload = s.status === 'belum_upload' || s.status === 'ditolak' || s.status === 'menunggu_konfirmasi'
            return (
              <StandardCard key={s.id} className="space-y-3 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">DSPT - Rp {rupiah(Number(s.jumlah || 0))}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{formatDateTimeWIB(s.created_at)} WIB - {s.metode_bayar === 'qris' ? 'QRIS' : 'Transfer'}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClass[s.status] || 'bg-slate-100 text-slate-600'}`}>
                    {statusLabel[s.status] || s.status}
                  </span>
                </div>
                {s.status === 'ditolak' && s.reject_reason && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">Alasan: {s.reject_reason}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  {s.bukti_url && (
                    <Dialog>
                      <DialogTrigger asChild>
                        <button type="button" className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700">
                          <ImageIcon className="h-3.5 w-3.5" />
                          Lihat Bukti
                        </button>
                      </DialogTrigger>
                      <DialogContent className="portal-dialog overflow-hidden rounded-2xl border border-[#D8D4CC] bg-[#FAF9F7] p-0 sm:max-w-xl">
                        <DialogHeader className="border-b border-slate-100 p-5">
                          <DialogTitle className="text-lg font-semibold text-slate-800">Bukti Pembayaran</DialogTitle>
                        </DialogHeader>
                        <div className="bg-slate-50 p-4">
                          <img src={s.bukti_url} alt="Bukti pembayaran DSPT" className="mx-auto max-h-[78vh] w-full rounded-xl object-contain bg-white" />
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                  {canUpload && (
                    <button
                      type="button"
                      onClick={() => openProofUpload(s)}
                      className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-800"
                    >
                      {s.bukti_url ? <RefreshCw className="h-3.5 w-3.5" /> : <UploadCloud className="h-3.5 w-3.5" />}
                      {s.bukti_url ? 'Ganti Bukti' : 'Upload Bukti'}
                    </button>
                  )}
                  {s.status === 'terkonfirmasi' && s.transaksi_id && (
                    <a
                      href={`/portal-ortu/kuitansi/${s.transaksi_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Kuitansi
                    </a>
                  )}
                </div>
              </StandardCard>
            )
          })}
        </div>
      </div>

      <div data-tour-id="keuangan-receipts" className="pt-2">
        <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide ml-1 mb-1">Riwayat Pembayaran Terkonfirmasi</h2>
        <p className="text-xs text-slate-500 leading-5 ml-1 mb-3">
          Pembayaran DSPT/SPP akan muncul di sini setelah diverifikasi dan dicatat oleh komite.
        </p>
        <div className="space-y-3">
          {(transaksiTerbaru.results || []).length === 0 ? (
            <div className="text-center py-6 bg-white border border-slate-200 border-dashed rounded-2xl">
              <p className="text-sm text-slate-500">Belum ada pembayaran terkonfirmasi.</p>
            </div>
          ) : (transaksiTerbaru.results || []).map((t: any, i: number) => (
            <StandardCard key={`${t.nomor_kuitansi}-${i}`} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-teal-50 rounded-full text-teal-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">{t.kategori}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{t.nomor_kuitansi}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t.tanggal_bayar && t.tanggal_bayar !== dateInputWIB(t.created_at)
                      ? formatDateWIB(t.tanggal_bayar, { day: 'numeric', month: 'short', year: 'numeric' })
                      : `${formatDateTimeWIB(t.created_at)} WIB`} • {t.metode_bayar}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <p className="text-sm font-bold text-slate-800">Rp {rupiah(Number(t.jumlah_total || 0))}</p>
                <a
                  href={`/portal-ortu/kuitansi/${t.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-bold text-teal-800 hover:bg-teal-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Kuitansi
                </a>
              </div>
            </StandardCard>
          ))}
        </div>
      </div>
        </>
      )}
    </motion.div>
  )

  const renderSaran = () => {
    const statusMeta: Record<string, { label: string; className: string }> = {
      baru: { label: 'Baru', className: 'bg-rose-50 text-rose-700 border-rose-100' },
      dibaca: { label: 'Dibaca', className: 'bg-sky-50 text-sky-700 border-sky-100' },
      diproses: { label: 'Diproses', className: 'bg-amber-50 text-amber-700 border-amber-100' },
      selesai: { label: 'Selesai', className: 'border-[#BFD7C8] bg-[#EEF7F1] text-[#246142]' },
    }

    return (
      <motion.div
        key="saran"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.3 }}
        className="portal-tab-panel space-y-5"
      >
        <PortalPageHeader
          tourId="saran-hero"
          title="Kotak saran"
          description="Masukan diteruskan kepada pimpinan madrasah dan Tata Usaha untuk ditindaklanjuti."
          Icon={MessageSquareText}
        />

        <StandardCard data-tour-id="saran-form" className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">Form Saran</h2>
            <p className="mt-1 text-xs text-slate-500">Isi kategori, judul, dan saran secara singkat namun jelas.</p>
          </div>
          <div className="grid gap-3">
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Kategori</span>
              <select
                value={suggestionCategory}
                onChange={(event) => setSuggestionCategory(event.target.value)}
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-teal-500"
              >
                <option value="">Pilih kategori</option>
                {PARENT_SUGGESTION_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Judul</span>
              <input
                value={suggestionTitle}
                onChange={(event) => setSuggestionTitle(event.target.value)}
                maxLength={120}
                placeholder="Contoh: Perbaikan fasilitas parkir"
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-teal-500"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Isi saran</span>
              <textarea
                value={suggestionMessage}
                onChange={(event) => setSuggestionMessage(event.target.value)}
                maxLength={2000}
                rows={6}
                placeholder="Tuliskan saran Bapak/Ibu..."
                className="resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-teal-500"
              />
              <span className="text-right text-[11px] text-slate-400">{suggestionMessage.length}/2000</span>
            </label>
          </div>
          {suggestionFeedback && (
            <p className={`rounded-xl px-3 py-2 text-xs font-semibold ${suggestionFeedback.startsWith('Terima kasih') ? 'bg-teal-50 text-teal-800' : 'bg-rose-50 text-rose-700'}`}>
              {suggestionFeedback}
            </p>
          )}
          <button
            data-tour-id="saran-submit"
            type="button"
            onClick={submitSuggestion}
            disabled={suggestionSubmitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-teal-700 px-4 text-sm font-bold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {suggestionSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Kirim Saran
          </button>
        </StandardCard>

        <div data-tour-id="saran-history" className="space-y-3">
          <div className="ml-1">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-800">Saran Saya</h2>
            <p className="mt-1 text-xs text-slate-500">Riwayat saran dan status tindak lanjut dari sekolah.</p>
          </div>
          {tabErrors.saran ? (
            <PortalTabRetryCard message={tabErrors.saran} onRetry={() => void loadTabData('saran', true)} />
          ) : !isTabReady('saran') ? (
            <PortalTabSkeleton variant="saran-list" />
          ) : suggestionRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-8 text-center">
              <p className="text-sm text-slate-500">Belum ada saran yang dikirim.</p>
            </div>
          ) : suggestionRows.map((item: any) => {
            const meta = statusMeta[item.status] || statusMeta.baru
            return (
              <StandardCard key={item.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600">{item.category}</span>
                    <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.className}`}>{meta.label}</span>
                  </div>
                  <span className="text-[11px] text-slate-400">{formatDateTimeWIB(item.created_at)} WIB</span>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{item.title}</h3>
                  <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">{item.message}</p>
                </div>
              </StandardCard>
            )
          })}
        </div>
      </motion.div>
    )
  }

  const renderDokumentasi = () => (
    <motion.div
      key="dokumentasi"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="portal-tab-panel space-y-5"
    >
      <PortalPageHeader
        title="Dokumentasi"
        description="Baca panduan penggunaan fitur portal sesuai layanan yang tersedia untuk orang tua."
        Icon={CircleHelp}
      />

      {tabErrors.dokumentasi ? (
        <PortalTabRetryCard message={tabErrors.dokumentasi} onRetry={() => void loadTabData('dokumentasi', true)} />
      ) : !isTabReady('dokumentasi') ? (
        <PortalTabSkeleton variant="dokumentasi" />
      ) : (
        <>
          {docsRows.length > 0 && (
        <label data-tour-id="docs-list" className="grid gap-1.5 md:hidden">
          <span className="text-xs font-semibold text-[#6B6B63]">Pilih panduan</span>
          <select
            value={selectedDoc?.id || ''}
            onChange={(event) => setSelectedDocId(event.target.value)}
            className="h-11 w-full rounded-lg border border-[#D8D4CC] bg-white px-3 text-sm font-semibold text-[#1A1A18] outline-none focus:border-[#C2522D]"
          >
            {docsRows.map((article: any) => <option key={article.id} value={article.id}>{article.title}</option>)}
          </select>
        </label>
      )}

      <div className="grid gap-4 md:grid-cols-[240px_minmax(0,1fr)]">
        <div data-tour-id="docs-list" className="hidden space-y-2 md:block">
          {docsRows.length === 0 ? (
            <StandardCard className="text-center text-sm text-slate-500">Belum ada dokumentasi yang tersedia.</StandardCard>
          ) : docsRows.map((article: any) => {
            const active = selectedDoc?.id === article.id
            return (
              <button
                key={article.id}
                type="button"
                onClick={() => setSelectedDocId(article.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${active
                    ? 'border-teal-200 bg-teal-50 text-teal-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
              >
                <p className="text-sm font-bold leading-snug">{article.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{article.summary}</p>
              </button>
            )
          })}
        </div>

        <StandardCard data-tour-id="docs-content" className="min-w-0">
          {selectedDoc ? (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Panduan</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{selectedDoc.title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">{selectedDoc.summary}</p>
              </div>
              <MarkdownViewer content={selectedDoc.content_md} compact />
            </div>
          ) : (
            <p className="text-sm text-slate-500">Pilih dokumentasi untuk dibaca.</p>
          )}
        </StandardCard>
      </div>
        </>
      )}
    </motion.div>
  )

  const renderAccount = () => (
    <motion.div
      key="account"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="portal-tab-panel space-y-5"
    >
      <PortalPageHeader
        title="Pengaturan akun"
        description="Kelola nomor WhatsApp orang tua dan keamanan akun portal."
        Icon={Settings}
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
        <section data-tour-id="account-contact" className="min-w-0 rounded-2xl border border-[#D8D4CC] bg-[#F2F0EC] p-4 sm:p-5">
          <ParentWhatsAppForm initialNumber={profil.nomor_whatsapp || ''} />
        </section>
        <section data-tour-id="account-security" className="min-w-0 rounded-2xl border border-[#D8D4CC] bg-[#F2F0EC] p-4 sm:p-5">
          <ChangePasswordForm />
        </section>
      </div>
    </motion.div>
  )

  return (
    <div className="portal-root relative min-h-[100dvh] overflow-x-hidden bg-[#FAF9F7] text-[#1A1A18] [color-scheme:light]">
      <PushNotificationBanner audience="parent" />
      <style dangerouslySetInnerHTML={{
        __html: `
        .portal-root,
        .portal-dialog {
          font-family: 'Styrene A', 'Styrene B', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          color-scheme: light;
          --portal-canvas: #FAF9F7;
          --portal-surface: #F2F0EC;
          --portal-surface-strong: #E8E5E0;
          --portal-border: #D8D4CC;
          --portal-ink: #1A1A18;
          --portal-muted: #6B6B63;
          --portal-primary: #C2522D;
          --portal-primary-hover: #A8421F;
        }
        .pb-safe { padding-bottom: env(safe-area-inset-bottom); }
        .portal-sidebar { display: none; }
        .portal-main { margin-left: 0; }
        .portal-mobile-header { display: flex; }
        .portal-bottom-nav { display: block; }
        .portal-tab-panel { padding-bottom: 6rem; }
        .portal-student-photo img { object-position: center 18%; }
        .portal-root :focus-visible,
        .portal-dialog :focus-visible { outline-color: #C2522D; }
        :is(.portal-root,.portal-dialog) .bg-slate-50,
        :is(.portal-root,.portal-dialog) .bg-slate-100 { background-color: #F2F0EC; }
        :is(.portal-root,.portal-dialog) .border-slate-100,
        :is(.portal-root,.portal-dialog) .border-slate-200,
        :is(.portal-root,.portal-dialog) .border-slate-300 { border-color: #D8D4CC; }
        :is(.portal-root,.portal-dialog) .text-slate-900,
        :is(.portal-root,.portal-dialog) .text-slate-800,
        :is(.portal-root,.portal-dialog) .text-slate-700 { color: #1A1A18; }
        :is(.portal-root,.portal-dialog) .text-slate-600,
        :is(.portal-root,.portal-dialog) .text-slate-500,
        :is(.portal-root,.portal-dialog) .text-slate-400 { color: #6B6B63; }
        :is(.portal-root,.portal-dialog) .bg-teal-700 { background-color: #C2522D; }
        :is(.portal-root,.portal-dialog) .hover\\:bg-teal-800:hover { background-color: #A8421F; }
        :is(.portal-root,.portal-dialog) .bg-teal-50,
        :is(.portal-root,.portal-dialog) .bg-teal-100 { background-color: #F2F0EC; }
        :is(.portal-root,.portal-dialog) .text-teal-700,
        :is(.portal-root,.portal-dialog) .text-teal-800,
        :is(.portal-root,.portal-dialog) .text-teal-850,
        :is(.portal-root,.portal-dialog) .text-teal-900,
        :is(.portal-root,.portal-dialog) .text-teal-950 { color: #C2522D; }
        :is(.portal-root,.portal-dialog) .border-teal-100,
        :is(.portal-root,.portal-dialog) .border-teal-200 { border-color: #D8D4CC; }
        :is(.portal-root,.portal-dialog) .bg-indigo-50 { background-color: #F2F0EC; }
        :is(.portal-root,.portal-dialog) .text-indigo-500,
        :is(.portal-root,.portal-dialog) .text-indigo-600,
        :is(.portal-root,.portal-dialog) .text-indigo-700,
        :is(.portal-root,.portal-dialog) .text-indigo-800 { color: #C2522D; }
        :is(.portal-root,.portal-dialog) .border-indigo-100 { border-color: #D8D4CC; }
        @media (min-width: 1024px) {
          .portal-sidebar { display: flex; }
          .portal-main { margin-left: 264px; }
          .portal-mobile-header { display: none; }
          .portal-bottom-nav { display: none; }
          .portal-tab-panel { padding-bottom: 2rem; }
        }
        @media (prefers-reduced-motion: reduce) {
          .portal-root *, .portal-root *::before, .portal-root *::after,
          .portal-dialog *, .portal-dialog *::before, .portal-dialog *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}} />

      {/* Desktop Sidebar */}
      <aside className="portal-sidebar fixed left-0 top-0 z-40 h-[100dvh] w-[264px] flex-col overflow-y-auto border-r border-[#D8D4CC] bg-[#F2F0EC] py-6">
        <div className="mb-8 flex items-center gap-3 px-6">
          <img src="/logokemenag.png" alt="Kemenag" className="h-8 w-auto object-contain" />
          <h2 className="whitespace-nowrap text-lg font-medium tracking-[-0.025em] text-[#1A1A18]">MANSATAS <span className="text-[#6B6B63]">App</span></h2>
        </div>

        <nav className="flex flex-col gap-1 px-4 flex-1">
          <p className="mb-2 mt-4 px-3 text-xs font-semibold text-[#6B6B63]">Menu orang tua</p>
          {[
            { id: 'beranda', label: 'Beranda', Icon: House },
            { id: 'biodata', label: 'Biodata Siswa', Icon: IdentificationCard },
            { id: 'jadwal', label: 'Jadwal Kelas', Icon: CalendarDays },
            { id: 'kehadiran', label: 'Kehadiran', Icon: BookOpenCheck },
            ...(disciplineEnabled ? [{ id: 'kedisiplinan', label: 'Kedisiplinan', Icon: ShieldAlert }] : []),
            { id: 'nilai', label: 'Akademik', Icon: GraduationCap },
            { id: 'psikotes', label: 'Hasil Psikotes', Icon: Brain },
            { id: 'keuangan', label: 'Keuangan', Icon: Wallet },
            { id: 'saran', label: 'Kotak Saran', Icon: MessageSquareText },
            { id: 'dokumentasi', label: 'Dokumentasi', Icon: CircleHelp },
          ].map(({ id, label, Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                onMouseEnter={() => prefetchTab(id)}
                onFocus={() => prefetchTab(id)}
                onClick={() => changeTab(id)}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#C2522D] ${isActive
                    ? 'bg-white text-[#C2522D] shadow-sm'
                    : 'text-[#6B6B63] hover:bg-white hover:text-[#1A1A18]'
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate whitespace-nowrap">{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="mt-6 space-y-2 border-t border-[#D8D4CC] px-4 pt-6">
          <button
            type="button"
            onClick={() => changeTab('account')}
            aria-current={activeTab === 'account' ? 'page' : undefined}
            className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'account'
                ? 'bg-white text-[#C2522D] shadow-sm'
                : 'text-[#6B6B63] hover:bg-white hover:text-[#1A1A18]'
              }`}
          >
            <Settings className="h-4 w-4" />
            Pengaturan akun
          </button>
          <button
            type="button"
            onClick={startPortalTour}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#6B6B63] transition-colors hover:bg-white hover:text-[#1A1A18]"
          >
            <CircleHelp className="h-4 w-4" />
            Panduan Halaman
          </button>
          <form action="/api/auth/sign-out" method="post">
            <input type="hidden" name="push_endpoint" />
            <button className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#A63D32] transition-colors hover:bg-[#FFF1EF]">
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <main className="portal-main flex min-h-[100dvh] flex-col">
        {/* Top Header Mobile */}
        <header className="portal-mobile-header sticky top-0 z-30 items-center justify-between border-b border-[#D8D4CC] bg-[#FAF9F7]/94 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <img src="/logokemenag.png" alt="Kemenag" className="h-7 w-auto object-contain" />
            <p className="whitespace-nowrap text-base font-medium tracking-[-0.02em] text-[#1A1A18]">MANSATAS <span className="text-[#6B6B63]">App</span></p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={refreshPortal}
              disabled={isRefreshing}
              aria-label="Muat ulang data portal"
              title="Muat ulang data"
              className="grid h-11 w-11 place-items-center rounded-lg text-[#6B6B63] transition-colors hover:bg-[#F2F0EC] hover:text-[#C2522D] disabled:cursor-wait disabled:opacity-60"
            >
              <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={startPortalTour}
              aria-label="Buka panduan halaman"
              className="relative grid h-11 w-11 place-items-center rounded-lg text-[#6B6B63] transition-colors hover:bg-[#F2F0EC] hover:text-[#C2522D]"
            >
              <CircleHelp className="h-5 w-5" />
            </button>
            <form action="/api/auth/sign-out" method="post">
              <input type="hidden" name="push_endpoint" />
              <button className="grid h-11 w-11 place-items-center rounded-lg text-[#A63D32] transition-colors hover:bg-[#FFF1EF]">
                <LogOut className="h-5 w-5" />
              </button>
            </form>
          </div>
        </header>

        {/* Content Box */}
        <div className="mx-auto w-full max-w-[1100px] flex-1 px-4 pb-4 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:py-8">
          <AnimatePresence mode="wait">
            {activeTab === 'beranda' && renderBeranda()}
            {activeTab === 'biodata' && (
              <PortalBiodataSection
                profil={profil}
                kelasLabel={kelasLabel}
                onGoToSaran={() => changeTab('saran')}
              />
            )}
            {activeTab === 'notifications' && renderNotifications()}
            {activeTab === 'jadwal' && renderJadwal()}
            {activeTab === 'kehadiran' && renderKehadiran()}
            {activeTab === 'kedisiplinan' && disciplineEnabled && renderKedisiplinan()}
            {activeTab === 'nilai' && renderNilai()}
            {activeTab === 'psikotes' && (
              tabErrors.psikotes ? (
                <PortalTabRetryCard message={tabErrors.psikotes} onRetry={() => void loadTabData('psikotes', true)} />
              ) : !isTabReady('psikotes') ? (
                <PortalTabSkeleton variant="psikotes" />
              ) : (
                <PortalPsikotesSection
                  psikotesData={psikotesData}
                  siswaNama={profil.nama_lengkap || '-'}
                  kelasLabel={kelasLabel}
                />
              )
            )}
            {activeTab === 'keuangan' && renderKeuangan()}
            {activeTab === 'saran' && renderSaran()}
            {activeTab === 'dokumentasi' && renderDokumentasi()}
            {activeTab === 'account' && renderAccount()}
          </AnimatePresence>
        </div>
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        onChange={changeTab}
        onPrefetch={prefetchTab}
        onStartTour={startPortalTour}
        disciplineEnabled={disciplineEnabled}
      />
      <PortalFinanceReminderDialog
        open={financeReminderOpen}
        onOpenChange={setFinanceReminderOpen}
        siswaNama={profil.nama_lengkap || '-'}
        kelasLabel={kelasLabel}
        dsptRemaining={dsptRemaining}
        sppRemaining={sppRemaining}
        totalSisaTagihan={totalSisaTagihan}
        pendingConfirmationTotal={pendingConfirmationTotal}
        onGoToKeuangan={() => changeTab('keuangan')}
      />
      <PortalTour
        open={tourOpen}
        steps={activeTourSteps}
        onClose={closePortalTour}
        onStepChange={handleTourStepChange}
      />
    </div>
  )
}
