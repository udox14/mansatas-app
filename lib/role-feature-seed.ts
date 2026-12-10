/**
 * Seed akses default sebuah fitur hanya boleh terjadi SEKALI, saat fitur belum
 * pernah dikonfigurasi sama sekali. Setelah ada baris role_features untuk fitur
 * tersebut, Manajemen Fitur adalah sumber kebenaran: pencabutan akses oleh admin
 * tidak boleh dikembalikan otomatis oleh ensure-schema saat cold start.
 */
export async function isFeatureUnconfigured(db: D1Database, featureId: string): Promise<boolean> {
  const row = await db.prepare('SELECT 1 AS ok FROM role_features WHERE feature_id = ? LIMIT 1')
    .bind(featureId)
    .first<{ ok: number }>()
  return !row
}
