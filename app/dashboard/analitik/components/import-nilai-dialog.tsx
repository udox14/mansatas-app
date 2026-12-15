'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SEMESTER_KEYS, SEMESTER_MAP } from '@/app/dashboard/akademik/nilai/constants'
import { importNilaiDariExcel } from '../actions'

type ImportNilaiDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionKey: number
}

const IMPORT_TARGETS: Array<{ value: string; label: string }> = [
  ...SEMESTER_KEYS.map((key) => ({ value: key, label: SEMESTER_MAP[key] })),
  { value: 'nilai_um', label: 'Ujian Madrasah (UM)' },
]

function ImportNilaiDialogBody({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [targetImport, setTargetImport] = useState('nilai_smt1')
  const [isImporting, setIsImporting] = useState(false)
  const [importLogs, setImportLogs] = useState<string[]>([])
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [importProgress, setImportProgress] = useState<{
    current: number
    total: number
    fileName: string
  } | null>(null)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setIsImporting(true)
    setImportLogs([])
    setStatusBanner(null)
    setImportProgress({ current: 0, total: files.length, fileName: 'Memuat pemroses Excel...' })

    let XLSX: typeof import('xlsx')
    try {
      XLSX = await import('xlsx')
    } catch {
      setStatusBanner({
        type: 'error',
        message: 'Gagal memuat modul Excel. Silakan muat ulang halaman lalu coba lagi.',
      })
      setIsImporting(false)
      setImportProgress(null)
      e.target.value = ''
      return
    }

    let allLogs: string[] = []
    let totalFilesSucceeded = 0
    let totalStudentsSaved = 0

    for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
      const file = files[fileIndex]
      setImportProgress({ current: fileIndex + 1, total: files.length, fileName: file.name })

      try {
        const buffer = await file.arrayBuffer()
        const workbook = XLSX.read(buffer, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        if (!firstSheetName) {
          allLogs.push(`[${file.name}] Gagal: File tidak memiliki sheet.`)
          continue
        }

        const worksheet = workbook.Sheets[firstSheetName]
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][]

        let headerRowIndex = -1
        let nisnColIndex = -1

        for (let i = 0; i < rawData.length; i++) {
          const row = rawData[i]
          if (!Array.isArray(row)) continue
          for (let j = 0; j < row.length; j++) {
            const cell = row[j]
            if (typeof cell === 'string' && cell.toUpperCase().trim() === 'NISN') {
              headerRowIndex = i
              nisnColIndex = j
              break
            }
          }
          if (headerRowIndex !== -1) break
        }

        if (headerRowIndex === -1) {
          allLogs.push(`[${file.name}] Gagal: Kolom "NISN" tidak terdeteksi.`)
          continue
        }

        let isTwoRowHeader = false
        if (headerRowIndex + 1 < rawData.length) {
          const nextRow = rawData[headerRowIndex + 1]
          const nisnCellBelow = nextRow?.[nisnColIndex]
          if (
            nisnCellBelow === undefined ||
            nisnCellBelow === null ||
            String(nisnCellBelow).trim() === ''
          ) {
            isTwoRowHeader = true
          }
        }

        const headers: string[] = []
        const row1 = rawData[headerRowIndex] || []
        const row2 = isTwoRowHeader ? rawData[headerRowIndex + 1] || [] : []
        const maxCols = Math.max(row1.length, row2.length)

        for (let col = 0; col < maxCols; col++) {
          const val1 = row1[col] ? String(row1[col]).trim() : ''
          const val2 = isTwoRowHeader && row2[col] ? String(row2[col]).trim() : ''
          const finalHeader = (val2 || val1 || `KOLOM_${col}`)
            .replace(/\r?\n|\r/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
          headers.push(finalHeader)
        }

        const dataStartIndex = isTwoRowHeader ? headerRowIndex + 2 : headerRowIndex + 1
        const jsonData: Record<string, unknown>[] = []

        for (let i = dataStartIndex; i < rawData.length; i++) {
          const rowData = rawData[i]
          if (!rowData || rowData.length === 0) continue
          const nisnVal = rowData[nisnColIndex]
          if (nisnVal === undefined || nisnVal === null || String(nisnVal).trim() === '') continue

          const obj: Record<string, unknown> = {}
          for (let col = 0; col < headers.length; col++) {
            const cellVal = rowData[col]
            if (cellVal !== undefined && cellVal !== null && String(cellVal).trim() !== '') {
              obj[headers[col]] = cellVal
            }
          }
          jsonData.push(obj)
        }

        if (jsonData.length === 0) {
          allLogs.push(`[${file.name}] Tidak ada baris data siswa di bawah header.`)
          continue
        }

        const importResults = []
        for (let offset = 0; offset < jsonData.length; offset += 500) {
          importResults.push(
            await importNilaiDariExcel(jsonData.slice(offset, offset + 500), targetImport)
          )
        }

        const firstError = importResults.find((result) => result.error)?.error
        if (firstError) {
          allLogs.push(`[${file.name}] Error: ${firstError}`)
        } else {
          totalFilesSucceeded++
          totalStudentsSaved += importResults.reduce(
            (sum, result) => sum + (result.importedCount ?? 0),
            0
          )
          const chunkLogs = importResults.flatMap((result) => result.logs || [])
          if (chunkLogs.length > 0) {
            const enrichedLogs = chunkLogs.map((log) => {
              const match = log.match(/NISN[:\s]*(\S+)/i)
              if (match && match[1]) {
                const targetNisn = match[1]
                const rowData = jsonData.find((r) => {
                  const k = Object.keys(r).find((key) => key.toUpperCase().trim() === 'NISN')
                  return k && String(r[k]).trim() === targetNisn
                })
                if (rowData) {
                  const nameKey = Object.keys(rowData).find((key) => {
                    const up = key.toUpperCase().trim()
                    return up === 'NAMA' || up === 'NAMA LENGKAP' || up === 'NAMA_LENGKAP' || up === 'NAMA SISWA'
                  })
                  const studentName = nameKey ? String(rowData[nameKey]) : ''
                  if (studentName && !log.toUpperCase().includes(studentName.toUpperCase())) {
                    return `[${file.name}] ${log.replace(targetNisn, `${targetNisn} (${studentName})`)}`
                  }
                }
              }
              return `[${file.name}] ${log}`
            })
            allLogs = [...allLogs, ...enrichedLogs]
          }
        }
      } catch {
        allLogs.push(`[${file.name}] Gagal membaca file Excel. Pastikan format file valid.`)
      }
    }

    setIsImporting(false)
    setImportProgress(null)
    e.target.value = ''

    if (totalFilesSucceeded > 0) {
      setStatusBanner({
        type: 'success',
        message: `Berhasil memproses ${totalFilesSucceeded} dari ${files.length} file (${totalStudentsSaved} data nilai siswa diperbarui).`,
      })
      router.refresh()
    } else {
      setStatusBanner({
        type: 'error',
        message: 'Tidak ada file yang berhasil diimpor. Periksa rincian catatan di bawah.',
      })
    }

    if (allLogs.length > 0) {
      setImportLogs(allLogs)
    }
  }

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-base">
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          Import Nilai RDM / Ujian Madrasah
        </DialogTitle>
        <DialogDescription className="text-xs">
          Unggah satu atau beberapa file Excel sekaligus. Kolom NISN dan mata pelajaran dideteksi otomatis.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-1">
        <div className="space-y-1.5">
          <Label htmlFor="target-import-select" className="text-xs font-medium">
            Target Data Nilai
          </Label>
          <Select value={targetImport} onValueChange={setTargetImport} disabled={isImporting}>
            <SelectTrigger id="target-import-select" className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {IMPORT_TARGETS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="excel-upload-input" className="text-xs font-medium">
            Pilih File Excel (.xlsx / .xls / .csv)
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="excel-upload-input"
              type="file"
              accept=".xlsx,.xls,.csv"
              multiple
              onChange={handleFileUpload}
              disabled={isImporting}
              className="h-10 cursor-pointer text-xs file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-emerald-50 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-emerald-700 hover:file:bg-emerald-100 dark:file:bg-emerald-950/60 dark:file:text-emerald-300"
            />
          </div>
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Upload className="h-3 w-3 shrink-0" />
            Mendukung header 1 baris maupun 2 baris bawaan RDM.
          </p>
        </div>

        {isImporting && importProgress && (
          <div className="space-y-2 rounded-lg border border-surface bg-surface-2 p-3">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                Memproses file...
              </span>
              <span className="tabular-nums text-muted-foreground">
                {importProgress.current} / {importProgress.total}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className="h-1.5 bg-emerald-600 transition-all duration-300"
                style={{
                  width: `${Math.round((importProgress.current / Math.max(1, importProgress.total)) * 100)}%`,
                }}
              />
            </div>
            <p className="truncate text-[11px] text-muted-foreground">{importProgress.fileName}</p>
          </div>
        )}

        {statusBanner && (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium ${
              statusBanner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300'
            }`}
          >
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{statusBanner.message}</span>
          </div>
        )}

        {importLogs.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-amber-200 dark:border-amber-900">
            <div className="flex items-center gap-2 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Catatan Baris ({importLogs.length})
            </div>
            <ScrollArea className="h-36 bg-surface-2/50 p-3 font-mono text-[11px] text-muted-foreground">
              <div className="space-y-1">
                {importLogs.map((log, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span className="text-amber-600 dark:text-amber-400">•</span>
                    <span>{log}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isImporting}>
          Tutup
        </Button>
      </DialogFooter>
    </div>
  )
}

export function ImportNilaiDialog({
  open,
  onOpenChange,
  sessionKey,
}: ImportNilaiDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <ImportNilaiDialogBody key={sessionKey} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
