import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/assign', label: '배정', icon: '📋' },
  { to: '/drivers', label: '기사', icon: '🚚' },
  { to: '/worksites', label: '사업장', icon: '🏢' },
  { to: '/backup', label: '백업', icon: '💾' },
]

export default function App() {
  return (
    <div className="flex flex-col h-full">
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>
      <nav
        className="fixed bottom-0 left-0 right-0 grid grid-cols-4 bg-slate-800 border-t border-slate-700"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-2 text-xs ${
                isActive ? 'text-sky-400' : 'text-slate-400'
              }`
            }
          >
            <span className="text-2xl leading-none">{t.icon}</span>
            <span className="mt-0.5">{t.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
