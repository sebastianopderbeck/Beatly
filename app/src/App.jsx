import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout/index.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import BeatDetailPage from './pages/BeatDetailPage.jsx'
import StorePage from './pages/StorePage.jsx'
import UploadBeatPage from './pages/UploadBeatPage.jsx'

const App = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/dashboard/upload" element={<UploadBeatPage />} />
        <Route path="/store/:slug" element={<StorePage />} />
        <Route path="/beats/:beatmakerSlug/:beatSlug" element={<BeatDetailPage />} />
      </Route>
    </Routes>
  )
}

export default App
