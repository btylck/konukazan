import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './styles/readability.css'
import './styles/iconMotion.css'
import './styles/topHeader.css'
import './styles/publicEntry.css'
import './styles/publicJournal.css'
import './styles/verticalLanding.css'
import './styles/blogArticle.css'
import App from './App.jsx'
import { ScrollToTop } from './components/layout/ScrollToTop.jsx'
import { AuthProvider } from './integrations/AuthProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
