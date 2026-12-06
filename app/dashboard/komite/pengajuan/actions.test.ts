import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reviewKomiteAction, setKomiteReviewerSettingAction, setKomiteActivityReportAction, deleteKomiteAction, deleteKomiteDraftAction, getKomiteDashboardData, mapHistoricalKomiteSpb, updateApprovedKomiteSpbAction } from './actions'

const state = vi.hoisted(() => ({ db: null as unknown as D1Database, roles: ['ketua_komite'],
  userId: 'chair', requirePrincipal: false, race: false, failWrite: false,
  emit: vi.fn(), log: vi.fn(), set: vi.fn() }))
vi.mock('@/utils/db-server', () => ({ getDB: async () => state.db }))
vi.mock('@/utils/auth/server', () => ({ getSession: async () => ({ user: { id: state.userId, name: 'Reviewer' } }) }))
vi.mock('@/lib/features', () => ({ checkFeatureAccess: async () => true, getUserRoles: async () => state.roles }))
vi.mock('@/lib/komite-pengajuan', async importOriginal => ({ ...await importOriginal<object>(), ensureKomitePengajuanSchema: async () => undefined }))
vi.mock('@/lib/system-settings', () => ({ SYSTEM_SETTING_KEYS: { komiteRequirePrincipalApproval: 'komite_require_principal_approval' },
  getSystemSettingBoolean: async () => state.requirePrincipal, setSystemSetting: state.set }))
vi.mock('@/lib/notification-engine', () => ({ emitConfiguredNotification: state.emit }))
vi.mock('@/lib/activity-log', () => ({ logActivity: state.log }))
vi.mock('@/utils/r2', () => ({ deleteKomiteObjects: vi.fn(), uploadKomitePdfs: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

let sqlite: DatabaseSync
beforeEach(() => {
  state.roles = ['anggota_komite']; state.userId = 'delegate'; state.requirePrincipal = false
  state.race = false; state.failWrite = false
  state.emit.mockReset().mockResolvedValue({ status: 'sent' }); state.log.mockReset(); state.set.mockReset()
  sqlite = new DatabaseSync(':memory:')
  sqlite.exec(`CREATE TABLE "user" (id TEXT PRIMARY KEY,name TEXT,nama_lengkap TEXT,email TEXT,signature_url TEXT);
    INSERT INTO "user" VALUES ('chair','Ketua',NULL,'chair@test',NULL),('applicant','Pengaju',NULL,'applicant@test',NULL),
      ('principal','Kepala',NULL,'principal@test',NULL),('delegate','Anggota',NULL,'delegate@test',NULL);
    CREATE TABLE komite_pengajuan (id TEXT PRIMARY KEY,judul TEXT,uraian TEXT,nominal INTEGER CHECK(nominal>0),pengaju_id TEXT,
      status TEXT,current_version INTEGER,nomor_spb TEXT,penerima_pembayaran TEXT,tahun_anggaran TEXT,kode_rkas_program TEXT,
      ketua_delegate_id TEXT,ketua_delegated_by TEXT,ketua_delegated_at TEXT,approved_at TEXT,final_approval_stage TEXT,
      rejected_at TEXT,updated_at TEXT);
    INSERT INTO komite_pengajuan VALUES ('p1','Kegiatan','Kebutuhan',100000,'applicant','menunggu_ketua',1,'001/SPB',
      'Penyedia','2026/2027','1.2',NULL,NULL,NULL,NULL,NULL,NULL,'2026-10-06 00:00:00');
    CREATE TABLE komite_pengajuan_reviews (id TEXT PRIMARY KEY,pengajuan_id TEXT,version_number INTEGER,stage TEXT,action TEXT,
      catatan TEXT,actor_id TEXT,actor_name TEXT,actor_role TEXT,actor_signature_url TEXT,is_super_admin_bypass INTEGER,
      nomor_spb_snapshot TEXT,penerima_snapshot TEXT);
    CREATE TABLE komite_pengajuan_rincian (id TEXT PRIMARY KEY,pengajuan_id TEXT,urutan INTEGER,uraian TEXT,
      penerima_penyedia TEXT,jumlah INTEGER);
    INSERT INTO komite_pengajuan_rincian VALUES ('original','p1',1,'Kebutuhan','Penyedia',100000);`)
  sqlite.exec(`ALTER TABLE "user" ADD COLUMN role TEXT;
    ALTER TABLE "user" ADD COLUMN banned INTEGER DEFAULT 0;
    UPDATE "user" SET role=CASE id WHEN 'chair' THEN 'ketua_komite' WHEN 'delegate' THEN 'anggota_komite' WHEN 'principal' THEN 'kepsek' ELSE 'wakamad' END;
    CREATE TABLE user_roles (user_id TEXT,role TEXT);
    CREATE TABLE system_settings (key TEXT PRIMARY KEY,value TEXT,updated_at TEXT);
    INSERT INTO system_settings VALUES ('komite_verifier_user_id','delegate',NULL);
    ALTER TABLE komite_pengajuan ADD COLUMN workflow_version INTEGER DEFAULT 2;
    ALTER TABLE komite_pengajuan ADD COLUMN chairman_id_snapshot TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN chairman_name_snapshot TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN laporan_received_at TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN laporan_received_by TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN laporan_received_name TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN laporan_revision INTEGER DEFAULT 0;
    ALTER TABLE komite_pengajuan ADD COLUMN submitted_at TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN created_at TEXT;
    ALTER TABLE komite_pengajuan_reviews ADD COLUMN workflow_version INTEGER DEFAULT 1;
    ALTER TABLE komite_pengajuan_reviews ADD COLUMN created_at TEXT;
    CREATE TABLE activity_logs (id TEXT PRIMARY KEY,actor_user_id TEXT,actor_name TEXT,module TEXT,action TEXT,summary TEXT,entity_type TEXT,entity_id TEXT,before_json TEXT,after_json TEXT);
    CREATE TABLE komite_pengajuan_versions (id TEXT,pengajuan_id TEXT,version_number INTEGER);
    CREATE TABLE komite_pengajuan_files (id TEXT,version_id TEXT,r2_key TEXT,original_filename TEXT,size_bytes INTEGER,created_at TEXT);
    CREATE TABLE user_feature_overrides (user_id TEXT,feature_id TEXT,action TEXT);`)
  sqlite.exec(`CREATE TABLE siswa(id TEXT PRIMARY KEY,nama_lengkap TEXT,kelas_id TEXT,kelas_id_sebelum_keluar TEXT,status TEXT,tahun_masuk INTEGER);
    INSERT INTO siswa VALUES('s-2025','Siswa 2025',NULL,NULL,'aktif',2025);
    CREATE TABLE kelas(id TEXT PRIMARY KEY,tingkat TEXT,nomor_kelas TEXT,kelompok TEXT);
    CREATE TABLE fin_transaksi(id TEXT PRIMARY KEY,siswa_id TEXT,kategori TEXT,jumlah_total INTEGER,metode_bayar TEXT,nomor_kuitansi TEXT,bukti_transfer_url TEXT,input_oleh TEXT,is_void INTEGER DEFAULT 0,void_alasan TEXT,created_at TEXT);
    CREATE TABLE fin_transaksi_detail(id TEXT PRIMARY KEY,transaksi_id TEXT,ref_type TEXT,ref_id TEXT,jumlah INTEGER);
    CREATE TABLE fin_dspt(id TEXT PRIMARY KEY,siswa_id TEXT,total_dibayar INTEGER DEFAULT 0,created_at TEXT,updated_at TEXT);
    CREATE TABLE fin_spp_saldo_awal(id TEXT PRIMARY KEY,siswa_id TEXT,total_dibayar INTEGER DEFAULT 0,created_at TEXT,updated_at TEXT);
    CREATE TABLE fin_cashflow_entries(id TEXT PRIMARY KEY,is_void INTEGER DEFAULT 0,direction TEXT,category_id TEXT DEFAULT 'expense-komite-spb',amount INTEGER,transaction_date TEXT,proof_url TEXT,proof_number TEXT,counterparty TEXT DEFAULT '',description TEXT,method TEXT,created_by TEXT DEFAULT 'chair',updated_by TEXT,void_reason TEXT,created_at TEXT DEFAULT (datetime('now')),updated_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE fin_cashflow_categories(id TEXT PRIMARY KEY,direction TEXT,name TEXT,sort_order INTEGER,is_system INTEGER);
    CREATE TABLE fin_cashflow_audit(id TEXT PRIMARY KEY,entry_id TEXT NOT NULL,action TEXT NOT NULL,before_json TEXT,after_json TEXT,actor_id TEXT NOT NULL,reason TEXT,created_at TEXT DEFAULT (datetime('now')));
    ALTER TABLE komite_pengajuan ADD COLUMN realisasi_status TEXT DEFAULT 'belum';
    ALTER TABLE komite_pengajuan ADD COLUMN realisasi_tanggal TEXT;
    ALTER TABLE komite_pengajuan ADD COLUMN realisasi_metode TEXT;`)
  sqlite.exec(readFileSync(new URL('../../../../migrations/0123_add_rapbm.sql',import.meta.url),'utf8').split('INSERT OR IGNORE INTO role_features')[0])
  sqlite.exec(readFileSync(new URL('../../../../migrations/0127_komite_fund_sources.sql',import.meta.url),'utf8'))
  sqlite.exec("INSERT INTO fin_komite_allocations(id,pengajuan_id,source,amount,state,actor_id) VALUES('a1','p1','2025',100000,'review','chair')")
  state.db = { prepare(sql: string) {
    let args: (string | number | null)[] = []
    return { bind(...values: typeof args) {
        if (values.length > 100) throw new Error('D1_ERROR: too many SQL variables')
        args = values
        return this
      },
      async all() { return { results: sqlite.prepare(sql).all(...args) } },
      async first() {
        if (state.race && sql.includes('signature_url')) sqlite.exec('UPDATE komite_pengajuan SET current_version=2')
        return sqlite.prepare(sql).get(...args) || null
      },
      async run() { return /^SELECT/.test(sql.trim()) ? {results:sqlite.prepare(sql).all(...args)} : { meta: { changes: sqlite.prepare(sql).run(...args).changes } } } }
  }, async batch(statements: { run(): Promise<unknown>; all():Promise<unknown> }[]) {
    sqlite.exec('BEGIN')
    try {
      const results = []
      for (const [index, statement] of statements.entries()) {
        if (index === 1 && state.failWrite) throw new Error('Simulated write failure')
        results.push(await statement.run())
      }
      sqlite.exec('COMMIT'); return results
    } catch (error) { sqlite.exec('ROLLBACK'); throw error }
  } } as unknown as D1Database
})
afterEach(() => sqlite.close())
function approve(action = 'setujui') {
  const data = new FormData(); data.set('id', 'p1'); data.set('action', action)
  data.set('catatan', 'Catatan reviewer'); data.set('reject_confirmation', 'TOLAK')
  return reviewKomiteAction(data)
}
const proposal = () => sqlite.prepare('SELECT * FROM komite_pengajuan').get()!

describe('Komite approval workflow server actions', () => {
  it('finalizes at verifier and sends only the final approval event', async () => {
    expect(await approve()).toMatchObject({ success: 'Pengajuan disetujui dan SPB telah terbit.' })
    expect(proposal()).toMatchObject({ status: 'disetujui', final_approval_stage: 'ketua', nomor_spb: '001/SPB' })
    expect(proposal().approved_at).toBeTruthy()
    expect(state.emit.mock.calls.map(call => call[0].eventKey)).toEqual(['komite_final_approved'])
    expect(state.emit.mock.calls[0][0].context.tahap).toBe('Verifikator')
    expect(sqlite.prepare('SELECT stage,actor_id FROM komite_pengajuan_reviews').get()).toMatchObject({ stage: 'ketua', actor_id: 'delegate' })
  })
  it('does not allow the chairman or principal to approve', async () => {
    for (const [role,id] of [['ketua_komite','chair'],['kepsek','principal']]) {
      state.roles=[role]; state.userId=id
      expect(await approve()).toHaveProperty('error')
      expect(proposal().status).toBe('menunggu_ketua')
    }
  })
  it('records verifier identity and chairman snapshot without requiring chairman review', async () => {
    await approve()
    expect(proposal()).toMatchObject({ status: 'disetujui', chairman_id_snapshot: 'chair', chairman_name_snapshot: 'Ketua' })
    expect(sqlite.prepare('SELECT actor_role,workflow_version FROM komite_pengajuan_reviews').get()).toMatchObject({ actor_role:'anggota_komite',workflow_version:2 })
  })
  it('blocks approval when verifier is missing or no longer eligible, even for admin', async () => {
    state.roles=['super_admin']
    sqlite.exec("UPDATE system_settings SET value='principal'")
    expect(await approve()).toHaveProperty('error')
    expect(proposal().status).toBe('menunggu_ketua')
  })
  it('does not allow the verifier to review their own proposal', async () => {
    sqlite.exec("UPDATE komite_pengajuan SET pengaju_id='delegate'")
    expect(await approve()).toHaveProperty('error')
  })
  it('supports an audited super admin bypass when a verifier is configured', async () => {
    state.roles=['super_admin']; state.userId='principal'
    expect(await approve()).toHaveProperty('success')
    expect(sqlite.prepare('SELECT is_super_admin_bypass FROM komite_pengajuan_reviews').get()?.is_super_admin_bypass).toBe(1)
  })
  it('blocks final approval when multiple chairmen require a selection', async () => {
    sqlite.exec("UPDATE \"user\" SET role='ketua_komite' WHERE id='principal'")
    expect(await approve()).toHaveProperty('error')
    sqlite.exec("INSERT INTO system_settings VALUES ('komite_spb_chairman_user_id','chair',NULL)")
    expect(await approve()).toHaveProperty('success')
  })
  it.each([['minta_revisi', 'perlu_revisi'], ['tolak', 'ditolak']])('retains %s without publishing an SPB', async (action, status) => {
    await approve(action)
    expect(proposal()).toMatchObject({ status, final_approval_stage: null, approved_at: null })
    expect(state.emit.mock.calls[0][0].eventKey).not.toBe('komite_final_approved')
  })
  it('rejects another role and does not write approval history', async () => {
    state.roles = ['kepsek']; state.userId = 'principal'
    expect(await approve()).toHaveProperty('error')
    expect(sqlite.prepare('SELECT COUNT(*) AS total FROM komite_pengajuan_reviews').get()?.total).toBe(0)
  })
  it('does not record a stale review or send notifications if the proposal changed', async () => {
    state.race = true
    expect(await approve()).toHaveProperty('error')
    expect(sqlite.prepare('SELECT COUNT(*) AS total FROM komite_pengajuan_reviews').get()?.total).toBe(0)
    expect(proposal().status).toBe('menunggu_ketua')
    expect(state.emit).not.toHaveBeenCalled()
  })
  it('rolls back review history when the final approval write fails', async () => {
    state.failWrite = true
    expect(await approve()).toHaveProperty('error')
    expect(sqlite.prepare('SELECT COUNT(*) AS total FROM komite_pengajuan_reviews').get()?.total).toBe(0)
    expect(proposal()).toMatchObject({ status: 'menunggu_ketua', final_approval_stage: null })
    expect(state.emit).not.toHaveBeenCalled()
  })
  it('restricts verifier configuration to Super Admin and audits the setting change', async () => {
    expect(await setKomiteReviewerSettingAction('verifier','delegate')).toHaveProperty('error')
    state.roles=['super_admin']
    expect(await setKomiteReviewerSettingAction('verifier','principal')).toHaveProperty('error')
    expect(await setKomiteReviewerSettingAction('verifier','delegate')).toHaveProperty('success')
    expect(sqlite.prepare('SELECT action FROM activity_logs').get()?.action).toBe('configure_reviewer')
  })
  it('applies verifier changes immediately to the existing queue', async () => {
    state.roles=['super_admin']
    sqlite.exec("INSERT INTO user_roles VALUES ('principal','anggota_komite')")
    await setKomiteReviewerSettingAction('verifier','principal')
    state.roles=['anggota_komite']; state.userId='delegate'
    expect(await approve()).toHaveProperty('error')
    state.userId='principal'
    expect(await approve()).toHaveProperty('success')
  })
  it('offers a published cohort and maps its historical SPB after position confirmation', async () => {
    state.roles=['super_admin']
    sqlite.exec(`UPDATE fin_komite_allocations SET state='locked';
      UPDATE komite_pengajuan SET status='disetujui',komite_pre_migration=1;
      UPDATE fin_komite_allocations SET state='released';
      INSERT INTO fin_rapbm_years(year) VALUES(2026);
      INSERT INTO fin_rapbm_versions(id,year,version,title,institution,sheet,income_totals_json,expense_totals_json,notes_json,original_filename,r2_key,source_sha256,created_by_name,komite_cohort)
      VALUES('rapbm',2026,1,'RAPBM','MAN','Sheet','{}','{}','[]','RAPBM.xlsx','source','hash','Bendahara',2026);
      INSERT INTO fin_rapbm_groups(id,version_id,section,sort_order,label,account,source_ref)
      VALUES('pos','rapbm','expense',1,'Kegiatan','521111','A1');
      UPDATE fin_rapbm_versions SET status='published' WHERE id='rapbm';`)
    expect((await getKomiteDashboardData()).fundOptions).toMatchObject({years:[2026,2025],historicalPositions:[]})
    const form=new FormData()
    form.set('id','p1');form.set('reason','Sesuai SPB lama')
    form.set('fund_allocations',JSON.stringify([{source:'2026',groupId:'pos',amount:100000}]))
    expect(await mapHistoricalKomiteSpb(form)).toMatchObject({error:expect.stringContaining('Konfirmasi pagu')})
    sqlite.exec(`INSERT INTO fin_komite_rapbm_versions(version_id,cohort,activated_by,enabled) VALUES('rapbm',2026,'chair',0);
      INSERT INTO fin_komite_budget_positions(group_id,amount) VALUES('pos',100000);`)
    expect((await getKomiteDashboardData()).fundOptions).toMatchObject({positions:[],historicalPositions:[{group_id:'pos',cohort:2026}]})
    expect(await mapHistoricalKomiteSpb(form)).toHaveProperty('success')
  })
  it('maps a historical SPB to existing cash without duplicating the transaction',async()=>{
    sqlite.exec(`UPDATE fin_komite_allocations SET state='locked';
      UPDATE komite_pengajuan SET status='disetujui',komite_pre_migration=1;
      UPDATE fin_komite_allocations SET state='released';
      INSERT INTO fin_cashflow_entries(id,is_void,direction,amount,transaction_date,proof_number,description,method,komite_pre_migration)
      VALUES('legacy',0,'expense',100000,'2026-10-06','KK-1','Bukti historis','transfer',1)`)
    state.roles=['super_admin']
    const data=new FormData()
    data.set('id','p1');data.set('cash_id','legacy');data.set('reason','Sesuai bukti kas')
    data.set('fund_allocations',JSON.stringify([{source:'2025',amount:100000}]))
    expect(await mapHistoricalKomiteSpb(data)).toHaveProperty('success')
    expect(proposal()).toMatchObject({realisasi_status:'sudah',realisasi_tanggal:'2026-10-06',realisasi_metode:'Transfer'})
    expect(sqlite.prepare("SELECT cashflow_id,source,amount FROM fin_komite_spb_cash_parts").all()).toEqual([{cashflow_id:'legacy',source:'2025',amount:100000}])
    expect(await mapHistoricalKomiteSpb(data)).toHaveProperty('error')
    expect(sqlite.prepare("SELECT count(*) count FROM fin_cashflow_entries").get()?.count).toBe(1)
  })
  it('marks and reverses activity reports with audit and optimistic revision checks', async () => {
    sqlite.exec("UPDATE fin_komite_allocations SET state='locked'; UPDATE komite_pengajuan SET status='disetujui'")
    state.roles=['super_admin']
    expect(await setKomiteActivityReportAction('p1',true,0)).toHaveProperty('success')
    expect(proposal()).toMatchObject({ laporan_received_by:'delegate',laporan_received_name:'Anggota',laporan_revision:1 })
    expect(await setKomiteActivityReportAction('p1',false,0)).toHaveProperty('error')
    expect(await setKomiteActivityReportAction('p1',false,1)).toHaveProperty('success')
    expect(proposal()).toMatchObject({ laporan_received_at:null,laporan_received_by:null,laporan_revision:2 })
    expect(sqlite.prepare('SELECT COUNT(*) AS total FROM activity_logs').get()?.total).toBe(2)
  })
  it('rolls back the report audit if the status write fails', async () => {
    sqlite.exec("UPDATE fin_komite_allocations SET state='locked'; UPDATE komite_pengajuan SET status='disetujui'")
    state.roles=['super_admin']; state.failWrite=true
    await expect(setKomiteActivityReportAction('p1',true,0)).rejects.toThrow('Simulated write failure')
    expect(proposal()).toMatchObject({ laporan_received_at:null,laporan_revision:0 })
    expect(sqlite.prepare('SELECT COUNT(*) AS total FROM activity_logs').get()?.total).toBe(0)
  })
  it('keeps rejected proposals visible to the principal without granting review authority', async () => {
    sqlite.exec("UPDATE komite_pengajuan SET status='ditolak'")
    state.roles=['kepsek']; state.userId='principal'
    const data=await getKomiteDashboardData()
    expect(data.items).toHaveLength(1)
    expect(data.items[0].status).toBe('ditolak')
    expect(data.canCreate).toBe(true)
    expect(data.reviewCount).toBe(0)
  })
  it('loads the treasurer queue and its related records above the D1 parameter limit', async () => {
    state.roles = ['bendahara_komite']
    state.userId = 'treasurer'
    sqlite.exec(`
      WITH RECURSIVE ids(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM ids WHERE n<101)
      INSERT INTO komite_pengajuan (id,judul,nominal,pengaju_id,status)
        SELECT 'queue-' || n,'Kegiatan',100000,'applicant','menunggu_bendahara' FROM ids;
      INSERT INTO komite_pengajuan_versions VALUES ('v101','queue-101',1),('private','p1',1);
      INSERT INTO komite_pengajuan_files VALUES ('f101','v101','pdf-key','proposal.pdf',123,NULL);
      INSERT INTO komite_pengajuan_reviews (id,pengajuan_id,actor_id) VALUES ('r101','queue-101','chair');
      INSERT INTO komite_pengajuan_rincian VALUES ('d101','queue-101',1,'Kebutuhan','Penyedia',100000);
    `)

    const data = await getKomiteDashboardData()

    expect(data.items).toHaveLength(101)
    expect(data.reviewCount).toBe(101)
    expect(data.items.find(item => item.id === 'queue-101')).toMatchObject({
      versions: [{ id: 'v101', files: [{ id: 'f101' }] }],
      reviews: [{ id: 'r101' }],
      rincian: [{ id: 'd101' }],
    })
  })
  it('limits reports to approved proposals and permitted staff', async () => {
    expect(await setKomiteActivityReportAction('p1',true,0)).toHaveProperty('error')
    state.roles=['super_admin']
    expect(await setKomiteActivityReportAction('p1',true,0)).toHaveProperty('error')
  })
  it.each(['ditolak','disetujui','menunggu_ketua','perlu_revisi'])('prevents deleting a %s proposal and keeps its history', async status => {
    state.roles=['super_admin']
    if (status==='disetujui') sqlite.exec("UPDATE fin_komite_allocations SET state='locked'")
    sqlite.prepare('UPDATE komite_pengajuan SET status=?').run(status)
    expect(await deleteKomiteAction('p1')).toHaveProperty('error')
    expect(proposal().status).toBe(status)
  })
  it('prevents deleting a previously submitted draft through either action', async () => {
    state.roles=['super_admin']; state.userId='applicant'
    sqlite.exec("UPDATE komite_pengajuan SET status='draft',submitted_at='2026-10-01'")
    expect(await deleteKomiteAction('p1')).toHaveProperty('error')
    expect(await deleteKomiteDraftAction('p1')).toHaveProperty('error')
  })
  it.each([false, true])('keeps treasurer details atomic when a stale review is %s', async stale => {
    state.roles = ['bendahara_komite']; state.race = stale
    sqlite.exec("UPDATE komite_pengajuan SET status='menunggu_bendahara'")
    const data = new FormData()
    for (const [key, value] of Object.entries({ id: 'p1', action: 'setujui', nomor_spb: '001/SPB',
      penerima_pembayaran: 'Penyedia', nominal: '1', detail_uraian: 'Kebutuhan baru',
      detail_penerima_penyedia: 'Penyedia', detail_jumlah: '200000' })) data.set(key, value)
    data.set('fund_allocations',JSON.stringify([{source:'2025',amount:200000}]))
    const result = await reviewKomiteAction(data)
    if (stale) {
      expect(result).toHaveProperty('error')
      expect(proposal()).toMatchObject({ status: 'menunggu_bendahara', nominal: 100000 })
      expect(sqlite.prepare('SELECT id,jumlah FROM komite_pengajuan_rincian').get()).toMatchObject({ id: 'original', jumlah: 100000 })
      expect(state.emit).not.toHaveBeenCalled()
    } else {
      expect(result).toHaveProperty('success')
      expect(proposal()).toMatchObject({ status: 'menunggu_ketua', nominal: 200000, final_approval_stage: null })
      expect(sqlite.prepare('SELECT jumlah FROM komite_pengajuan_rincian').get()?.jumlah).toBe(200000)
    }
  })

  it('allows treasurer to edit approved SPB fund source, RAPBM position, identity, and details before disbursement', async () => {
    state.roles = ['bendahara_komite']; state.userId = 'chair'
    sqlite.exec(`
      INSERT INTO fin_rapbm_years(year) VALUES(2026);
      INSERT INTO fin_rapbm_versions(id,year,version,title,institution,sheet,income_totals_json,expense_totals_json,notes_json,original_filename,r2_key,source_sha256,created_by_name,komite_cohort)
      VALUES('rapbm',2026,1,'RAPBM','MAN','Sheet','{}','{}','[]','RAPBM.xlsx','source','hash','Bendahara',2026);
      INSERT INTO fin_rapbm_groups(id,version_id,section,sort_order,label,account,source_ref)
      VALUES('pos-a','rapbm','expense',1,'Kegiatan A','521111','A1'),('pos-b','rapbm','expense',2,'Kegiatan B','521112','A2');
      UPDATE fin_rapbm_versions SET status='published' WHERE id='rapbm';
      INSERT INTO fin_komite_rapbm_versions(version_id,cohort,activated_by,enabled) VALUES('rapbm',2026,'chair',1);
      INSERT INTO fin_komite_budget_positions(group_id,amount) VALUES('pos-a',200000),('pos-b',200000);
      UPDATE fin_komite_allocations SET state='released' WHERE pengajuan_id='p1';
      INSERT INTO fin_komite_allocations(id,pengajuan_id,source,group_id,amount,state,actor_id)
      VALUES('locked-old','p1','2026','pos-a',100000,'locked','chair');
      UPDATE komite_pengajuan SET status='disetujui',realisasi_status='belum' WHERE id='p1';
    `)

    const data = new FormData()
    data.set('id', 'p1')
    data.set('nomor_spb', 'SPB / 009 / KOMITE / XII / 2026')
    data.set('penerima_pembayaran', 'Toko Revisi')
    data.set('tahun_anggaran', '2026/2027')
    data.set('detail_uraian', 'Belanja ATK Koreksi')
    data.set('detail_penerima_penyedia', 'Toko Revisi')
    data.set('detail_jumlah', '150000')
    data.set('fund_allocations', JSON.stringify([{ source: '2026', groupId: 'pos-b', amount: 150000 }]))
    data.set('reason', 'Salah pilih pos RAPBM dan penerima saat ACC awal')

    const res = await updateApprovedKomiteSpbAction(data)
    expect(res).toMatchObject({ success: 'Data SPB dan sumber dana berhasil diperbarui.' })
    expect(proposal()).toMatchObject({
      nomor_spb: 'SPB / 009 / KOMITE / XII / 2026',
      penerima_pembayaran: 'Toko Revisi',
      nominal: 150000,
    })
    expect(sqlite.prepare("SELECT uraian,penerima_penyedia,jumlah FROM komite_pengajuan_rincian WHERE pengajuan_id='p1'").all()).toEqual([
      { uraian: 'Belanja ATK Koreksi', penerima_penyedia: 'Toko Revisi', jumlah: 150000 },
    ])
    expect(sqlite.prepare("SELECT source,group_id,amount,state FROM fin_komite_allocations WHERE pengajuan_id='p1' AND state<>'released'").all()).toEqual([
      { source: '2026', group_id: 'pos-b', amount: 150000, state: 'locked' },
    ])
    // Old pos-a budget released back to 200000, new pos-b locked 150000 leaving 50000
    expect(sqlite.prepare("SELECT available FROM fin_komite_budget_balances WHERE group_id='pos-a'").get()).toEqual({ available: 200000 })
    expect(sqlite.prepare("SELECT available FROM fin_komite_budget_balances WHERE group_id='pos-b'").get()).toEqual({ available: 50000 })
    expect(state.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'edit_approved_spb', entityId: 'p1' }))
  })

  it('syncs realized cashflow entry and cash parts when treasurer edits an already-disbursed SPB, and rolls back on cash shortage', async () => {
    state.roles = ['bendahara_komite']; state.userId = 'chair'
    sqlite.exec(`
      INSERT INTO siswa VALUES('s-2026','Siswa 2026',NULL,NULL,'aktif',2026);
      INSERT INTO fin_cashflow_categories(id,direction,name,sort_order,is_system) VALUES('income-other','income','Pemasukan',1,1);
      INSERT INTO fin_cashflow_entries(id,is_void,direction,category_id,amount,transaction_date,counterparty,description,method,created_by,komite_pre_migration)
      VALUES('inc-gen',0,'income','income-other',300000,'2026-01-01','Donatur','Kas Umum','tunai','chair',0);
      INSERT INTO fin_komite_allocations(id,cashflow_id,source,amount,state,actor_id)
      VALUES('alloc-inc-gen','inc-gen','general',300000,'realized','chair');
      INSERT INTO fin_cashflow_entries(id,is_void,direction,category_id,amount,transaction_date,counterparty,description,method,created_by,komite_pre_migration)
      VALUES('inc-2025',0,'income','income-other',150000,'2026-01-01','Donatur','Kas 2025','tunai','chair',0);
      INSERT INTO fin_komite_allocations(id,cashflow_id,source,amount,state,actor_id)
      VALUES('alloc-inc-2025','inc-2025','2025',150000,'realized','chair');

      UPDATE fin_komite_allocations SET state='locked' WHERE id='a1';
      UPDATE komite_pengajuan SET status='disetujui',realisasi_status='sudah',realisasi_tanggal='2026-02-01',realisasi_metode='Tunai' WHERE id='p1';
      UPDATE fin_komite_allocations SET state='realized' WHERE id='a1';
      INSERT INTO fin_cashflow_entries(id,is_void,direction,category_id,amount,transaction_date,counterparty,description,method,created_by,komite_pengajuan_id,komite_pre_migration)
      VALUES('cash-p1',0,'expense','expense-komite-spb',100000,'2026-02-01','Penyedia','001/SPB · Kegiatan','tunai','chair','p1',0);
      INSERT INTO fin_komite_spb_cash_parts(cashflow_id,source,amount) VALUES('cash-p1','2025',100000);
    `)

    // Move realized SPB from Angkatan 2025 (100k) to Kas Umum (120k) — Kas Umum has 300k so succeeds
    const valid = new FormData()
    valid.set('id', 'p1')
    valid.set('nomor_spb', '001-REV/SPB')
    valid.set('penerima_pembayaran', 'Penyedia Baru')
    valid.set('tahun_anggaran', '2026/2027')
    valid.set('detail_uraian', 'Kebutuhan Revisi')
    valid.set('detail_penerima_penyedia', 'Penyedia Baru')
    valid.set('detail_jumlah', '120000')
    valid.set('fund_allocations', JSON.stringify([{ source: 'general', amount: 120000 }]))
    valid.set('reason', 'Koreksi sumber dana ke Kas Umum')

    expect(await updateApprovedKomiteSpbAction(valid)).toMatchObject({ success: 'Data SPB dan sumber dana berhasil diperbarui.' })
    expect(sqlite.prepare("SELECT amount,counterparty,description,komite_revision FROM fin_cashflow_entries WHERE id='cash-p1'").get()).toEqual({
      amount: 120000,
      counterparty: 'Penyedia Baru',
      description: '001-REV/SPB · Kegiatan',
      komite_revision: 1,
    })
    expect(sqlite.prepare("SELECT source,amount FROM fin_komite_spb_cash_parts WHERE cashflow_id='cash-p1'").all()).toEqual([
      { source: 'general', amount: 120000 },
    ])
    expect(sqlite.prepare("SELECT action,reason FROM fin_cashflow_audit WHERE entry_id='cash-p1'").get()).toEqual({
      action: 'update',
      reason: 'Koreksi sumber dana ke Kas Umum',
    })

    // Try moving to Angkatan 2025 with amount 200k (> 150k balance) -> must fail and roll back cleanly
    const shortage = new FormData()
    shortage.set('id', 'p1')
    shortage.set('nomor_spb', '001-FAIL/SPB')
    shortage.set('penerima_pembayaran', 'Penyedia Gagal')
    shortage.set('tahun_anggaran', '2026/2027')
    shortage.set('detail_uraian', 'Kebutuhan Gagal')
    shortage.set('detail_penerima_penyedia', 'Penyedia Gagal')
    shortage.set('detail_jumlah', '200000')
    shortage.set('fund_allocations', JSON.stringify([{ source: '2025', amount: 200000 }]))
    shortage.set('reason', 'Coba pindah ke saldo kurang')

    const failed = await updateApprovedKomiteSpbAction(shortage)
    expect(failed.error).toContain('Angkatan 2025 kurang')
    expect(proposal()).toMatchObject({ nomor_spb: '001-REV/SPB', nominal: 120000 })
    expect(sqlite.prepare("SELECT source,amount FROM fin_komite_spb_cash_parts WHERE cashflow_id='cash-p1'").all()).toEqual([
      { source: 'general', amount: 120000 },
    ])
  })

  it('rejects editing approved SPB for non-treasurer roles or cancelled SPB', async () => {
    sqlite.exec("UPDATE fin_komite_allocations SET state='locked'; UPDATE komite_pengajuan SET status='disetujui'")
    const makeForm = () => {
      const fd = new FormData()
      fd.set('id', 'p1'); fd.set('nomor_spb', '001/SPB'); fd.set('penerima_pembayaran', 'Penyedia')
      fd.set('detail_uraian', 'Kebutuhan'); fd.set('detail_penerima_penyedia', 'Penyedia'); fd.set('detail_jumlah', '100000')
      fd.set('fund_allocations', JSON.stringify([{ source: '2025', amount: 100000 }]))
      fd.set('reason', 'Koreksi')
      return fd
    }

    state.roles = ['anggota_komite']
    expect(await updateApprovedKomiteSpbAction(makeForm())).toHaveProperty('error')

    state.roles = ['bendahara_komite']
    sqlite.exec("UPDATE komite_pengajuan SET komite_cancelled_at=datetime('now'),komite_cancel_reason='Batal' WHERE id='p1'")
    expect(await updateApprovedKomiteSpbAction(makeForm())).toHaveProperty('error')
  })
})
