import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'
import type { BankSoal, PaketUjian, SesiUjian, Soal, StatusSesiUjian } from '@/types'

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

export default function PaketSoalDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user, isAdmin } = useAuthStore()
  const [paket, setPaket] = useState<PaketUjian | null>(null)
  const [sesis, setSesis] = useState<SesiUjian[]>([])
  const [loading, setLoading] = useState(true)

  const [bankSoals, setBankSoals] = useState<BankSoal[]>([])
  const [showAddSoal, setShowAddSoal] = useState(false)
  const [selectedBankSoalId, setSelectedBankSoalId] = useState('')
  const [bankSoalSoals, setBankSoalSoals] = useState<Soal[]>([])
  const [selectedSoalIds, setSelectedSoalIds] = useState<Set<number>>(new Set())
  const [addingSoal, setAddingSoal] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [showSesiForm, setShowSesiForm] = useState(false)
  const [sesiJudul, setSesiJudul] = useState('')
  const [sesiMulaiAt, setSesiMulaiAt] = useState('')
  const [sesiSelesaiAt, setSesiSelesaiAt] = useState('')
  const [sesiSubmitting, setSesiSubmitting] = useState(false)
  const [sesiError, setSesiError] = useState<string | null>(null)

  const canManage = isAdmin() || paket?.owner_id === user?.id

  const load = () => {
    setLoading(true)
    Promise.all([api.get(`/paket-ujian/${id}`), api.get('/sesi-ujian', { params: { paket_ujian_id: id } })])
      .then(([pRes, sRes]) => {
        setPaket(pRes.data)
        setSesis(sRes.data)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [id])

  const openAddSoal = () => {
    setShowAddSoal(true)
    if (paket) {
      api
        .get('/bank-soal', { params: { mata_kuliah_ref_id: paket.mata_kuliah_ref_id } })
        .then((res) => setBankSoals(res.data.filter((b: BankSoal) => b.owner_id === paket.owner_id)))
    }
  }

  const onPickBankSoal = (bankSoalId: string) => {
    setSelectedBankSoalId(bankSoalId)
    setSelectedSoalIds(new Set())
    setBankSoalSoals([])
    if (!bankSoalId) return
    api.get(`/bank-soal/${bankSoalId}/soal`).then((res) => setBankSoalSoals(res.data))
  }

  const existingSoalIds = new Set((paket?.soals ?? []).map((s) => s.id))

  const toggleSoalSelected = (soalId: number) => {
    setSelectedSoalIds((prev) => {
      const next = new Set(prev)
      if (next.has(soalId)) next.delete(soalId)
      else next.add(soalId)
      return next
    })
  }

  const onAddSelectedSoal = async () => {
    setAddingSoal(true)
    setError(null)
    try {
      for (const soalId of selectedSoalIds) {
        await api.post(`/paket-ujian/${id}/soal`, { soal_id: soalId });
      }
      setShowAddSoal(false)
      setSelectedBankSoalId('')
      setSelectedSoalIds(new Set())
      load()
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal menambah soal ke paket'
      )
    } finally {
      setAddingSoal(false)
    }
  }

  const onRemoveSoal = async (soalId: number) => {
    if (!confirm('Keluarkan soal ini dari paket?')) return
    await api.delete(`/paket-ujian/${id}/soal/${soalId}`)
    load()
  }

  const onCreateSesi = async (e: FormEvent) => {
    e.preventDefault()
    setSesiError(null)
    setSesiSubmitting(true)
    try {
      await api.post('/sesi-ujian', {
        paket_ujian_id: Number(id),
        judul: sesiJudul,
        mulai_at: sesiMulaiAt || null,
        selesai_at: sesiSelesaiAt || null,
      })
      setShowSesiForm(false)
      setSesiJudul('')
      setSesiMulaiAt('')
      setSesiSelesaiAt('')
      load()
    } catch (err: unknown) {
      setSesiError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal membuat sesi ujian'
      )
    } finally {
      setSesiSubmitting(false)
    }
  }

  const onChangeSesiStatus = async (sesiId: number, status: StatusSesiUjian) => {
    await api.put(`/sesi-ujian/${sesiId}`, { status })
    load()
  }

  const copyKode = (kode: string) => {
    navigator.clipboard?.writeText(kode)
  }

  if (loading) return <p className="text-sm text-slate-400">Memuat...</p>

  return (
    <div className="w-full max-w-5xl space-y-8">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{paket?.nama}</h1>
        <p className="text-sm text-slate-500">
          {paket?.mata_kuliah_ref?.kode} — {paket?.mata_kuliah_ref?.nama}
          {paket?.durasi_menit && ` · Durasi: ${paket.durasi_menit} menit`}
        </p>
        <Link to="/paket-soal" className="text-sm text-blue-600 hover:underline">
          &larr; Kembali ke Paket Soal
        </Link>
      </div>

      {/* Soal dalam paket */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Soal dalam Paket</h2>
          {canManage && (
            <button
              onClick={() => (showAddSoal ? setShowAddSoal(false) : openAddSoal())}
              className="text-sm border-2 border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg px-3 py-1.5 font-semibold"
            >
              {showAddSoal ? 'Tutup' : '+ Tambah dari Bank Soal'}
            </button>
          )}
        </div>

        {showAddSoal && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-4 space-y-3">
            <select
              value={selectedBankSoalId}
              onChange={(e) => onPickBankSoal(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">Pilih Bank Soal...</option>
              {bankSoals.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nama}
                </option>
              ))}
            </select>

            {bankSoalSoals.length > 0 && (
              <div className="space-y-1.5 max-h-72 overflow-y-auto">
                {bankSoalSoals.map((s) => (
                  <label
                    key={s.id}
                    className={`flex items-start gap-2 p-2 rounded-lg text-sm ${
                      existingSoalIds.has(s.id) ? 'opacity-40' : 'hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={existingSoalIds.has(s.id)}
                      checked={selectedSoalIds.has(s.id)}
                      onChange={() => toggleSoalSelected(s.id)}
                      className="mt-1"
                    />
                    <span>
                      {s.pertanyaan}
                      {existingSoalIds.has(s.id) && <span className="text-xs text-slate-400"> (sudah di paket)</span>}
                    </span>
                  </label>
                ))}
              </div>
            )}

            {error && <p className="text-xs text-red-500">{error}</p>}

            <button
              onClick={onAddSelectedSoal}
              disabled={addingSoal || selectedSoalIds.size === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {addingSoal ? 'Menambah...' : `Tambah ${selectedSoalIds.size} Soal Terpilih`}
            </button>
          </div>
        )}

        <div className="space-y-2">
          {(paket?.soals ?? []).length === 0 && (
            <p className="text-sm text-slate-400">Belum ada soal di paket ini.</p>
          )}
          {(paket?.soals ?? []).map((s, idx) => (
            <div
              key={s.id}
              className="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3"
            >
              <div>
                <span className="text-xs text-slate-400 mr-2">#{idx + 1}</span>
                <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 mr-2">
                  {s.tipe === 'pilihan_ganda' ? 'Pilihan Ganda' : 'Esai'}
                </span>
                <span className="text-sm text-slate-800">{s.pertanyaan}</span>
              </div>
              {canManage && (
                <button onClick={() => onRemoveSoal(s.id)} className="text-xs text-red-500 hover:underline flex-shrink-0">
                  Keluarkan
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Sesi Ujian */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Sesi Ujian</h2>
          {canManage && (
            <button
              onClick={() => setShowSesiForm((v) => !v)}
              className="text-sm border-2 border-purple-200 text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg px-3 py-1.5 font-semibold"
            >
              {showSesiForm ? 'Batal' : '+ Sesi Ujian Baru'}
            </button>
          )}
        </div>

        {showSesiForm && (
          <form onSubmit={onCreateSesi} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 mb-4 space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Judul Sesi</label>
              <input
                value={sesiJudul}
                onChange={(e) => setSesiJudul(e.target.value)}
                required
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="mis. UTS Psikologi Pemasaran - Kelas A"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mulai (opsional)</label>
                <input
                  type="datetime-local"
                  value={sesiMulaiAt}
                  onChange={(e) => setSesiMulaiAt(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Selesai (opsional)</label>
                <input
                  type="datetime-local"
                  value={sesiSelesaiAt}
                  onChange={(e) => setSesiSelesaiAt(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            {sesiError && <p className="text-xs text-red-500">{sesiError}</p>}
            <button
              type="submit"
              disabled={sesiSubmitting}
              className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {sesiSubmitting ? 'Menyimpan...' : 'Buat Sesi'}
            </button>
          </form>
        )}

        <div className="space-y-2">
          {sesis.length === 0 && <p className="text-sm text-slate-400">Belum ada sesi ujian.</p>}
          {sesis.map((s) => (
            <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {s.judul}{' '}
                    <span className={`text-xs rounded-full px-2 py-0.5 ${STATUS_COLOR[s.status]}`}>
                      {STATUS_LABEL[s.status]}
                    </span>
                  </p>
                  <button
                    onClick={() => copyKode(s.kode_akses)}
                    className="mt-1 font-mono text-lg tracking-widest bg-slate-100 rounded-lg px-3 py-1 text-slate-800 hover:bg-slate-200"
                    title="Klik untuk salin"
                  >
                    {s.kode_akses}
                  </button>
                  <span className="ml-2 text-xs text-slate-400">{s.percobaan_ujians_count ?? 0} peserta</span>
                </div>
                {canManage && (
                  <div className="flex items-center gap-2">
                    <Link to={`/sesi-ujian/${s.id}`} className="text-xs text-blue-600 hover:underline">
                      Lihat Peserta
                    </Link>
                    <select
                      value={s.status}
                      onChange={(e) => onChangeSesiStatus(s.id, e.target.value as StatusSesiUjian)}
                      className="border border-slate-200 rounded-lg px-2 py-1 text-xs"
                    >
                      <option value="pending">Belum Aktif</option>
                      <option value="aktif">Aktif</option>
                      <option value="selesai">Selesai</option>
                      <option value="dibatalkan">Dibatalkan</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
