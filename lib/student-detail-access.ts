/**
 * Cakupan buka detail Buku Induk Siswa.
 *
 * Hak membuka modul Data Siswa diatur Manajemen Fitur (fitur `siswa`). Fungsi ini
 * hanya membatasi SISWA mana yang detailnya boleh dibuka:
 * - Super Admin, Admin TU, Kepala, Wakamad: semua siswa;
 * - pengguna lain: siswa di kelas yang diwalikan, dibina BK, atau diajar
 *   (penugasan mengajar tahun ajaran aktif).
 */
export const STUDENT_DETAIL_GLOBAL_ROLES = ['super_admin', 'admin_tu', 'kepsek', 'wakamad'] as const

export type StudentDetailScope = { global: true } | { global: false; classIds: string[] }

export function hasGlobalStudentDetailScope(roles: string[]) {
  return roles.some(role => (STUDENT_DETAIL_GLOBAL_ROLES as readonly string[]).includes(role))
}

export async function loadStudentDetailScope(db: D1Database, userId: string, roles: string[]): Promise<StudentDetailScope> {
  if (hasGlobalStudentDetailScope(roles)) return { global: true }
  const safe = async (sql: string) => {
    try {
      const result = await db.prepare(sql).bind(userId).all<{ kelas_id: string | null }>()
      return result.results || []
    } catch {
      return []
    }
  }
  const [wali, bk, teaching] = await Promise.all([
    safe('SELECT id AS kelas_id FROM kelas WHERE wali_kelas_id = ?'),
    safe('SELECT DISTINCT kelas_id FROM kelas_binaan_bk WHERE guru_bk_id = ?'),
    safe('SELECT DISTINCT kelas_id FROM penugasan_mengajar WHERE guru_id = ? AND tahun_ajaran_id = (SELECT id FROM tahun_ajaran WHERE is_active = 1 LIMIT 1)'),
  ])
  const classIds = new Set<string>()
  for (const row of [...wali, ...bk, ...teaching]) if (row.kelas_id) classIds.add(String(row.kelas_id))
  return { global: false, classIds: Array.from(classIds) }
}

export function canOpenStudentDetail(scope: StudentDetailScope, kelasId: string | null | undefined) {
  if (scope.global) return true
  return !!kelasId && scope.classIds.includes(String(kelasId))
}
