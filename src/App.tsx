import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LiveQaProvider } from './context/LiveQaContext';
import { ThemeProvider } from './context/ThemeContext';
import { BenchmarksSqlPage } from './pages/BenchmarksSqlPage';
import { EntitiesPage } from './pages/EntitiesPage';
import { GovernancePitchPage } from './pages/GovernancePitchPage';
import { OverviewPage } from './pages/OverviewPage';
import { RelationsPage } from './pages/RelationsPage';
import { ScaleFunnelPage } from './pages/ScaleFunnelPage';
import { ScorecardPage } from './pages/ScorecardPage';
import { VerificationPage } from './pages/VerificationPage';

export function App() {
  return (
    <ThemeProvider>
      <LiveQaProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Navigate to="/overview" replace />} />
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/entities" element={<EntitiesPage />} />
              <Route path="/relations" element={<RelationsPage />} />
              <Route path="/scorecard" element={<ScorecardPage />} />
              <Route path="/scale" element={<ScaleFunnelPage />} />
              <Route path="/scale-funnel" element={<Navigate to="/scale" replace />} />
              <Route path="/verification" element={<VerificationPage />} />
              <Route path="/benchmarks" element={<BenchmarksSqlPage />} />
              <Route path="/benchmarks-sql" element={<Navigate to="/benchmarks" replace />} />
              <Route path="/governance" element={<GovernancePitchPage />} />
              <Route path="/governance-pitch" element={<Navigate to="/governance" replace />} />
              <Route path="*" element={<Navigate to="/overview" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </LiveQaProvider>
    </ThemeProvider>
  );
}

export default App;
