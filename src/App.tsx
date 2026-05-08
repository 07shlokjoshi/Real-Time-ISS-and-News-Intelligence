import { ThemeToggle } from './components/ThemeToggle'
import { ToastProvider } from './components/Toasts'
import { IssSpeedChart } from './features/charts/IssSpeedChart'
import { NewsDistributionChart } from './features/charts/NewsDistributionChart'
import { ChatWidget } from './features/chat/ChatWidget'
import { IssPanel } from './features/iss/IssPanel'
import { NewsPanel } from './features/news/NewsPanel'
import { DashboardProvider } from './state/dashboard'

function App() {
  return (
    <ToastProvider>
      <DashboardProvider>
        <div className="min-h-dvh">
          <header className="sticky top-0 z-50 border-b bg-white/70 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold tracking-widest text-indigo-600 dark:text-indigo-400">
                  MISSION CONTROL DASHBOARD
                </div>
                <div className="truncate text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  Real-Time ISS and News Intelligence
                </div>
              </div>
              <ThemeToggle />
            </div>
          </header>

          <main className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <IssPanel />
            </div>
            <div className="lg:col-span-1">
              <IssSpeedChart />
            </div>

            <div className="lg:col-span-2">
              <NewsPanel />
            </div>
            <div className="lg:col-span-1">
              <NewsDistributionChart />
            </div>
          </main>

          <ChatWidget />
        </div>
      </DashboardProvider>
    </ToastProvider>
  )
}

export default App
