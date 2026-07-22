import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'

interface AuthState {
  user: User | null
  token: string | null
  setAuth: (user: User, token: string) => void
  logout: () => void
  isAdmin: () => boolean
  isDosen: () => boolean
  isKaprodi: () => boolean
  isKepalaJurusan: () => boolean
  isMahasiswa: () => boolean
  /** Bisa mengelola bank soal (admin & dosen) — kaprodi/kepala_jurusan read-only. */
  canManageBankSoal: () => boolean
  /** Punya akses lihat Bank Soal sama sekali (semua kecuali mahasiswa). */
  canViewBankSoal: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
      isAdmin: () => get().user?.roles.some((r) => r.name === 'admin') ?? false,
      isDosen: () => get().user?.roles.some((r) => r.name === 'dosen') ?? false,
      isKaprodi: () => get().user?.roles.some((r) => r.name === 'kaprodi') ?? false,
      isKepalaJurusan: () => get().user?.roles.some((r) => r.name === 'kepala_jurusan') ?? false,
      isMahasiswa: () => get().user?.roles.some((r) => r.name === 'mahasiswa') ?? false,
      canManageBankSoal: () => get().isAdmin() || get().isDosen(),
      canViewBankSoal: () => !get().isMahasiswa(),
    }),
    { name: 'asesmen-auth' }
  )
)
