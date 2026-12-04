import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import JSZip from 'jszip'
import { getDisciplineViolationReport, parseDisciplineExportParams } from './discipline-violation-report'
import { buildDisciplineViolationXlsx } from './discipline-violation-xlsx'
import { buildDisciplineViolationHtml } from './pdf/discipline-violation-template'

describe('laporan data pelanggaran siswa', () => {
  let sqlite: DatabaseSync
  let db: D1Database

  beforeEach(() => {
    sqlite = new DatabaseSync(':memory:')
    sqlite.exec(`
      CREATE TABLE tahun_ajaran(id TEXT PRIMARY KEY, nama TEXT, semester INTEGER, is_active INTEGER);
      CREATE TABLE kelas(id TEXT PRIMARY KEY, tingkat INTEGER, nomor_kelas TEXT, kelompok TEXT);
      CREATE TABLE siswa(id TEXT PRIMARY KEY, nisn TEXT, nama_lengkap TEXT, kelas_id TEXT, status TEXT);
      CREATE TABLE master_pelanggaran(id TEXT PRIMARY KEY, nama_pelanggaran TEXT, kategori TEXT, poin INTEGER);
      CREATE TABLE sanksi_config(id TEXT PRIMARY KEY, nama TEXT, deskripsi TEXT, poin_minimal INTEGER, urutan INTEGER, created_at TEXT, updated_at TEXT);
      CREATE TABLE siswa_pelanggaran(id TEXT PRIMARY KEY, siswa_id TEXT, master_pelanggaran_id TEXT, tahun_ajaran_id TEXT,
        tanggal TEXT, created_at TEXT, publication_status TEXT, nama_pelanggaran_snapshot TEXT, poin_snapshot INTEGER);
      INSERT INTO tahun_ajaran VALUES ('lama','2025/2026',2,0), ('aktif','2026/2027',1,1);
      INSERT INTO kelas VALUES ('k10-10',10,'10','UMUM'), ('k10-2',10,'2','UMUM'), ('k11-1',11,'1','IPA');
      INSERT INTO siswa VALUES
        ('ani','0012345678','Ani <Putri>','k10-10','aktif'),
        ('budi','0099','Budi','k10-2','aktif'),
        ('cici','0077','Cici','k11-1','aktif'),
        ('dodi','0055','Dodi Bersih','k10-2','aktif'),
        ('eko','0044','Eko Lulus','k10-2','lulus');
      INSERT INTO master_pelanggaran VALUES ('telat','Terlambat','Ringan',10), ('rokok','Merokok','Berat',100);
      INSERT INTO sanksi_config VALUES
        ('sp1','SP1','',100,1,null,null), ('sp2','SP2','',150,2,null,null);
      INSERT INTO siswa_pelanggaran VALUES
        ('p1','ani','telat','aktif','2026-08-02','2026-08-02 07:00','published',null,null),
        ('p2','ani','rokok','aktif','2026-08-01','2026-08-01 07:00','published',null,null),
        ('p3','ani','rokok','lama','2026-03-01','2026-03-01 07:00','published',null,null),
        ('p4','budi','telat','aktif','2026-09-01','2026-09-01 07:00','pending',null,null),
        ('p5','budi','telat','aktif','2026-09-02','2026-09-02 07:00','rejected',null,null),
        ('p6','cici','telat','aktif','2026-10-01','2026-10-01 07:00','published','Terlambat (snapshot)',15),
        ('p7','eko','telat','aktif','2026-10-01','2026-10-01 07:00','published',null,null);
    `)
    db = {
      prepare(sql: string) {
        let params: Array<string | number | null> = []
        const statement = {
          bind(...values: Array<string | number | null>) { params = values; return statement },
          async all<T>() { return { results: sqlite.prepare(sql).all(...params) as T[] } },
          async first<T>() { return (sqlite.prepare(sql).get(...params) ?? null) as T | null },
          async run() { sqlite.prepare(sql).run(...params); return { success: true } },
        }
        return statement
      },
    } as unknown as D1Database
  })

  afterEach(() => sqlite.close())

  it('memvalidasi parameter cetak', () => {
    expect(parseDisciplineExportParams(new URLSearchParams()))
      .toEqual({ scope: { kind: 'all' }, period: { kind: 'aktif' }, sort: { siswa: 'kelas', tanggal: 'lama' } })
    expect(parseDisciplineExportParams(new URLSearchParams('scope=tingkat&tingkat=10&periode=semua&urut=poin&urutTanggal=baru')))
      .toEqual({ scope: { kind: 'tingkat', tingkat: '10' }, period: { kind: 'semua' }, sort: { siswa: 'poin', tanggal: 'baru' } })
    expect(parseDisciplineExportParams(new URLSearchParams('urut=acak'))).toHaveProperty('error')
    expect(parseDisciplineExportParams(new URLSearchParams('urutTanggal=x'))).toHaveProperty('error')
    expect(parseDisciplineExportParams(new URLSearchParams('scope=kelas'))).toHaveProperty('error')
    expect(parseDisciplineExportParams(new URLSearchParams('scope=x'))).toHaveProperty('error')
    expect(parseDisciplineExportParams(new URLSearchParams('periode=rentang&dari=2026-09-10&sampai=2026-09-01'))).toHaveProperty('error')
    expect(parseDisciplineExportParams(new URLSearchParams('periode=rentang&dari=2026-02-30&sampai=2026-03-01'))).toHaveProperty('error')
  })

  it('mengelompokkan per siswa, urut kelas alami, SP dari poin seumur hidup, pending ditandai', async () => {
    const report = await getDisciplineViolationReport(db, parseDisciplineExportParams(new URLSearchParams()) as any)
    expect(report.periodLabel).toBe('TA 2026/2027 · Semester 1')
    // 10-2 (Budi) sebelum 10-10 (Ani), lalu 11-1 IPA; Dodi tanpa pelanggaran dan Eko (lulus) tidak ikut.
    expect(report.students.map(s => s.nama)).toEqual(['Budi', 'Ani <Putri>', 'Cici'])
    expect(report.students.map(s => s.no)).toEqual([1, 2, 3])
    const ani = report.students[1]
    expect(ani.nisn).toBe('0012345678')
    expect(ani.kelas).toBe('10-10')
    // Hanya pelanggaran TA aktif yang dicetak, urut tanggal.
    expect(ani.items.map(i => i.pelanggaran)).toEqual(['Merokok', 'Terlambat'])
    // Total poin seumur hidup: 10 + 100 + 100 = 210 → SP2.
    expect(ani.totalPoin).toBe(210)
    expect(ani.statusSp).toBe('SP2')
    const budi = report.students[0]
    expect(budi.items).toHaveLength(1) // yang ditolak tidak ikut
    expect(budi.items[0].pending).toBe(true)
    expect(budi.statusSp).toBe('Belum SP')
    expect(report.students[2].kelas).toBe('11-1 IPA')
    expect(report.students[2].items[0].pelanggaran).toBe('Terlambat (snapshot)')
    expect(report.totalPelanggaran).toBe(4)
  })

  it('menerapkan filter kelas, tingkat, dan rentang tanggal', async () => {
    const kelas = await getDisciplineViolationReport(db, parseDisciplineExportParams(new URLSearchParams('scope=kelas&kelasId=k10-10&periode=semua')) as any)
    expect(kelas.scopeLabel).toBe('Kelas 10-10')
    expect(kelas.students).toHaveLength(1)
    expect(kelas.students[0].items).toHaveLength(3)

    const tingkat = await getDisciplineViolationReport(db, parseDisciplineExportParams(new URLSearchParams('scope=tingkat&tingkat=11&periode=semua')) as any)
    expect(tingkat.students.map(s => s.nama)).toEqual(['Cici'])

    const rentang = await getDisciplineViolationReport(db, parseDisciplineExportParams(new URLSearchParams('periode=rentang&dari=2026-08-02&sampai=2026-09-30')) as any)
    expect(rentang.students.map(s => [s.nama, s.items.length])).toEqual([['Budi', 1], ['Ani <Putri>', 1]])
  })

  it('mengurutkan siswa dan tanggal sesuai pilihan', async () => {
    const get = async (query: string) => getDisciplineViolationReport(db, parseDisciplineExportParams(new URLSearchParams(`periode=semua&${query}`)) as any)
    expect((await get('urut=nama')).students.map(s => s.nama)).toEqual(['Ani <Putri>', 'Budi', 'Cici'])
    // Poin seumur hidup: Ani 210, Cici 15, Budi 0 (pending tidak dihitung).
    expect((await get('urut=poin')).students.map(s => s.nama)).toEqual(['Ani <Putri>', 'Cici', 'Budi'])
    // Jumlah pelanggaran: Ani 3, Budi 1 & Cici 1 (seri → urut kelas).
    expect((await get('urut=jumlah')).students.map(s => s.nama)).toEqual(['Ani <Putri>', 'Budi', 'Cici'])
    const baru = await get('urut=nama&urutTanggal=baru')
    expect(baru.students[0].items.map(i => i.tanggal)).toEqual(['2026-08-02', '2026-08-01', '2026-03-01'])
    expect(baru.students.map(s => s.no)).toEqual([1, 2, 3])
  })

  it('membangun Excel dengan sel identitas digabung dan PDF dengan rowspan', async () => {
    const report = await getDisciplineViolationReport(db, parseDisciplineExportParams(new URLSearchParams('periode=semua')) as any)
    const zip = await JSZip.loadAsync(buildDisciplineViolationXlsx(report))
    const sheet = await zip.file('xl/worksheets/sheet1.xml')!.async('string')
    // Header di baris 4; Budi di baris 5; Ani di baris 6-8 (3 pelanggaran).
    expect(sheet).toContain('<mergeCell ref="A6:A8"/>')
    expect(sheet).toContain('<mergeCell ref="C6:C8"/>')
    expect(sheet).toContain('<mergeCell ref="G6:G8"/>')
    expect(sheet).toContain('Ani &lt;Putri&gt;')
    expect(sheet).toContain('Terlambat (menunggu verifikasi)')
    expect(sheet).toContain('state="frozen"')

    const html = buildDisciplineViolationHtml({ ...report, kopUrl: 'https://x/kopsurat.png', baseUrl: 'https://x' })
    expect(html).toContain('rowspan="3"')
    expect(html).toContain('Ani &lt;Putri&gt;')
    expect(html).not.toContain('<Putri>')
  })
})
