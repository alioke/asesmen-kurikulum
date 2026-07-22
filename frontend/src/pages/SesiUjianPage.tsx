import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/axios'
import type { SesiUjian, StatusSesiUjian } from '@/types'

const STATUS_LABEL: Record<StatusSesiUjian, string> = {
  pending: 'Belum Aktif',
  aktif: 'Aktif',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
}

const STATUS_COLOR: Record<StatusSesiUjian, string> = {
  pending: 'bg-slate-100 text-slate-600',
  aktif: 'bg-green-100 text-green-700',
  selesai: 'bg-blue-100 text-blue-700',
  dibatalkan: 'bg-red-100 text-red-700',
}

export default function SesiUjianPage() {
  const [sesis, setSesis] = useState<SesiUjian[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/sesi-ujian')
      .then((res) => setSesis(res.data))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="w-full max-w-5xl">
      <h1 className="text-xl font-bold text-slate-800 mb-1">Sesi Ujian</h1>
      <p className="text-sm text-slate-500 mb-6">
        Semua sesi ujian yang terlihat dalam lingkup Anda. Buat sesi baru lewat halaman Paket Soal.
      </p>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Judul</th>
              <th className="px-4 py-2.5 font-medium">Paket Soal</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Kode Akses</th>
              <th className="px-4 py-2.5 font-medium text-right">Peserta</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Memuat...
                </td>
              </tr>
            )}
            {!loading && sesis.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Belum ada sesi ujian.
                </td>
              </tr>
            )}
            {sesis.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5">
                  <Link to={`/sesi-ujian/${s.id}`} className="text-blue-600 hover:underline font-medium">
                    {s.judul}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-slate-600">
                  {s.paket_ujian?.nama} · {s.paket_ujian?.mata_kuliah_ref?.kode}
                </td>
                <td className="px-4 py-2.5">
                  <span className={`text-xs rounded-full px-2 py-0.5 ${STATUS_COLOR[s.status]}`}>
                    {STATUS_LABEL[s.status]}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-slate-700">{s.kode_akses}</td>
                <td className="px-4 py-2.5 text-right text-slate-600">{s.percobaan_ujians_count ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
