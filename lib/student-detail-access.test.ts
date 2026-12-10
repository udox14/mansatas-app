import { describe, expect, it } from 'vitest'
import { canOpenStudentDetail, hasGlobalStudentDetailScope, loadStudentDetailScope } from './student-detail-access'
import { isFeatureUnconfigured } from './role-feature-seed'

const fakeDb = (rows: Record<string, { kelas_id: string }[]>, first: unknown = null) => ({
  prepare(sql: string) {
    return {
      bind() { return this },
      async all() {
        const key = Object.keys(rows).find(k => sql.includes(k))
        return { results: key ? rows[key] : [] }
      },
      async first() { return first },
    }
  },
}) as unknown as D1Database

describe('student detail scope (Buku Induk)', () => {
  it('gives leadership/TU access to every student', async () => {
    expect(hasGlobalStudentDetailScope(['guru', 'kepsek'])).toBe(true)
    const scope = await loadStudentDetailScope(fakeDb({}), 'u', ['admin_tu'])
    expect(canOpenStudentDetail(scope, 'any')).toBe(true)
    expect(canOpenStudentDetail(scope, null)).toBe(true)
  })

  it('limits other roles to classes they lead, counsel, or teach', async () => {
    const scope = await loadStudentDetailScope(fakeDb({
      'FROM kelas WHERE wali_kelas_id': [{ kelas_id: 'k-wali' }],
      'FROM kelas_binaan_bk': [{ kelas_id: 'k-bk' }],
      'FROM penugasan_mengajar': [{ kelas_id: 'k-ajar' }],
    }), 'u', ['guru'])
    expect(canOpenStudentDetail(scope, 'k-wali')).toBe(true)
    expect(canOpenStudentDetail(scope, 'k-bk')).toBe(true)
    expect(canOpenStudentDetail(scope, 'k-ajar')).toBe(true)
    expect(canOpenStudentDetail(scope, 'k-lain')).toBe(false)
    expect(canOpenStudentDetail(scope, null)).toBe(false)
  })
})

describe('role feature default seeding', () => {
  it('only seeds when the feature has never been configured', async () => {
    expect(await isFeatureUnconfigured(fakeDb({}, null), 'x')).toBe(true)
    expect(await isFeatureUnconfigured(fakeDb({}, { ok: 1 }), 'x')).toBe(false)
  })
})
