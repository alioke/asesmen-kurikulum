import { useEffect, useState } from 'react'
import api from '@/api/axios'
import type { JurusanRef, ProdiRef, RoleName, User } from '@/types'

const ROLE_OPTIONS: { value: RoleName; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'dosen', label: 'Dosen' },
  { value: 'kaprodi', label: 'Kaprodi' },
  { value: 'kepala_jurusan', label: 'Kepala Jurusan' },
  { value: 'mahasiswa', label: 'Mahasiswa' },
]

interface RowEdit {
  role: RoleName
  prodiRefId: string
  jurusanRefId: string
}

export default function KelolaPenggunaPage() {
  const [users, setUsers] = useState<User[]>([])
  const [prodis, setProdis] = useState<ProdiRef[]>([])
  const [jurusans, setJurusans] = useState<JurusanRef[]>([])
  const [loading, setLoading] = useState(true)
  const [edits, setEdits] = useState<Record<number, RowEdit>>({})
  const [savingId, setSavingId] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    Promise.all([api.get('/admin/users'), api.get('/referensi/prodi'), api.get('/referensi/jurusan')])
      .then(([usersRes, prodiRes, jurusanRes]) => {
        setUsers(usersRes.data)
        setProdis(prodiRes.data)
        setJurusans(jurusanRes.data)
        const initialEdits: Record<number, RowEdit> = {}
        for (const u of usersRes.data as User[]) {
          initialEdits[u.id] = {
            role: u.roles[0]?.name ?? 'dosen',
            prodiRefId: u.prodi_ref_id ? String(u.prodi_ref_id) : '',
            jurusanRefId: u.jurusan_ref_id ? String(u.jurusan_ref_id) : '',
          }
        }
        setEdits(initialEdits)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const setEdit = (userId: number, patch: Partial<RowEdit>) => {
    setEdits((prev) => ({ ...prev, [userId]: { ...prev[userId], ...patch } }))
  }

  const save = async (userId: number) => {
    const edit = edits[userId]
    setSavingId(userId)
    setMessage(null)
    try {
      await api.put(`/admin/users/${userId}`, {
        role: edit.role,
        prodi_ref_id: edit.role === 'kaprodi' ? Number(edit.prodiRefId) || null : null,
        jurusan_ref_id: edit.role === 'kepala_jurusan' ? Number(edit.jurusanRefId) || null : null,
      })
      setMessage('Perubahan disimpan.')
      load()
    } catch (err: unknown) {
      setMessage(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal menyimpan perubahan'
      )
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="w-full max-w-5xl">
      <h1 className="text-xl font-bold text-slate-800 mb-1">Kelola Pengguna</h1>
      <p className="text-sm text-slate-500 mb-6">
        Naikkan role akun dosen/kaprodi/kepala jurusan. Akun dibuat otomatis saat pertama kali
        login SSO PENS dengan role dasar "dosen".
      </p>

      {message && (
        <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-lg px-4 py-2.5 mb-6">
          {message}
        </p>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Nama</th>
              <th className="px-4 py-2.5 font-medium">Email / NIP / NRP</th>
              <th className="px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5 font-medium">Lingkup</th>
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
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Belum ada pengguna.
                </td>
              </tr>
            )}
            {users.map((u) => {
              const edit = edits[u.id]
              if (!edit) return null
              return (
                <tr key={u.id} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-2.5 text-slate-800 font-medium">{u.name}</td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {u.email}
                    {u.nip && <div className="text-xs">NIP: {u.nip}</div>}
                    {u.nrp && <div className="text-xs">NRP: {u.nrp}</div>}
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={edit.role}
                      onChange={(e) => setEdit(u.id, { role: e.target.value as RoleName })}
                      className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    {edit.role === 'kaprodi' && (
                      <select
                        value={edit.prodiRefId}
                        onChange={(e) => setEdit(u.id, { prodiRefId: e.target.value })}
                        className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                      >
                        <option value="">Pilih prodi...</option>
                        {prodis.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nama}
                          </option>
                        ))}
                      </select>
                    )}
                    {edit.role === 'kepala_jurusan' && (
                      <select
                        value={edit.jurusanRefId}
                        onChange={(e) => setEdit(u.id, { jurusanRefId: e.target.value })}
                        className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm"
                      >
                        <option value="">Pilih jurusan...</option>
                        {jurusans.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.nama}
                          </option>
                        ))}
                      </select>
                    )}
                    {edit.role !== 'kaprodi' && edit.role !== 'kepala_jurusan' && (
                      <span className="text-slate-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => save(u.id)}
                      disabled={savingId === u.id}
                      className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
                    >
                      {savingId === u.id ? 'Menyimpan...' : 'Simpan'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
