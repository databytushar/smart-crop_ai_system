import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ui/ProtectedRoute'
import { HomePage } from './pages/HomePage'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { CropRecommendationPage } from './pages/CropRecommendationPage'
import { DiseaseDetectionPage } from './pages/DiseaseDetectionPage'
import { SoilAnalysisPage } from './pages/SoilAnalysisPage'
import { WeatherPage } from './pages/WeatherPage'
import { FertilizerPage } from './pages/FertilizerPage'
import { CropInfoPage } from './pages/CropInfoPage'
import { HistoryPage } from './pages/HistoryPage'
import { AboutPage } from './pages/AboutPage'
import { ContactPage } from './pages/ContactPage'

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<AuthPage initialMode="login" />} />
      <Route path="/register" element={<AuthPage initialMode="register" />} />
      <Route path="/auth" element={<AuthPage initialMode="login" />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />

      {/* Publicly explorable AI & reference tools (save to history when signed in) */}
      <Route path="/crop-recommendation" element={<CropRecommendationPage />} />
      <Route path="/disease-detection" element={<DiseaseDetectionPage />} />
      <Route path="/soil-analysis" element={<SoilAnalysisPage />} />
      <Route path="/weather" element={<WeatherPage />} />
      <Route path="/fertilizer" element={<FertilizerPage />} />
      <Route path="/crops" element={<CropInfoPage />} />

      {/* Protected user workspace */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}
