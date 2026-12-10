'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Search, ArrowLeftRight, UserPlus } from 'lucide-react'
import { MutasiModal } from './mutasi-modal'
import { TambahSiswaModal } from './tambah-siswa-modal'

type SiswaType = { id: string; nisn: string; nama_lengkap: string; jenis_kelamin: string; status: string }

export function DetailKelasClient({ siswaData, kelasId, tingkatKelas, canManage = false }: { siswaData: SiswaType[]; kelasId: string; tingkatKelas: number; canManage?: boolean }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [isMutasiOpen, setIsMutasiOpen] = useState(false)
  const [selectedSiswa, setSelectedSiswa] = useState<SiswaType | null>(null)

  const filteredData = siswaData.filter(s =>
    s.nama_lengkap.toLowerCase().includes(searchTerm.toLowerCase()) || s.nisn.includes(searchTerm)
  )

  const jumlahL = siswaData.filter(s => s.jenis_kelamin === 'L').length
  const jumlahP = siswaData.filter(s => s.jenis_kelamin === 'P').length

  return (
    <div className="space-y-3">
      {/* Statistik L/P */}
      <div className="flex gap-2">
        <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900 rounded-lg px-3 py-2">
          <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400 uppercase tracking-wide">Laki-laki</span>
          <span className="text-lg font-black text-blue-700 dark:text-blue-300 leading-none">{jumlahL}</span>
        </div>
        <div className="flex items-center gap-2 bg-pink-50 dark:bg-pink-950/30 border border-pink-100 dark:border-pink-900 rounded-lg px-3 py-2">
          <span className="text-[10px] font-bold text-pink-500 dark:text-pink-400 uppercase tracking-wide">Perempuan</span>
          <span className="text-lg font-black text-pink-700 dark:text-pink-300 leading-none">{jumlahP}</span>
        </div>
        <div className="flex items-center gap-2 bg-surface border border-surface rounded-lg px-3 py-2">
          <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">Total</span>
          <span className="text-lg font-black text-slate-700 dark:text-slate-300 leading-none">{siswaData.length}</span>
        </div>
      </div>

      <div className="flex gap-2 items-center">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <Input placeholder="Cari siswa..." className="pl-8 h-8 text-sm rounded-md" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        {canManage && <TambahSiswaModal kelasId={kelasId} />}
      </div>

      <div className="bg-surface rounded-lg border border-surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-surface-2 hover:bg-surface-2">
              <TableHead className="h-9 w-12 text-center text-xs font-semibold text-slate-500 dark:text-slate-400 dark:text-slate-500">No</TableHead>
              <TableHead className="h-9 w-28 text-xs font-semibold text-slate-500 dark:text-slate-400 dark:text-slate-500">NISN</TableHead>
              <TableHead className="h-9 text-xs font-semibold text-slate-500 dark:text-slate-400 dark:text-slate-500">Nama Lengkap</TableHead>
              <TableHead className="h-9 text-xs font-semibold text-slate-500 dark:text-slate-400 dark:text-slate-500 text-center w-12">L/P</TableHead>
              <TableHead className="h-9 text-right text-xs font-semibold text-slate-500 dark:text-slate-400 dark:text-slate-500 px-4 w-24">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="h-24 text-center text-sm text-slate-400 dark:text-slate-500">Belum ada siswa di kelas ini.</TableCell></TableRow>
            ) : filteredData.map((s, i) => (
              <TableRow key={s.id} className="hover:bg-surface-2/60 border-surface-2 group">
                <TableCell className="text-center text-xs text-slate-400 dark:text-slate-500 py-2.5">{i + 1}</TableCell>
                <TableCell className="text-xs font-medium text-slate-600 dark:text-slate-400 dark:text-slate-300 dark:text-slate-600 py-2.5 font-mono">{s.nisn}</TableCell>
                <TableCell className="text-sm font-medium text-slate-800 dark:text-slate-200 dark:text-slate-100 py-2.5">{s.nama_lengkap}</TableCell>
                <TableCell className="text-center text-xs py-2.5">
                  <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${s.jenis_kelamin === 'L' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'}`}>{s.jenis_kelamin}</span>
                </TableCell>
                <TableCell className="text-right px-4 py-2.5">
                  {canManage && <button
                    onClick={() => { setSelectedSiswa(s); setIsMutasiOpen(true) }}
                    className="flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 ml-auto opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ArrowLeftRight className="h-3 w-3" /> Mutasi
                  </button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {canManage && <MutasiModal isOpen={isMutasiOpen} onClose={() => setIsMutasiOpen(false)} siswa={selectedSiswa} currentKelasId={kelasId} tingkat={tingkatKelas} />}
    </div>
  )
}