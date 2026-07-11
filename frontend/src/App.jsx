import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import TransactionsPage from './pages/TransactionsPage'
import AccountsPage from './pages/AccountsPage'
import BudgetsPage from './pages/BudgetsPage'
import InsightsPage from './pages/InsightsPage'
import NetWorthPage from './pages/NetWorthPage'
import RecurringsPage from './pages/RecurringsPage'
import ProfilePage from './pages/ProfilePage'
import CategoriesPage from './pages/CategoriesPage'
import AiAssistantPage from './pages/AiAssistantPage'
import SavingsGoalsPage from './pages/SavingsGoalsPage'
import BillsPage from './pages/BillsPage'
import PaymentsPage from './pages/PaymentsPage'
import NotificationsPage from './pages/NotificationsPage'
import HealthScorePage from './pages/HealthScorePage'
import InvestmentsPage from './pages/InvestmentsPage'
import ReceiptScannerPage from './pages/ReceiptScannerPage'
import ReportsPage from './pages/ReportsPage'

function PrivateRoute({ children }) {
  const token = useAuthStore(s => s.token)
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<PrivateRoute><AppLayout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"     element={<DashboardPage />} />
          <Route path="transactions"  element={<TransactionsPage />} />
          <Route path="accounts"      element={<AccountsPage />} />
          <Route path="budgets"       element={<BudgetsPage />} />
          <Route path="insights"      element={<InsightsPage />} />
          <Route path="networth"      element={<NetWorthPage />} />
          <Route path="recurrings"    element={<RecurringsPage />} />
          <Route path="categories"    element={<CategoriesPage />} />
          <Route path="goals"         element={<SavingsGoalsPage />} />
          <Route path="bills"         element={<BillsPage />} />
          <Route path="payments"      element={<PaymentsPage />} />
          <Route path="health"        element={<HealthScorePage />} />
          <Route path="ai"            element={<AiAssistantPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile"       element={<ProfilePage />} />
          <Route path="investments"   element={<InvestmentsPage />} />
          <Route path="receipts"      element={<ReceiptScannerPage />} />
          <Route path="reports"       element={<ReportsPage />} />
          {/* Legacy redirect for old what-if and futureself links */}
          <Route path="whatif"        element={<Navigate to="/ai" replace />} />
          <Route path="futureself"    element={<Navigate to="/ai" replace />} />
          <Route path="splits"        element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
