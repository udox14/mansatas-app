import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/utils/auth/server'
import { getDB } from '@/utils/db-server'
import { nowWIB } from '@/lib/time'
import { checkFeatureAccess, getUserRoles } from '@/lib/features'
import { getAccessibleWaliKelasClasses } from '@/lib/wali-kelas-attendance'
import { PageHeader } from '@/components/layout/page-header'
import { KelasBinaanDashboard, type KelasBinaanView } from '@/components/dashboard/KelasBinaanDashboard'
import { KelasSelector } from './components/kelas-selector'
import { getUnreadStaffNotificationCount } from '@/lib/staff-notification-inbox'

export const metadata = { title: 'Kelas Binaan - MANSATAS App' }
export const dynamic = 'force-dynamic'

const ROLE_COLOR: Record<string, string> = {
  super_admin: 'blue',
  admin_tu: 'blue',
  kepsek: 'purple',
  wakamad: 'cyan',
  wali_kelas: 'amber',
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super Admin',
  admin_tu: 'Admin Tata Usaha',
  kepsek: 'Kepala Madrasah',
  wakamad: 'Wakil Kepala Madrasah',
  wali_kelas: 'Wali Kelas',
}

const KELAS_BINAAN_VIEWS: KelasBinaanView[] = ['home', 'keputusan', 'siswa', 'rekap', 'perhatian', 'catatan']

export default async function KelasBinaanPage({
  searchParams,
}: {
  searchParams: Promise<{ kelas?: string; risiko?: string; view?: string; edit?: string; siswa?: string; tanggal?: string }>
}) {
  const { kelas: kelasId, risiko, view, edit, siswa, tanggal } = await searchParams
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const db = await getDB()
  const [roles, allowed] = await Promise.all([getUserRoles(db, user.id), checkFeatureAccess(db, user.id, 'kelas-binaan')])
  // Akses modul mengikuti Manajemen Fitur; daftar kelas tetap dibatasi (admin: semua, lainnya: kelas wali/pengganti).
  if (!allowed) redirect('/dashboard')

  const [freshUser, taAktif, kelasList] = await Promise.all([
    db.prepare('SELECT nama_lengkap, role, avatar_url FROM "user" WHERE id = ?')
      .bind(user.id).first<{ nama_lengkap: string; role: string; avatar_url: string | null }>(),
    db.prepare('SELECT id, nama, semester FROM tahun_ajaran WHERE is_active = 1 LIMIT 1')
      .first<{ id: string; nama: string; semester: number }>(),
    getAccessibleWaliKelasClasses(db, user.id, roles, tanggal),
  ])

  if (kelasList.length === 0) {
    return (
      <div className="space-y-4 pb-12">
        <PageHeader
          title="Kelas Binaan"
          description="Pantau kehadiran harian, koreksi absensi bila diperlukan, dan tindak lanjut siswa binaan dari satu halaman."
        />
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
          Anda belum tercatat sebagai wali kelas atau pengganti wali kelas, sehingga belum ada kelas binaan yang dapat ditampilkan.
        </div>
      </div>
    )
  }
  const unreadNotifications = await getUnreadStaffNotificationCount(db,user.id)

  const selectedKelasId = kelasId && kelasList.some(item => item.id === kelasId)
    ? kelasId
    : kelasList[0].id

  const wib = nowWIB()
  const hour = wib.getUTCHours()
  const sapaan = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam'
  const userRole = freshUser?.role || (user as any).role || 'wali_kelas'
  const namaLengkap = freshUser?.nama_lengkap || (user as any).nama_lengkap || user.name || 'Pengguna'
  const namaDepan = namaLengkap.split(' ')[0]
  const avatarUrl = freshUser?.avatar_url ?? null
  const isWaliKelasOnly =
    !roles.some(role => ['super_admin', 'admin_tu', 'kepsek', 'wakamad'].includes(role))
  const activeView: KelasBinaanView = KELAS_BINAAN_VIEWS.includes(view as KelasBinaanView)
    ? view as KelasBinaanView
    : 'home'
  const buildKelasHref = (nextKelasId: string) => {
    const params = new URLSearchParams({ kelas: nextKelasId, view: activeView })
    if (risiko) params.set('risiko', risiko)
    if (edit === '1') params.set('edit', '1')
    if (tanggal) params.set('tanggal', tanggal)
    return `/dashboard/kelas-binaan?${params.toString()}`
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500 pb-12">
      <PageHeader
        title="Kelas Binaan"
        description="Pantau kehadiran harian, koreksi absensi bila diperlukan, dan tindak lanjut siswa binaan dari satu halaman."
      />

      {kelasList.length > 1 && (
        isWaliKelasOnly ? (
          <div className="rounded-xl border border-surface bg-surface shadow-sm p-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Pilih Kelas</p>
            <div className="flex flex-wrap gap-2">
              {kelasList.map(item => (
                <Link
                  key={item.id}
                  href={buildKelasHref(item.id)}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    item.id === selectedKelasId
                      ? 'border-amber-300 bg-amber-50 text-amber-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <KelasSelector
            kelasList={kelasList.map(({ id, label }) => ({ id, label }))}
            selectedKelasId={selectedKelasId}
            view={activeView}
            risiko={risiko}
            quickEdit={edit === '1'}
            tanggal={tanggal}
          />
        )
      )}

      <KelasBinaanDashboard
        userId={user.id}
        unreadNotifications={unreadNotifications}
        nama={namaLengkap}
        namaDepan={namaDepan}
        avatarUrl={avatarUrl}
        roleLabel={ROLE_LABEL[userRole] ?? 'Wali Kelas'}
        roleColor={ROLE_COLOR[userRole] ?? 'amber'}
        sapaan={sapaan}
        taAktif={taAktif ?? null}
        kelasIdOverride={selectedKelasId}
        riskFilter={risiko || 'all'}
        view={activeView}
        decisionDate={tanggal || null}
        quickEdit={edit === '1'}
        noteStudentId={siswa || null}
        showWelcome={false}
        showTopCards={false}
        showFeatureShortcuts={false}
      />
    </div>
  )
}
