import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute, { PublicOnly, Spinner } from './routes/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import ErrorBoundary from './components/ui/ErrorBoundary'

const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const Home = lazy(() => import('./pages/dashboard/Home'))
const PersonalPage = lazy(() => import('./pages/personal/PersonalPage'))
const KitabPage = lazy(() => import('./pages/kitab/KitabPage'))
const KitabLedgerPage = lazy(() => import('./pages/kitab/KitabLedgerPage'))
const GroupsPage = lazy(() => import('./pages/groups/GroupsPage'))
const GroupDetailPage = lazy(() => import('./pages/groups/GroupDetailPage'))
const JoinPage = lazy(() => import('./pages/groups/JoinPage'))
const ReportsPage = lazy(() => import('./pages/reports/ReportsPage'))
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage'))
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'))

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
        <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Home />} />
          <Route path="personal" element={<PersonalPage />} />
          <Route path="kitab" element={<KitabPage />} />
          <Route path="kitab/:id" element={<KitabLedgerPage />} />
          <Route path="groups" element={<GroupsPage />} />
          <Route path="groups/:gid" element={<GroupDetailPage />} />
          <Route path="join/:code" element={<JoinPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
