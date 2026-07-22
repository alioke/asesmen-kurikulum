import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '@/api/axios'
import type { HasilUjian } from '@/types'

export default function HasilUjianPage() {
  const { id } = useParams<{ id: string }>()
  const [hasil, setHasil] = useState<HasilUjian | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(`/ujian/percobaan/${id}/hasil`)
      .then((res) => setHasil(res.data))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <p className="text-sm text-slate-400">Memuat hasil...</p>
  if (!hasil) return <p className="text-sm text-red-500">Hasil tidak ditemukan.</p>

  const subCpmkEntries = Object.entries(hasil.skor_per_sub_cpmk ?? {})

  return (
    <div className="w-full max-w-3xl">
      <Link to="/ujian" className="text-sm text-blue-600 hover:underline">
        &larr; Kembali ke Ujian
      </Link>
      <h1 className="text-xl font-bold text-slate-800 mt-2">{hasil.judul_sesi}</h1>
      <p className="text-sm text-slate-500 mb-6">{hasil.mata_kuliah}</p>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6 text-center">
        <p className="text-sm text-slate-500 mb-1">Skor Total</p>
        <p className="text-5xl font-bold text-blue-600">{hasil.total_skor ?? '-'}</p>
      </div>

      {subCpmkEntries.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <p className="text-sm font-semibold text-slate-700 mb-4">Capaian per Sub-CPMK</p>
          <div className="space-y-3">
            {subCpmkEntries.map(([kodeSubCpmk, skor]) => (
              <div key={kodeSubCpmk}>
                <div className="flex justify-between text-xs text-slate-600 mb-1">
                  <span>{kodeSubCpmk}</span>
                  <span className="font-semibold">{skor}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min(100, skor)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm font-semibold text-slate-700 mb-3">Review Jawaban</p>
      <div className="space-y-3">
        {hasil.review.map((r, idx) => (
          <div key={r.soal_id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-400">#{idx + 1}</span>
              <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5">
                {r.tipe === 'pilihan_ganda' ? 'Pilihan Ganda' : 'Esai'}
              </span>
              {r.sub_cpmk && (
                <span className="text-xs bg-blue-100 text-blue-700 rounded-full px-2 py-0.5">{r.sub_cpmk}</span>
              )}
              <span className="text-xs font-semibold text-slate-700 ml-auto">Skor: {r.skor ?? '-'}</span>
            </div>
            <p className="text-sm text-slate-800 mb-3">{r.pertanyaan}</p>

            {r.tipe === 'pilihan_ganda' ? (
              <ul className="space-y-1 mb-3">
                {r.opsi.map((o) => {
                  const dipilih = r.jawaban?.opsi_id === o.id
                  return (
                    <li
                      key={o.id}
                      className={`text-xs px-2 py-1 rounded ${
                        o.is_benar
                          ? 'bg-green-50 text-green-700 font-medium'
                          : dipilih
                            ? 'bg-red-50 text-red-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {o.label}. {o.konten}
                      {o.is_benar && ' ✓ (jawaban benar)'}
                      {dipilih && !o.is_benar && ' ✗ (jawaban Anda)'}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mb-3 bg-slate-50 rounded-lg p-3 text-xs text-slate-600 whitespace-pre-wrap">
                {r.jawaban?.teks || <span className="italic text-slate-400">Tidak dijawab.</span>}
              </div>
            )}

            {r.ai_feedback && (
              <p className="text-xs text-purple-700 bg-purple-50 rounded-lg px-3 py-2 mb-2">
                <span className="font-semibold">✨ Feedback AI:</span> {r.ai_feedback}
              </p>
            )}
            {r.pembahasan && (
              <p className="text-xs text-slate-500">
                <span className="font-semibold">Pembahasan:</span> {r.pembahasan}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
