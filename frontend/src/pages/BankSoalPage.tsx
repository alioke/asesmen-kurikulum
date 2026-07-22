import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'
import type { BankSoal, MataKuliahRef, ProdiRef } from '@/types'

export default function BankSoalPage() {
  const { user, isAdmin, canManageBankSoal } = useAuthStore()
  const [bankSoals, setBankSoals] = useState<BankSoal[]>([])
  const [mataKuliahs, setMataKuliahs] = useState<MataKuliahRef[]>([])
  const [prodis, setProdis] = useState<ProdiRef[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [filterProdi, setFilterProdi] = useState('')
  const [mataKuliahRefId, setMataKuliahRefId] = useState('')
  const [nama, setNama] = useState('')
  const [deskripsi, setDeskripsi] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const load = () => {
    setLoading(true)
    Promise.all([api.get('/bank-soal'), api.get('/referensi/mata-kuliah'), api.get('/referensi/prodi')])
      .then(([bsRes, mkRes, prodiRes]) => {
        setBankSoals(bsRes.data)
        setMataKuliahs(mkRes.data)
        setProdis(prodiRes.data)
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
      await api.post('/bank-soal', {
        mata_kuliah_ref_id: Number(mataKuliahRefId),
        nama,
        deskripsi: deskripsi || null,
      })
      setShowForm(false)
      setNama('')
      setDeskripsi('')
      setMataKuliahRefId('')
      load()
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal membuat bank soal'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const onDelete = async (id: number) => {
    if (!confirm('Hapus bank soal ini beserta semua soal di dalamnya?')) return
    await api.delete(`/bank-soal/${id}`)
    load()
  }

  const canManage = (bs: BankSoal) => isAdmin() || bs.owner_id === user?.id

  const mataKuliahOptions = filterProdi
    ? mataKuliahs.filter((mk) => String(mk.prodi_ref_id) === filterProdi)
    : mataKuliahs

  return (
    <div className="w-full max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Bank Soal</h1>
          {!canManageBankSoal() && (
            <p className="text-sm text-slate-500">Mode lihat saja (oversight) — hanya pemilik & admin yang bisa mengelola.</p>
          )}
        </div>
        {canManageBankSoal() && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
          >
            {showForm ? 'Batal' : '+ Bank Soal Baru'}
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={onSubmit}
          className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Filter Prodi (opsional)</label>
            <select
              value={filterProdi}
              onChange={(e) => {
                setFilterProdi(e.target.value)
                setMataKuliahRefId('')
              }}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Semua Prodi</option>
              {prodis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Mata Kuliah</label>
            <select
              value={mataKuliahRefId}
              onChange={(e) => setMataKuliahRefId(e.target.value)}
              required
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Pilih mata kuliah...</option>
              {mataKuliahOptions.map((mk) => (
                <option key={mk.id} value={mk.id}>
                  {mk.kode} — {mk.nama} {mk.sub_cpmks_count === 0 ? '(belum ada Sub-CPMK)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Bank Soal</label>
            <input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              placeholder="mis. UTS Ganjil 2026/2027"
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
              <th className="px-4 py-2.5 font-medium">Dosen Pemilik</th>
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
            {!loading && bankSoals.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Belum ada bank soal.
                </td>
              </tr>
            )}
            {bankSoals.map((bs) => (
              <tr key={bs.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5">
                  <Link to={`/bank-soal/${bs.id}`} className="text-blue-600 hover:underline font-medium">
                    {bs.nama}
                  </Link>
                  {bs.deskripsi && <p className="text-xs text-slate-400">{bs.deskripsi}</p>}
                </td>
                <td className="px-4 py-2.5 text-slate-600">
                  {bs.mata_kuliah_ref?.kode} — {bs.mata_kuliah_ref?.nama}
                </td>
                <td className="px-4 py-2.5 text-slate-600">{bs.owner?.name ?? '-'}</td>
                <td className="px-4 py-2.5 text-right text-slate-600">{bs.soals_count ?? 0}</td>
                <td className="px-4 py-2.5 text-right">
                  {canManage(bs) && (
                    <button
                      onClick={() => onDelete(bs.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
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
