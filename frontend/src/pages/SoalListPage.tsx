import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'
import type { BankSoal, OpsiSoal, Soal, SubCpmkRef, TingkatKesulitan, TipeSoal } from '@/types'

const emptyOpsi = (): OpsiSoal => ({ konten: '', is_benar: false })

interface AiPreviewItem {
  sub_cpmk_ref_id: number | null
  tipe: TipeSoal
  pertanyaan: string
  pembahasan: string | null
  tingkat_kesulitan: TingkatKesulitan
  rubrik: string | null
  opsi?: OpsiSoal[]
  selected: boolean
}

export default function SoalListPage() {
  const { id } = useParams<{ id: string }>()
  const { user, isAdmin } = useAuthStore()
  const [bankSoal, setBankSoal] = useState<BankSoal | null>(null)
  const [soals, setSoals] = useState<Soal[]>([])
  const [subCpmks, setSubCpmks] = useState<SubCpmkRef[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [tipe, setTipe] = useState<TipeSoal>('pilihan_ganda')
  const [subCpmkRefId, setSubCpmkRefId] = useState('')
  const [pertanyaan, setPertanyaan] = useState('')
  const [pembahasan, setPembahasan] = useState('')
  const [tingkatKesulitan, setTingkatKesulitan] = useState<TingkatKesulitan>('sedang')
  const [rubrik, setRubrik] = useState('')
  const [opsi, setOpsi] = useState<OpsiSoal[]>([emptyOpsi(), emptyOpsi()])

  const [showAiForm, setShowAiForm] = useState(false)
  const [aiSubCpmkRefId, setAiSubCpmkRefId] = useState('')
  const [aiJumlah, setAiJumlah] = useState(3)
  const [aiTipe, setAiTipe] = useState<TipeSoal>('pilihan_ganda')
  const [aiTingkatKesulitan, setAiTingkatKesulitan] = useState<TingkatKesulitan>('sedang')
  const [aiMateri, setAiMateri] = useState('')
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiSaving, setAiSaving] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiPreview, setAiPreview] = useState<AiPreviewItem[] | null>(null)

  const load = () => {
    setLoading(true)
    api
      .get(`/bank-soal/${id}`)
      .then((res) => {
        setBankSoal(res.data)
        setSoals(res.data.soals ?? [])
        return api.get(`/referensi/mata-kuliah/${res.data.mata_kuliah_ref_id}/sub-cpmk`)
      })
      .then((res) => setSubCpmks(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [id])

  const resetForm = () => {
    setEditingId(null)
    setTipe('pilihan_ganda')
    setSubCpmkRefId('')
    setPertanyaan('')
    setPembahasan('')
    setTingkatKesulitan('sedang')
    setRubrik('')
    setOpsi([emptyOpsi(), emptyOpsi()])
    setError(null)
  }

  const startEdit = (s: Soal) => {
    setEditingId(s.id)
    setTipe(s.tipe)
    setSubCpmkRefId(s.sub_cpmk_ref_id ? String(s.sub_cpmk_ref_id) : '')
    setPertanyaan(s.pertanyaan)
    setPembahasan(s.pembahasan ?? '')
    setTingkatKesulitan(s.tingkat_kesulitan)
    setRubrik(s.rubrik ?? '')
    setOpsi(
      s.opsis && s.opsis.length > 0
        ? s.opsis.map((o) => ({ konten: o.konten, is_benar: o.is_benar }))
        : [emptyOpsi(), emptyOpsi()]
    )
    setShowForm(true)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const payload = {
      sub_cpmk_ref_id: subCpmkRefId ? Number(subCpmkRefId) : null,
      tipe,
      pertanyaan,
      pembahasan: pembahasan || null,
      tingkat_kesulitan: tingkatKesulitan,
      rubrik: tipe === 'esai' ? rubrik || null : null,
      opsi: tipe === 'pilihan_ganda' ? opsi.filter((o) => o.konten.trim() !== '') : undefined,
    }

    try {
      if (editingId) {
        await api.put(`/bank-soal/${id}/soal/${editingId}`, payload)
      } else {
        await api.post(`/bank-soal/${id}/soal`, payload)
      }
      resetForm()
      setShowForm(false)
      load()
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal menyimpan soal'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const onDelete = async (soalId: number) => {
    if (!confirm('Hapus soal ini?')) return
    await api.delete(`/bank-soal/${id}/soal/${soalId}`)
    load()
  }

  const updateOpsi = (idx: number, patch: Partial<OpsiSoal>) => {
    setOpsi((prev) => prev.map((o, i) => (i === idx ? { ...o, ...patch } : o)))
  }

  const canManage = isAdmin() || bankSoal?.owner_id === user?.id

  const onGenerateAi = async (e: FormEvent) => {
    e.preventDefault()
    setAiError(null)
    setAiPreview(null)
    setAiGenerating(true)
    try {
      const res = await api.post(`/bank-soal/${id}/soal/ai-generate`, {
        sub_cpmk_ref_id: Number(aiSubCpmkRefId),
        jumlah: aiJumlah,
        tipe: aiTipe,
        tingkat_kesulitan: aiTingkatKesulitan,
        materi: aiMateri || undefined,
      })
      setAiPreview((res.data.soal as AiPreviewItem[]).map((s) => ({ ...s, selected: true })))
    } catch (err: unknown) {
      setAiError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal generate soal'
      )
    } finally {
      setAiGenerating(false)
    }
  }

  const onSaveAiSelected = async () => {
    if (!aiPreview) return
    const selected = aiPreview.filter((s) => s.selected).map(({ selected: _s, ...rest }) => rest)
    if (selected.length === 0) return

    setAiSaving(true)
    setAiError(null)
    try {
      await api.post(`/bank-soal/${id}/soal/ai-save`, { soal: selected })
      setAiPreview(null)
      setShowAiForm(false)
      load()
    } catch (err: unknown) {
      setAiError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal menyimpan soal hasil AI'
      )
    } finally {
      setAiSaving(false)
    }
  }

  const toggleAiSelected = (idx: number) => {
    setAiPreview((prev) => prev?.map((s, i) => (i === idx ? { ...s, selected: !s.selected } : s)) ?? null)
  }

  return (
    <div className="w-full max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{bankSoal?.nama ?? 'Bank Soal'}</h1>
          <p className="text-sm text-slate-500">
            {bankSoal?.mata_kuliah_ref?.kode} — {bankSoal?.mata_kuliah_ref?.nama}
            {bankSoal?.owner && ` · Dosen: ${bankSoal.owner.name}`}
          </p>
          <Link to="/bank-soal" className="text-sm text-blue-600 hover:underline">
            &larr; Kembali ke Bank Soal
          </Link>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowAiForm((v) => !v)
                setAiPreview(null)
                setAiError(null)
              }}
              className="border-2 border-purple-200 text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {showAiForm ? 'Batal' : '✨ Generate dengan AI'}
            </button>
            <button
              onClick={() => {
                if (showForm) {
                  resetForm()
                  setShowForm(false)
                } else {
                  resetForm()
                  setShowForm(true)
                }
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
            >
              {showForm ? 'Batal' : '+ Soal Baru'}
            </button>
          </div>
        )}
      </div>

      {subCpmks.length === 0 && !loading && (
        <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 mb-6">
          Mata kuliah ini belum punya Sub-CPMK tersinkron dari RPS. Soal masih bisa dibuat tanpa
          tag Sub-CPMK, tapi sebaiknya sinkronkan dulu dari Dashboard.
        </p>
      )}

      {showAiForm && (
        <div className="bg-white rounded-2xl shadow-sm border-2 border-purple-200 p-6 mb-6 space-y-4">
          <form onSubmit={onGenerateAi} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Sub-CPMK target</label>
                <select
                  value={aiSubCpmkRefId}
                  onChange={(e) => setAiSubCpmkRefId(e.target.value)}
                  required
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Pilih Sub-CPMK...</option>
                  {subCpmks.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.kode} — {sc.deskripsi}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Jumlah Soal</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={aiJumlah}
                  onChange={(e) => setAiJumlah(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Tipe Soal</label>
                <select
                  value={aiTipe}
                  onChange={(e) => setAiTipe(e.target.value as TipeSoal)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="pilihan_ganda">Pilihan Ganda</option>
                  <option value="esai">Esai</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Tingkat Kesulitan</label>
                <select
                  value={aiTingkatKesulitan}
                  onChange={(e) => setAiTingkatKesulitan(e.target.value as TingkatKesulitan)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Konteks/materi tambahan (opsional)
              </label>
              <textarea
                value={aiMateri}
                onChange={(e) => setAiMateri(e.target.value)}
                rows={2}
                placeholder="mis. fokus ke studi kasus tertentu, batasan topik, dll."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            {aiError && <p className="text-xs text-red-500">{aiError}</p>}

            <button
              type="submit"
              disabled={aiGenerating || subCpmks.length === 0}
              className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {aiGenerating ? 'Menghasilkan soal...' : 'Generate'}
            </button>
          </form>

          {aiPreview && (
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <p className="text-sm font-medium text-slate-700">
                Preview {aiPreview.length} soal — centang yang mau disimpan, lalu klik Simpan.
              </p>
              {aiPreview.map((s, idx) => (
                <div key={idx} className="border border-slate-200 rounded-lg p-4 flex gap-3">
                  <input
                    type="checkbox"
                    checked={s.selected}
                    onChange={() => toggleAiSelected(idx)}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="text-sm text-slate-800">{s.pertanyaan}</p>
                    {s.tipe === 'pilihan_ganda' && s.opsi && (
                      <ul className="mt-2 space-y-1">
                        {s.opsi.map((o, i) => (
                          <li
                            key={i}
                            className={o.is_benar ? 'text-xs text-green-700 font-medium' : 'text-xs text-slate-500'}
                          >
                            {String.fromCharCode(65 + i)}. {o.konten} {o.is_benar && '✓'}
                          </li>
                        ))}
                      </ul>
                    )}
                    {s.tipe === 'esai' && s.rubrik && (
                      <p className="mt-2 text-xs text-slate-500">
                        <span className="font-medium">Rubrik:</span> {s.rubrik}
                      </p>
                    )}
                    {s.pembahasan && (
                      <p className="mt-1 text-xs text-slate-400">
                        <span className="font-medium">Pembahasan:</span> {s.pembahasan}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              <button
                onClick={onSaveAiSelected}
                disabled={aiSaving || aiPreview.every((s) => !s.selected)}
                className="bg-purple-600 hover:bg-purple-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
              >
                {aiSaving
                  ? 'Menyimpan...'
                  : `Simpan yang Dipilih (${aiPreview.filter((s) => s.selected).length})`}
              </button>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Tipe Soal</label>
              <select
                value={tipe}
                onChange={(e) => setTipe(e.target.value as TipeSoal)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="pilihan_ganda">Pilihan Ganda</option>
                <option value="esai">Esai</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Tingkat Kesulitan</label>
              <select
                value={tingkatKesulitan}
                onChange={(e) => setTingkatKesulitan(e.target.value as TingkatKesulitan)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Sub-CPMK</label>
            <select
              value={subCpmkRefId}
              onChange={(e) => setSubCpmkRefId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">— Tidak ditag —</option>
              {subCpmks.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.kode} ({sc.cpmk_kode}) — {sc.deskripsi}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Pertanyaan</label>
            <textarea
              value={pertanyaan}
              onChange={(e) => setPertanyaan(e.target.value)}
              required
              rows={3}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          {tipe === 'pilihan_ganda' ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Opsi Jawaban (tandai yang benar)
              </label>
              <div className="space-y-2">
                {opsi.map((o, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="opsi_benar"
                      checked={o.is_benar}
                      onChange={() =>
                        setOpsi((prev) => prev.map((p, i) => ({ ...p, is_benar: i === idx })))
                      }
                    />
                    <input
                      value={o.konten}
                      onChange={(e) => updateOpsi(idx, { konten: e.target.value })}
                      placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
                    />
                    {opsi.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setOpsi((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-red-500"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {opsi.length < 6 && (
                <button
                  type="button"
                  onClick={() => setOpsi((prev) => [...prev, emptyOpsi()])}
                  className="text-xs text-blue-600 mt-2"
                >
                  + Tambah opsi
                </button>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Rubrik Penilaian (opsional)
              </label>
              <textarea
                value={rubrik}
                onChange={(e) => setRubrik(e.target.value)}
                rows={3}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                placeholder="Panduan penilaian jawaban esai"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Pembahasan (opsional)</label>
            <textarea
              value={pembahasan}
              onChange={(e) => setPembahasan(e.target.value)}
              rows={2}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Soal'}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {loading && <p className="text-sm text-slate-400">Memuat...</p>}
        {!loading && soals.length === 0 && (
          <p className="text-sm text-slate-400">Belum ada soal di bank soal ini.</p>
        )}
        {soals.map((s, idx) => (
          <div key={s.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-slate-400">#{idx + 1}</span>
                  <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5">
                    {s.tipe === 'pilihan_ganda' ? 'Pilihan Ganda' : 'Esai'}
                  </span>
                  <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5">
                    {s.tingkat_kesulitan}
                  </span>
                  {s.sub_cpmk_ref ? (
                    <span className="text-xs bg-blue-100 text-blue-700 rounded-full px-2 py-0.5">
                      {s.sub_cpmk_ref.kode}
                    </span>
                  ) : (
                    <span className="text-xs bg-amber-100 text-amber-700 rounded-full px-2 py-0.5">
                      Belum ditag Sub-CPMK
                    </span>
                  )}
                  {s.sumber === 'ai' && (
                    <span className="text-xs bg-purple-100 text-purple-700 rounded-full px-2 py-0.5">
                      ✨ AI
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-800">{s.pertanyaan}</p>
                {s.tipe === 'pilihan_ganda' && s.opsis && (
                  <ul className="mt-2 space-y-1">
                    {s.opsis.map((o, i) => (
                      <li
                        key={i}
                        className={
                          o.is_benar
                            ? 'text-xs text-green-700 font-medium'
                            : 'text-xs text-slate-500'
                        }
                      >
                        {String.fromCharCode(65 + i)}. {o.konten} {o.is_benar && '✓'}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {canManage && (
                <div className="flex flex-col gap-1 text-right">
                  <button onClick={() => startEdit(s)} className="text-xs text-blue-600 hover:underline">
                    Edit
                  </button>
                  <button onClick={() => onDelete(s.id)} className="text-xs text-red-500 hover:underline">
                    Hapus
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
