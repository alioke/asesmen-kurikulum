import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '@/api/axios'
import type { PercobaanUjian, SesiUjian } from '@/types'

const STATUS_LABEL: Record<string, string> = {
  berlangsung: 'Sedang Mengerjakan',
  disubmit: 'Menunggu Penilaian',
  dinilai: 'Sudah Dinilai',
}

export default function SesiUjianDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [sesi, setSesi] = useState<SesiUjian | null>(null)
  const [percobaans, setPercobaans] = useState<PercobaanUjian[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.get(`/sesi-ujian/${id}`), api.get(`/sesi-ujian/${id}/percobaan`)])
      .then(([sRes, pRes]) => {
        setSesi(sRes.data)
        setPercobaans(pRes.data)
      })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <p className="text-sm text-slate-400">Memuat...</p>

  const rerata =
    percobaans.filter((p) => p.total_skor !== null).length > 0
      ? (
          percobaans.reduce((sum, p) => sum + (p.total_skor ? Number(p.total_skor) : 0), 0) /
          percobaans.filter((p) => p.total_skor !== null).length
        ).toFixed(1)
      : '-'

  return (
    <div className="w-full max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800">{sesi?.judul}</h1>
        <p className="text-sm text-slate-500">
          {sesi?.paket_ujian?.nama} · Kode akses:{' '}
          <span className="font-mono font-semibold">{sesi?.kode_akses}</span>
        </p>
        <Link to={`/paket-soal/${sesi?.paket_ujian_id}`} className="text-sm text-blue-600 hover:underline">
          &larr; Kembali ke Paket Soal
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm text-slate-500 mb-1">Jumlah Peserta</p>
          <p className="text-2xl font-bold text-slate-800">{percobaans.length}</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <p className="text-sm text-slate-500 mb-1">Rata-rata Skor</p>
          <p className="text-2xl font-bold text-slate-800">{rerata}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Nama</th>
              <th className="px-4 py-2.5 font-medium">NRP</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium text-right">Skor</th>
            </tr>
          </thead>
          <tbody>
            {percobaans.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                  Belum ada mahasiswa yang mengerjakan.
                </td>
              </tr>
            )}
            {percobaans.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5 text-slate-800 font-medium">{p.user?.name}</td>
                <td className="px-4 py-2.5 text-slate-600">{p.user?.nrp ?? '-'}</td>
                <td className="px-4 py-2.5 text-slate-600">{STATUS_LABEL[p.status] ?? p.status}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-slate-800">
                  {p.total_skor ?? '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
