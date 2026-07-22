import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/api/axios'
import { useAuthStore } from '@/store/authStore'

const CAS_URL = import.meta.env.VITE_CAS_URL ?? 'https://login.pens.ac.id/cas'
const CAS_SERVICE = `${window.location.origin}/auth/cas-callback`
const CAS_LOGIN_URL = `${CAS_URL}/login?service=${encodeURIComponent(CAS_SERVICE)}`

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await api.post('/auth/login', { email, password })
      setAuth(res.data.user, res.data.access_token)
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Login gagal'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-8 pt-8 pb-6">
          <h1 className="text-xl font-bold text-white leading-tight">Asesmen Kurikulum</h1>
          <p className="text-blue-100 text-sm mt-2">Masuk untuk mengelola bank soal &amp; ujian</p>
        </div>

        <div className="px-8 py-7">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="dosen@pens.ac.id"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="••••••••"
              />
            </div>

            {error && <p className="text-xs text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60 transition-all shadow-sm mt-2"
            >
              {submitting ? 'Masuk...' : 'Masuk'}
            </button>

            <div className="relative flex items-center gap-3 py-1">
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-xs text-slate-400">atau, untuk mahasiswa</span>
              <div className="flex-1 h-px bg-slate-200" />
            </div>

            <a
              href={CAS_LOGIN_URL}
              className="flex items-center justify-center gap-2 w-full border-2 border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg py-2.5 text-sm font-semibold transition-all"
            >
              Masuk dengan SSO PENS
            </a>
          </form>
        </div>
      </div>
    </div>
  )
}
