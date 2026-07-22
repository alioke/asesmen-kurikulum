import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import api from '@/api/axios'

const SERVICE_URL = `${window.location.origin}/auth/cas-callback`

export default function CasCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [error, setError] = useState<string | null>(null)
  const called = useRef(false)

  useEffect(() => {
    const ticket = searchParams.get('ticket')
    if (!ticket) {
      setError('Tidak ada tiket CAS. Silakan coba login kembali.')
      return
    }
    if (called.current) return
    called.current = true

    api
      .post('/auth/cas', { ticket, service: SERVICE_URL })
      .then((res) => {
        setAuth(res.data.user, res.data.access_token)
        navigate('/dashboard', { replace: true })
      })
      .catch((err) => {
        const msg = err?.response?.data?.message ?? 'Login SSO gagal. Silakan coba lagi.'
        setError(msg)
      })
  }, [])

  if (error) {
    return (
      <div className="w-full max-w-md">
        <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-red-600 to-red-500 px-8 py-6">
            <h1 className="text-lg font-bold text-white">Login SSO Gagal</h1>
          </div>
          <div className="px-8 py-7">
            <p className="text-sm text-slate-600 mb-5">{error}</p>
            <button
              onClick={() => navigate('/login', { replace: true })}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-sm font-semibold transition-all"
            >
              Kembali ke Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white/95 backdrop-blur rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-8 py-6">
          <h1 className="text-lg font-bold text-white">Memverifikasi SSO…</h1>
        </div>
        <div className="px-8 py-7">
          <p className="text-sm text-slate-600">Sedang memvalidasi tiket dengan server SSO PENS…</p>
        </div>
      </div>
    </div>
  )
}
