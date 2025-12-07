import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import PlayerDetail from './pages/PlayerDetail';
import QuestPage from './pages/QuestPage';
import GearPage from './pages/GearPage';
import TeamsPage from './pages/TeamsPage';
import MatchesPage from './pages/MatchesPage';
import TrainingPage from './pages/TrainingPage';
import AuthCallback from './pages/AuthCallback';
import GameTest from './pages/GameTest';
import Layout from './components/Layout';

function App() {
  const { isAuthenticated } = useAuthStore();

  return (
    <Router>
      <Routes>
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
        <Route path="/game/test" element={<GameTest />} />
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <Layout>
                <Dashboard />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/player/:playerId"
          element={
            isAuthenticated ? (
              <Layout>
                <PlayerDetail />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/player/:playerId/quests"
          element={
            isAuthenticated ? (
              <Layout>
                <QuestPage />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/player/:playerId/gear"
          element={
            isAuthenticated ? (
              <Layout>
                <GearPage />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/player/:playerId/training"
          element={
            isAuthenticated ? (
              <Layout>
                <TrainingPage />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/teams"
          element={
            isAuthenticated ? (
              <Layout>
                <TeamsPage />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/matches"
          element={
            isAuthenticated ? (
              <Layout>
                <MatchesPage />
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        {/* Catch-all route for unmatched paths */}
        <Route
          path="*"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Router>
  );
}

export default App;

