import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import PrivateRoute from './components/PrivateRoute';
import ToastContainer from './components/Toast';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import MissingOrderCosts from './pages/MissingOrderCosts';
import Products from './pages/Products';
import Integrations from './pages/Integrations';
import Settings from './pages/Settings';
import MonthlyPnl from './pages/MonthlyPnl';
import Expenses from './pages/Expenses';
import SubscriptionSuccess from './pages/SubscriptionSuccess';
import SubscriptionCancel from './pages/SubscriptionCancel';
import SubscriptionRequired from './components/SubscriptionRequired';
import { DashboardLayout } from './components/DashboardLayout';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import Merchants from './pages/admin/Merchants';
import MerchantDetail from './pages/admin/MerchantDetail';
import SystemLogs from './pages/admin/SystemLogs';
import NotFound from './pages/NotFound';

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/subscription/success" element={<SubscriptionSuccess />} />
              <Route path="/subscription/cancel" element={<SubscriptionCancel />} />
              <Route path="/subscription/required" element={<SubscriptionRequired />} />
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute>
                    <DashboardLayout>
                      <Dashboard />
                    </DashboardLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/customers"
                element={
                  <PrivateRoute>
                    <DashboardLayout>
                      <Customers />
                    </DashboardLayout>
                  </PrivateRoute>
                }
              />
              <Route path="/orders" element={<PrivateRoute><DashboardLayout><Orders /></DashboardLayout></PrivateRoute>} />
              <Route path="/orders/:shopifyOrderId" element={<PrivateRoute><DashboardLayout><OrderDetail /></DashboardLayout></PrivateRoute>} />
              <Route path="/products" element={<PrivateRoute><DashboardLayout><Products /></DashboardLayout></PrivateRoute>} />
              <Route path="/missing-costs" element={<PrivateRoute><DashboardLayout><MissingOrderCosts /></DashboardLayout></PrivateRoute>} />
              <Route path="/monthly" element={<PrivateRoute><DashboardLayout><MonthlyPnl /></DashboardLayout></PrivateRoute>} />
              <Route path="/expenses" element={<PrivateRoute><DashboardLayout><Expenses /></DashboardLayout></PrivateRoute>} />
              <Route
                path="/settings/integrations"
                element={
                  <PrivateRoute>
                    <DashboardLayout>
                      <Integrations />
                    </DashboardLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <PrivateRoute>
                    <DashboardLayout>
                      <Settings />
                    </DashboardLayout>
                  </PrivateRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <PrivateRoute requiredRole="ADMIN">
                    <AdminLayout />
                  </PrivateRoute>
                }
              >
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="merchants/:merchantId" element={<MerchantDetail />} />
                <Route path="merchants" element={<Merchants />} />
                <Route path="logs" element={<SystemLogs />} />
                <Route index element={<Navigate to="dashboard" replace />} />
              </Route>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
