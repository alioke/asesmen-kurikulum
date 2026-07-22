import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import LoginPage from '@/pages/auth/LoginPage'
import CasCallbackPage from '@/pages/auth/CasCallbackPage'
import DashboardPage from '@/pages/DashboardPage'
import BankSoalPage from '@/pages/BankSoalPage'
import SoalListPage from '@/pages/SoalListPage'
import PaketSoalPage from '@/pages/PaketSoalPage'
import PaketSoalDetailPage from '@/pages/PaketSoalDetailPage'
import SesiUjianPage from '@/pages/SesiUjianPage'
import SesiUjianDetailPage from '@/pages/SesiUjianDetailPage'
import KelolaPenggunaPage from '@/pages/admin/KelolaPenggunaPage'
import JoinUjianPage from '@/pages/mahasiswa/JoinUjianPage'
import UjianTakingPage from '@/pages/mahasiswa/UjianTakingPage'
import HasilUjianPage from '@/pages/mahasiswa/HasilUjianPage'
import AppLayout from '@/components/layout/AppLayout'

function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      {children}
    </div>
  )
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const isAdmin = useAuthStore((s) => s.isAdmin)
  if (!isAdmin()) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <AuthLayout>
              <LoginPage />
            </AuthLayout>
          }
        />
        <Route
          path="/auth/cas-callback"
          element={
            <AuthLayout>
              <CasCallbackPage />
            </AuthLayout>
          }
        />

        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/bank-soal" element={<BankSoalPage />} />
          <Route path="/bank-soal/:id" element={<SoalListPage />} />
          <Route path="/paket-soal" element={<PaketSoalPage />} />
          <Route path="/paket-soal/:id" element={<PaketSoalDetailPage />} />
          <Route path="/sesi-ujian" element={<SesiUjianPage />} />
          <Route path="/sesi-ujian/:id" element={<SesiUjianDetailPage />} />
          <Route
            path="/admin/users"
            element={
              <RequireAdmin>
                <KelolaPenggunaPage />
              </RequireAdmin>
            }
          />

          <Route path="/ujian" element={<JoinUjianPage />} />
          <Route path="/ujian/kerjakan/:id" element={<UjianTakingPage />} />
          <Route path="/ujian/hasil/:id" element={<HasilUjianPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
