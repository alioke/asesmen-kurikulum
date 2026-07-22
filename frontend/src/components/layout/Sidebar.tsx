import { NavLink } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { LayoutDashboard, BookOpen, ClipboardList, CalendarCheck, Users, GraduationCap, LogOut, X } from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: React.ElementType
  hideMahasiswa?: boolean
  mahasiswaOnly?: boolean
  adminOnly?: boolean
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/bank-soal', label: 'Bank Soal', icon: BookOpen, hideMahasiswa: true },
  { to: '/paket-soal', label: 'Paket Soal', icon: ClipboardList, hideMahasiswa: true },
  { to: '/sesi-ujian', label: 'Sesi Ujian', icon: CalendarCheck, hideMahasiswa: true },
  { to: '/ujian', label: 'Ujian', icon: CalendarCheck, mahasiswaOnly: true },
  { to: '/admin/users', label: 'Kelola Pengguna', icon: Users, adminOnly: true },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  dosen: 'Dosen',
  kaprodi: 'Kaprodi',
  kepala_jurusan: 'Kepala Jurusan',
  mahasiswa: 'Mahasiswa',
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, logout, isAdmin, isMahasiswa } = useAuthStore()

  const isVisible = (item: NavItem) => {
    if (item.adminOnly && !isAdmin()) return false
    if (item.hideMahasiswa && isMahasiswa()) return false
    if (item.mahasiswaOnly && !isMahasiswa()) return false
    return true
  }

  const roleLabels = user?.roles.map((r) => ROLE_LABEL[r.name] ?? r.name).join(', ')

  return (
    <aside
      className={`
      w-64 flex-shrink-0 bg-slate-900 text-white flex flex-col h-screen
      fixed lg:sticky top-0 z-40 lg:z-auto
      transition-transform duration-300 ease-in-out
      ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
    `}
    >
      <div className="px-5 py-5 border-b border-slate-700/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <GraduationCap size={18} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-sm text-white leading-tight">Asesmen Kurikulum</p>
            <p className="text-xs text-slate-400 leading-tight">PENS</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          aria-label="Tutup menu"
        >
          <X size={16} />
        </button>
      </div>

      <nav className="flex-1 py-3 px-3 overflow-y-auto space-y-0.5">
        {navItems.filter(isVisible).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`
            }
          >
            <Icon size={16} className="flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-slate-700/60">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">{user?.name?.charAt(0)?.toUpperCase() ?? 'U'}</span>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-200 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{roleLabels}</p>
          </div>
        </div>
        <button
          onClick={() => logout()}
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-red-400 transition-colors w-full"
        >
          <LogOut size={13} />
          Keluar
        </button>
      </div>
    </aside>
  )
}
