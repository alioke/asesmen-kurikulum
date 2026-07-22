import { useEffect, useState } from 'react'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'
import type { MataKuliahRef, ProdiRef } from '@/types'

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  dosen: 'Dosen',
  kaprodi: 'Kaprodi',
  kepala_jurusan: 'Kepala Jurusan',
  mahasiswa: 'Mahasiswa',
}

export default function DashboardPage() {
  const { user, isAdmin, canViewBankSoal } = useAuthStore()
  const [mataKuliahs, setMataKuliahs] = useState<MataKuliahRef[]>([])
  const [prodis, setProdis] = useState<ProdiRef[]>([])
  const [kurikulumList, setKurikulumList] = useState<string[]>([])
  const [bankSoalCount, setBankSoalCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const [filterProdi, setFilterProdi] = useState('')
  const [filterKurikulum, setFilterKurikulum] = useState('')

  const loadFilterOptions = () => {
    api.get('/referensi/prodi').then((res) => setProdis(res.data))
    if (canViewBankSoal()) {
      api.get('/bank-soal').then((res) => setBankSoalCount(res.data.length))
    }
  }

  const loadMataKuliah = () => {
    setLoading(true)
    api
      .get('/referensi/mata-kuliah', {
        params: {
          prodi_ref_id: filterProdi || undefined,
          kurikulum: filterKurikulum || undefined,
        },
      })
      .then((res) => setMataKuliahs(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadFilterOptions()
  }, [])

  // Daftar kurikulum cascading terhadap prodi terpilih — kalau prodi berubah,
  // saring ulang opsi kurikulum & buang filter kurikulum lama kalau sudah tak relevan.
  useEffect(() => {
    api
      .get('/referensi/kurikulum-list', { params: { prodi_ref_id: filterProdi || undefined } })
      .then((res) => {
        setKurikulumList(res.data)
        if (filterKurikulum && !res.data.includes(filterKurikulum)) {
          setFilterKurikulum('')
        }
      })
  }, [filterProdi])

  useEffect(() => {
    loadMataKuliah()
  }, [filterProdi, filterKurikulum])

  const handleSync = async () => {
    setSyncing(true)
    setMessage(null)
    try {
      const res = await api.post('/admin/sync-rps')
      setMessage(res.data.message)
      loadMataKuliah()
      loadFilterOptions()
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Sinkronisasi gagal'
      setMessage(msg)
    } finally {
      setSyncing(false)
    }
  }

  const totalSubCpmk = mataKuliahs.reduce((sum, mk) => sum + mk.sub_cpmks_count, 0)
  const roleLabels = user?.roles.map((r) => ROLE_LABEL[r.name] ?? r.name).join(', ')

  const statCards = [
    { label: 'Mata Kuliah tersinkron', value: mataKuliahs.length },
    { label: 'Sub-CPMK tersinkron', value: totalSubCpmk },
    ...(canViewBankSoal()
      ? [{ label: 'Bank Soal terlihat', value: bankSoalCount ?? '—' }]
      : []),
  ]

  return (
    <div className="w-full max-w-6xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-sm text-slate-500">
            Masuk sebagai {user?.name} ({roleLabels})
          </p>
        </div>
        {isAdmin() && (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {syncing ? 'Menyinkronkan...' : 'Sinkronkan dari RPS'}
          </button>
        )}
      </div>

      {message && (
        <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-lg px-4 py-2.5 mb-6">
          {message}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
            <p className="text-sm text-slate-500 mb-1">{card.label}</p>
            <p className="text-2xl font-bold text-slate-800">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <select
          value={filterProdi}
          onChange={(e) => setFilterProdi(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Prodi</option>
          {prodis.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
        <select
          value={filterKurikulum}
          onChange={(e) => setFilterKurikulum(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Semua Kurikulum</option>
          {kurikulumList.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        {(filterKurikulum || filterProdi) && (
          <button
            onClick={() => {
              setFilterKurikulum('')
              setFilterProdi('')
            }}
            className="text-xs text-slate-500 hover:underline"
          >
            Reset filter
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Kode</th>
              <th className="px-4 py-2.5 font-medium">Mata Kuliah</th>
              <th className="px-4 py-2.5 font-medium">Prodi</th>
              <th className="px-4 py-2.5 font-medium">Semester</th>
              <th className="px-4 py-2.5 font-medium text-right">Sub-CPMK</th>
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
            {!loading && mataKuliahs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Belum ada data untuk filter ini.
                </td>
              </tr>
            )}
            {mataKuliahs.map((mk) => (
              <tr key={mk.id} className="border-t border-slate-100">
                <td className="px-4 py-2.5 text-slate-600">{mk.kode}</td>
                <td className="px-4 py-2.5 text-slate-800 font-medium">{mk.nama}</td>
                <td className="px-4 py-2.5 text-slate-600">{mk.prodi_nama ?? '-'}</td>
                <td className="px-4 py-2.5 text-slate-600">{mk.semester ?? '-'}</td>
                <td className="px-4 py-2.5 text-right">
                  <span
                    className={
                      mk.sub_cpmks_count > 0
                        ? 'inline-block bg-green-100 text-green-700 rounded-full px-2 py-0.5 text-xs font-semibold'
                        : 'inline-block bg-slate-100 text-slate-400 rounded-full px-2 py-0.5 text-xs font-semibold'
                    }
                  >
                    {mk.sub_cpmks_count}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
