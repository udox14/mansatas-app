'use server'

import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/utils/auth/server'
import { getDB } from '@/utils/db-server'
import { getUserRoles } from '@/lib/features'
import { getSystemSetting, setSystemSetting } from '@/lib/system-settings'
import { logActivity } from '@/lib/activity-log'
import {
  DEFAULT_VERIFICATION_THRESHOLDS,
  normalizeVerificationThresholds,
  validateVerificationThresholds,
  VERIFICATION_SETTINGS_ID,
  type VerificationThresholds,
} from './verification-core'

async function requireSuperAdmin() {
  const user = await getCurrentUser()
  if (!user) return null
  const db = await getDB()
  const roles = await getUserRoles(db, user.id)
  return roles.includes('super_admin') ? { user, db } : null
}

export async function saveVerificationSettings(input: Pick<VerificationThresholds, 'alfaWarning' | 'alfaCritical'>) {
  const auth = await requireSuperAdmin()
  if (!auth) return { error: 'Hanya Super Admin yang dapat mengubah ambang indikator.' }
  const candidate: VerificationThresholds = {
    version: 2,
    alfaWarning: Number(input?.alfaWarning),
    alfaCritical: Number(input?.alfaCritical),
  }
  const error = validateVerificationThresholds(candidate)
  if (error) return { error }
  const normalized = normalizeVerificationThresholds(candidate)
  const beforeRaw = await getSystemSetting(VERIFICATION_SETTINGS_ID, JSON.stringify(DEFAULT_VERIFICATION_THRESHOLDS))
  let before: unknown = { ...DEFAULT_VERIFICATION_THRESHOLDS }
  // Simpan nilai lama apa adanya (termasuk format v1 berbasis persen) agar jejak audit utuh.
  try { before = JSON.parse(beforeRaw) } catch { /* fallback ke default */ }
  await setSystemSetting(VERIFICATION_SETTINGS_ID, JSON.stringify(normalized))
  await logActivity({
    db: auth.db, module: 'verifikasi-siswa', action: 'update_thresholds', severity: 'warning',
    summary: 'Mengubah ambang indikator Insight & Verifikasi Siswa', entityType: 'system_setting',
    entityId: VERIFICATION_SETTINGS_ID, before, after: normalized,
  })
  revalidatePath('/dashboard/verifikasi-siswa')
  return { success: true, settings: normalized }
}

export async function resetVerificationSettings() {
  return saveVerificationSettings({ ...DEFAULT_VERIFICATION_THRESHOLDS })
}
