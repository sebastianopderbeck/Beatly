import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ColorModeProvider } from './contexts/ColorModeContext.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import { PreviewPlayerProvider } from './contexts/PreviewPlayerContext.jsx'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ColorModeProvider>
        <AuthProvider>
          <PreviewPlayerProvider>
            <App />
          </PreviewPlayerProvider>
        </AuthProvider>
      </ColorModeProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
