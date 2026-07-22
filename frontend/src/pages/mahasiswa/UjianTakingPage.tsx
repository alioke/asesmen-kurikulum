import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '@/api/axios'
import type { PercobaanDetail } from '@/types'

function formatWaktu(detik: number): string {
  const m = Math.floor(detik / 60)
  const s = detik % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function UjianTakingPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [percobaan, setPercobaan] = useState<PercobaanDetail | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [sisaDetik, setSisaDetik] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Record<number, { opsi_id?: number; teks?: string }>>({})
  const [savedSoalIds, setSavedSoalIds] = useState<Set<number>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const submittedRef = useRef(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    api
      .get(`/ujian/percobaan/${id}`)
      .then((res) => {
        const data: PercobaanDetail = res.data
        setPercobaan(data)
        setSisaDetik(data.sisa_detik)
        const initial: Record<number, { opsi_id?: number; teks?: string }> = {}
        const saved = new Set<number>()
        data.soal.forEach((s) => {
          if (s.jawaban) {
            initial[s.id] = s.jawaban
            saved.add(s.id)
          }
        })
        setAnswers(initial)
        setSavedSoalIds(saved)
      })
      .finally(() => setLoading(false))
  }, [id])

  const doSubmit = useCallback(async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    try {
      await api.post(`/ujian/percobaan/${id}/submit`)
      navigate(`/ujian/hasil/${id}`, { replace: true })
    } catch {
      submittedRef.current = false
      setSubmitting(false)
    }
  }, [id, navigate])

  // Countdown timer
  useEffect(() => {
    if (sisaDetik === null) return
    if (sisaDetik <= 0) {
      doSubmit()
      return
    }
    const t = setTimeout(() => setSisaDetik((v) => (v !== null ? v - 1 : v)), 1000)
    return () => clearTimeout(t)
  }, [sisaDetik, doSubmit])

  const saveJawaban = (soalId: number, value: { opsi_id?: number; teks?: string }) => {
    const soal = percobaan?.soal.find((s) => s.id === soalId)
    const payload = soal?.tipe === 'pilihan_ganda' ? { opsi_id: value.opsi_id } : { teks: value.teks }
    api
      .put(`/ujian/percobaan/${id}/jawab/${soalId}`, payload)
      .then(() => setSavedSoalIds((prev) => new Set(prev).add(soalId)))
      .catch(() => {})
  }

  const onAnswerPg = (soalId: number, opsiId: number) => {
    setAnswers((prev) => ({ ...prev, [soalId]: { opsi_id: opsiId } }))
    saveJawaban(soalId, { opsi_id: opsiId })
  }

  const onAnswerEsai = (soalId: number, teks: string) => {
    setAnswers((prev) => ({ ...prev, [soalId]: { teks } }))
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => saveJawaban(soalId, { teks }), 800)
  }

  const onSelesai = () => {
    if (!confirm('Yakin sudah selesai? Jawaban tidak bisa diubah lagi setelah disubmit.')) return
    doSubmit()
  }

  if (loading) return <p className="text-sm text-slate-400">Memuat ujian...</p>
  if (!percobaan) return <p className="text-sm text-red-500">Ujian tidak ditemukan.</p>

  const soal = percobaan.soal[currentIdx]
  const jawaban = answers[soal.id] ?? {}
  const terjawabCount = percobaan.soal.filter((s) => savedSoalIds.has(s.id)).length

  return (
    <div className="w-full max-w-3xl">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-800">{percobaan.judul_sesi}</h1>
          <p className="text-sm text-slate-500">{percobaan.mata_kuliah}</p>
        </div>
        {sisaDetik !== null && (
          <div
            className={`font-mono text-lg font-bold px-4 py-1.5 rounded-lg ${
              sisaDetik < 60 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-800'
            }`}
          >
            {formatWaktu(sisaDetik)}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 mb-4 flex-wrap">
        {percobaan.soal.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => setCurrentIdx(idx)}
            className={`w-8 h-8 rounded-lg text-xs font-semibold flex-shrink-0 ${
              idx === currentIdx
                ? 'bg-blue-600 text-white'
                : savedSoalIds.has(s.id)
                  ? 'bg-green-100 text-green-700'
                  : 'bg-slate-100 text-slate-500'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-400 mb-4">
        {terjawabCount} / {percobaan.soal.length} soal terjawab
      </p>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
        <p className="text-xs text-slate-400 mb-2">
          Soal {currentIdx + 1} — {soal.tipe === 'pilihan_ganda' ? 'Pilihan Ganda' : 'Esai'}
        </p>
        <p className="text-sm text-slate-800 mb-5 whitespace-pre-wrap">{soal.pertanyaan}</p>

        {soal.tipe === 'pilihan_ganda' ? (
          <div className="space-y-2">
            {soal.opsi.map((o) => (
              <label
                key={o.id}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer text-sm ${
                  jawaban.opsi_id === o.id ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name={`soal-${soal.id}`}
                  checked={jawaban.opsi_id === o.id}
                  onChange={() => onAnswerPg(soal.id, o.id)}
                />
                <span className="font-semibold text-slate-500">{o.label}.</span>
                {o.konten}
              </label>
            ))}
          </div>
        ) : (
          <textarea
            value={jawaban.teks ?? ''}
            onChange={(e) => onAnswerEsai(soal.id, e.target.value)}
            rows={8}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            placeholder="Tulis jawaban Anda di sini..."
          />
        )}
      </div>

      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          disabled={currentIdx === 0}
          className="text-sm text-slate-600 border border-slate-200 rounded-lg px-4 py-2 disabled:opacity-40"
        >
          &larr; Sebelumnya
        </button>
        {currentIdx < percobaan.soal.length - 1 ? (
          <button
            onClick={() => setCurrentIdx((i) => Math.min(percobaan.soal.length - 1, i + 1))}
            className="text-sm text-white bg-slate-800 hover:bg-slate-900 rounded-lg px-4 py-2"
          >
            Selanjutnya &rarr;
          </button>
        ) : (
          <button
            onClick={onSelesai}
            disabled={submitting}
            className="text-sm text-white bg-green-600 hover:bg-green-700 rounded-lg px-5 py-2 font-semibold disabled:opacity-60"
          >
            {submitting ? 'Mengirim...' : 'Selesai Ujian'}
          </button>
        )}
      </div>
    </div>
  )
}
