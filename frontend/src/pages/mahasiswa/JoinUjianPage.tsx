import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/api/axios'
import type { PercobaanUjian } from '@/types'

const STATUS_LABEL: Record<string, string> = {
  berlangsung: 'Sedang dikerjakan',
  disubmit: 'Menunggu penilaian',
  dinilai: 'Sudah dinilai',
}

export default function JoinUjianPage() {
  const navigate = useNavigate()
  const [kode, setKode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [riwayat, setRiwayat] = useState<PercobaanUjian[]>([])
  const [loadingRiwayat, setLoadingRiwayat] = useState(true)

  const loadRiwayat = () => {
    setLoadingRiwayat(true)
    api
      .get('/ujian/riwayat')
      .then((res) => setRiwayat(res.data))
      .finally(() => setLoadingRiwayat(false))
  }

  useEffect(() => {
    loadRiwayat()
  }, [])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await api.post('/ujian/join', { kode_akses: kode.trim() })
      navigate(`/ujian/kerjakan/${res.data.percobaan_id}`)
    } catch (err: unknown) {
      const response = (err as { response?: { data?: { message?: string; percobaan_id?: number } } })?.response
      if (response?.data?.percobaan_id) {
        navigate(`/ujian/hasil/${response.data.percobaan_id}`)
        return
      }
      setError(response?.data?.message ?? 'Gagal masuk ujian')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-lg">
      <h1 className="text-xl font-bold text-slate-800 mb-1">Ujian</h1>
      <p className="text-sm text-slate-500 mb-6">Masukkan kode akses yang diberikan dosen untuk mulai mengerjakan.</p>

      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
        <label className="block text-sm font-medium text-slate-700 mb-2">Kode Akses</label>
        <input
          value={kode}
          onChange={(e) => setKode(e.target.value.toUpperCase())}
          required
          maxLength={8}
          className="w-full text-center text-2xl font-mono tracking-[0.3em] border border-slate-200 rounded-lg px-3 py-3 mb-3 uppercase"
          placeholder="XXXXXX"
        />
        {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
        <button
          type="submit"
          disabled={submitting || !kode.trim()}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {submitting ? 'Memeriksa...' : 'Masuk Ujian'}
        </button>
      </form>

      <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3">Riwayat Ujian Saya</h2>
      <div className="space-y-2">
        {loadingRiwayat && <p className="text-sm text-slate-400">Memuat...</p>}
        {!loadingRiwayat && riwayat.length === 0 && (
          <p className="text-sm text-slate-400">Belum pernah mengerjakan ujian.</p>
        )}
        {riwayat.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-sm font-medium text-slate-800">{p.sesi_ujian?.judul}</p>
              <p className="text-xs text-slate-500">{STATUS_LABEL[p.status] ?? p.status}</p>
            </div>
            <div className="flex items-center gap-3">
              {p.total_skor !== null && (
                <span className="text-sm font-semibold text-slate-800">{p.total_skor}</span>
              )}
              {p.status === 'berlangsung' ? (
                <button
                  onClick={() => navigate(`/ujian/kerjakan/${p.id}`)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Lanjutkan
                </button>
              ) : (
                <button
                  onClick={() => navigate(`/ujian/hasil/${p.id}`)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Lihat Hasil
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
