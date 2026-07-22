import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'
import type { MataKuliahRef, PaketUjian } from '@/types'

export default function PaketSoalPage() {
  const { user, isAdmin, canManageBankSoal } = useAuthStore()
  const [pakets, setPakets] = useState<PaketUjian[]>([])
  const [mataKuliahs, setMataKuliahs] = useState<MataKuliahRef[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [mataKuliahRefId, setMataKuliahRefId] = useState('')
  const [nama, setNama] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [durasiMenit, setDurasiMenit] = useState<number | ''>('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([api.get('/paket-ujian'), api.get('/referensi/mata-kuliah')])
      .then(([pRes, mkRes]) => {
        setPakets(pRes.data)
        setMataKuliahs(mkRes.data)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await api.post('/paket-ujian', {
        mata_kuliah_ref_id: Number(mataKuliahRefId),
        nama,
        deskripsi: deskripsi || null,
        durasi_menit: durasiMenit || null,
      })
      setShowForm(false)
      setNama('')
      setDeskripsi('')
      setDurasiMenit('')
      setMataKuliahRefId('')
      load()
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal membuat paket soal'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const onDelete = async (id: number) => {
    if (!confirm('Hapus paket soal ini beserta sesi ujian yang menggunakannya?')) return
    await api.delete(`/paket-ujian/${id}`)
    load()
  }

  const canManage = (p: PaketUjian) => isAdmin() || p.owner_id === user?.id

  return (
    <div className="w-full max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Paket Soal</h1>
          <p className="text-sm text-slate-500">
            Kurasi soal dari Bank Soal yang siap dipakai untuk Sesi Ujian.
          </p>
        </div>
        {canManageBankSoal() && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
          >
            {showForm ? 'Batal' : '+ Paket Soal Baru'}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={onSubmit}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Mata Kuliah</label>
            <select
              value={mataKuliahRefId}
              onChange={(e) => setMataKuliahRefId(e.target.value)}
              required
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Pilih mata kuliah...</option>
              {mataKuliahs.map((mk) => (
                <option key={mk.id} value={mk.id}>
                  {mk.kode} — {mk.nama}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Paket Soal</label>
            <input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="mis. UTS Ganjil 2026/2027"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Durasi (menit, opsional)</label>
            <input
              type="number"
              min={1}
              value={durasiMenit}
              onChange={(e) => setDurasiMenit(e.target.value ? Number(e.target.value) : '')}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="Kosongkan jika tanpa batas waktu"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Deskripsi (opsional)</label>
            <textarea
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              rows={2}
            />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Menyimpan...' : 'Simpan'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Nama</th>
              <th className="px-4 py-2.5 font-medium">Mata Kuliah</th>
              <th className="px-4 py-2.5 font-medium">Pemilik</th>
              <th className="px-4 py-2.5 font-medium text-right">Jumlah Soal</th>
              <th className="px-4 py-2.5 font-medium text-right">Aksi</th>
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
            {!loading && pakets.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Belum ada paket soal.
                </td>
              </tr>
            )}
            {pakets.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5">
                  <Link to={`/paket-soal/${p.id}`} className="text-blue-600 hover:underline font-medium">
                    {p.nama}
                  </Link>
                  {p.deskripsi && <p className="text-xs text-slate-400">{p.deskripsi}</p>}
                </td>
                <td className="px-4 py-2.5 text-slate-600">
                  {p.mata_kuliah_ref?.kode} — {p.mata_kuliah_ref?.nama}
                </td>
                <td className="px-4 py-2.5 text-slate-600">{p.owner?.name ?? '-'}</td>
                <td className="px-4 py-2.5 text-right text-slate-600">{p.soals_count ?? 0}</td>
                <td className="px-4 py-2.5 text-right">
                  {canManage(p) && (
                    <button onClick={() => onDelete(p.id)} className="text-xs text-red-500 hover:underline">
                      Hapus
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
