import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './styles/brand.css'
import { BrowserRouter } from 'react-router-dom'
import { LanguageProvider } from './context/LanguageContext'
import { PersistenceNotice } from './components/PersistenceNotice'

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <BrowserRouter>
            <LanguageProvider>
                <div className="reader-theme persistence-app">
                    <PersistenceNotice />
                    <App />
                </div>
            </LanguageProvider>
        </BrowserRouter>
    </React.StrictMode>,
)
