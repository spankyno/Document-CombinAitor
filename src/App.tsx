import { useEffect } from 'react'
import { useAppStore } from './stores/appStore'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { Toast } from './components/Toast'
import { ProjectsView } from './components/ProjectsView'
import { WizardView } from './components/WizardView'
import { DataView } from './components/DataView'
import { TemplateView } from './components/TemplateView'
import { PreviewView } from './components/PreviewView'
import { ValidateView } from './components/ValidateView'
import { GenerateView } from './components/GenerateView'
import { ResultsView } from './components/ResultsView'
import { AboutView } from './components/AboutView'
import { PrivacyView } from './components/PrivacyView'
import { Footer } from './components/Footer'

function App() {
  const { currentView, darkMode } = useAppStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  const renderView = () => {
    switch (currentView) {
      case 'projects': return <ProjectsView />
      case 'wizard': return <WizardView />
      case 'data': return <DataView />
      case 'template': return <TemplateView />
      case 'preview': return <PreviewView />
      case 'validate': return <ValidateView />
      case 'generate': return <GenerateView />
      case 'results': return <ResultsView />
      case 'about': return <AboutView />
      case 'privacy': return <PrivacyView />
      default: return <ProjectsView />
    }
  }

  return (
    <div className="flex h-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <TopBar />
        <main className="flex-1 overflow-auto">{renderView()}</main>
        <Footer />
      </div>
      <Toast />
    </div>
  )
}

export default App
