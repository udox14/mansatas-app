// Lokasi: app/dashboard/analitik/page.tsx
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { LineChart } from 'lucide-react'
import { getCurrentUser } from '@/utils/auth/server'
import { parseJsonCol } from '@/utils/db'
import { getDB } from '@/utils/db-server'
import { checkFeatureAccess, getUserRoles } from '@/lib/features'
import { buildMapelLookup, canonicalizeNilaiSemester } from '@/lib/rekap-nilai-mapel'
import {
  computeAnalitikSiswa,
  normalizePengaturan,
  type AnalitikSiswaRaw,
} from '@/lib/analitik-kelulusan'
import {
  loadSnbpAnnouncementData,
  resolveAnalitikClassScope,
  type AnalitikScopeContext,
  type SnbpCandidateRow,
} from '@/lib/snbp-announcement'
import { PageHeader } from '@/components/layout/page-header'
import { PageLoading } from '@/components/layout/page-loading'
import { AnalitikClient, type AnalitikGlobalSummary } from './components/analitik-client'

export const metadata = { title: 'Analitik Kelulusan - MANSATAS App' }
export const dynamic = 'force-dynamic'

async function AnalitikDataFetcher({
  scope,
}: {
  scope: AnalitikScopeContext
}) {
  const db = await getDB()

  const [pengaturan, mapelResult, siswaResult, snbpBundle] = await Promise.all([
    db.prepare("SELECT * FROM pengaturan_akademik WHERE id = 'global'").first<any>(),
    db
      .prepare('SELECT id, nama_mapel, kode_mapel FROM mata_pelajaran ORDER BY nama_mapel')
      .all<{ id: string; nama_mapel: string; kode_mapel: string | null }>(),
    db
      .prepare(`
        SELECT s.id, s.nisn, s.nama_lengkap, s.kelas_id,
          k.tingkat, k.kelompok, k.nomor_kelas,
          rn.nilai_smt1, rn.nilai_smt2, rn.nilai_smt3, rn.nilai_smt4, rn.nilai_smt5, rn.nilai_um
        FROM siswa s
        JOIN kelas k ON s.kelas_id = k.id
        LEFT JOIN rekap_nilai_akademik rn ON rn.siswa_id = s.id
        WHERE k.tingkat = 12 AND s.status = 'aktif'
        ORDER BY s.nama_lengkap
      `)
      .all<any>(),
    loadSnbpAnnouncementData(db, scope),
  ])

  const mapelList = mapelResult.results || []
  const mapelLookup = buildMapelLookup(mapelList)

  const parsedPengaturan = normalizePengaturan(
    pengaturan
      ? {
          mapel_snbp: parseJsonCol<string[]>(pengaturan.mapel_snbp, []),
          mapel_span: parseJsonCol<string[]>(pengaturan.mapel_span, []),
          bobot_rapor: pengaturan.bobot_rapor,
          bobot_um: pengaturan.bobot_um,
          daftar_jurusan: parseJsonCol<string[]>(pengaturan.daftar_jurusan, [
            'MIPA',
            'SOSHUM',
            'KEAGAMAAN',
            'UMUM',
          ]),
        }
      : null
  )

  const canonicalize = (raw: string | null | undefined) =>
    canonicalizeNilaiSemester(parseJsonCol<Record<string, number>>(raw, {}), mapelLookup)

  const dataSiswaAll: AnalitikSiswaRaw[] = (siswaResult.results || []).map((s: any) => ({
    id: s.id,
    nisn: s.nisn ?? null,
    nama_lengkap: s.nama_lengkap,
    kelas_id: s.kelas_id ?? null,
    kelas: {
      tingkat: Number(s.tingkat),
      kelompok: s.kelompok ?? null,
      nomor_kelas: s.nomor_kelas ?? null,
    },
    rekap_nilai_akademik: {
      nilai_smt1: canonicalize(s.nilai_smt1),
      nilai_smt2: canonicalize(s.nilai_smt2),
      nilai_smt3: canonicalize(s.nilai_smt3),
      nilai_smt4: canonicalize(s.nilai_smt4),
      nilai_smt5: canonicalize(s.nilai_smt5),
      nilai_um: canonicalize(s.nilai_um),
    },
  }))

  const globalComputed = computeAnalitikSiswa(dataSiswaAll, parsedPengaturan, {
    kuotaPersen: snbpBundle.config.kuota_persen,
  })

  // Untuk BK & Wali Kelas (scoped), filter daftar siswa sesuai kelas binaannya setelah rank global dihitung.
  const allowedClassSet =
    scope.mode === 'scoped' ? new Set(scope.allowedClassIds || []) : null
  const visibleStudents = allowedClassSet
    ? globalComputed.students.filter((s) => s.kelas_id && allowedSetHas(allowedClassSet, s.kelas_id))
    : globalComputed.students

  // Kandidat pengganti: semua siswa kelas 12 aktif yang belum masuk daftar pengumuman, urut rank SNBP tertinggi.
  let replacementCandidates: SnbpCandidateRow[] = []
  if (scope.canAssignReplacement && snbpBundle.config.id && snbpBundle.config.is_published) {
    const existingIdsRes = await db
      .prepare('SELECT siswa_id FROM snbp_announcement_students WHERE announcement_id = ?')
      .bind(snbpBundle.config.id)
      .all<{ siswa_id: string }>()
    const announcedIds = new Set((existingIdsRes.results || []).map((r) => r.siswa_id))
    replacementCandidates = globalComputed.students
      .filter((s) => !announcedIds.has(s.id))
      .sort((a, b) => a.rankSnbp - b.rankSnbp)
      .map((s) => ({
        siswa_id: s.id,
        nisn: s.nisn,
        nama_lengkap: s.nama_lengkap,
        kelas_id: s.kelas_id,
        kelas_nama: s.namaKelas,
        rank_snbp: s.rankSnbp,
        jumlah_snbp: s.jumlahSnbp,
        rata_snbp: s.rataSnbp,
      }))
  }

  const globalSummary: AnalitikGlobalSummary = {
    totalSiswa: globalComputed.students.length,
    kuotaPersen: globalComputed.kuotaPersen,
    kuotaCount: globalComputed.kuotaCount,
    kuota40Persen: globalComputed.kuota40Persen,
    cutoffSnbp: globalComputed.cutoffSnbp,
    siswaDenganNilaiSnbp: globalComputed.siswaDenganNilaiSnbp,
    siswaDenganNilaiSpan: globalComputed.siswaDenganNilaiSpan,
    avgAngkatanSnbp: globalComputed.avgAngkatanSnbp,
    avgAngkatanSpan: globalComputed.avgAngkatanSpan,
    avgAngkatanIjazah: globalComputed.avgAngkatanIjazah,
  }

  return (
    <AnalitikClient
      precomputedStudents={visibleStudents}
      globalSummary={globalSummary}
      pengaturan={parsedPengaturan}
      mapelList={mapelList}
      kodeByMapel={mapelLookup.kodeByMapel}
      scopeInfo={scope}
      snbpBundle={snbpBundle}
      replacementCandidates={replacementCandidates}
    />
  )
}

function allowedSetHas(set: Set<string>, id: string) {
  return set.has(id)
}

export default async function AnalitikPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const db = await getDB()
  if (!(await checkFeatureAccess(db, user.id, 'analitik'))) redirect('/dashboard')

  const roles = await getUserRoles(db, user.id)
  const scope = await resolveAnalitikClassScope(db, user.id, roles)

  return (
    <div className="space-y-4 pb-12">
      <Suspense
        fallback={
          <div className="space-y-4">
            <PageHeader
              title="Analitik Kelulusan & SNBP"
              description="Pemeringkatan kelas 12, kuota SNBP, publikasi pengumuman, SPAN-PTKIN, dan simulasi nilai ijazah."
              icon={LineChart}
              iconColor="text-emerald-600"
            />
            <PageLoading text="Memuat data nilai kelas 12..." />
          </div>
        }
      >
        <AnalitikDataFetcher scope={scope} />
      </Suspense>
    </div>
  )
}
