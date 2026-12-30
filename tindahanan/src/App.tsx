
import "./App.css";

import {
  BrowserRouter,
  Route,
  Routes,
} from "react-router";

import Homepage from "./Homepage";
import StoreManagement from "./StoreManagement";
import StorePage from "./StorePage";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import AuthCallbackPage from "./pages/AuthCallbackPage";

import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/dashboard/DashboardLayout";
import DashboardPage from "./pages/DashboardPage";
import DashboardSectionPage from "./components/dashboard/DashboardSectionPage";
import { DashboardStoreProvider } from "./components/dashboard/DashboardStoreContext";

import NewCategoryPage from "./components/categories/NewCategoryPage";
import EditCategoryPage from "./components/categories/EditCategoryPage";
import KitchenDisplay from "./components/kitchen/KitchenDisplay";

import NewProductPage from "./components/products/NewProductPage";
import EditProductPage from "./components/products/EditProductPage";
import SuperAdminDashboard from "./components/super-admin/SuperAdminDashboard";
import OrderTracking from "./pages/OrderTracking";
import MyOrders from "./MyOrders";
import SubscriptionSettingsPage from "./pages/SubscriptionSettingsPage";
import AccountSettingsPage from "./pages/AccountSettingsPage";
import SettingsPage from "./pages/SettingsPage";
import StoreSettingsPage from "./pages/StoreSettingsPage";
import MessengerSettingsPage from "./pages/MessengerSettingsPage";


import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import TermsAndConditionsPage from "./pages/TermsAndConditionsPage";
// SUPER ADMIN




function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path="/" element={<Homepage />} />
        <Route path="/t/:slug" element={<StorePage />} />
        <Route path="/track/:token" element={<OrderTracking />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />}/>
        <Route path="/terms-and-conditions" element={<TermsAndConditionsPage />}/>


        {/* AUTH ROUTES */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />

        {/* PROTECTED ROUTES */}
        <Route element={<ProtectedRoute />}>
          {/* STORE OWNER DASHBOARD */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="store" element={<DashboardSectionPage />} />

            <Route path="products" element={<DashboardSectionPage />} />
            <Route path="products/new" element={<NewProductPage />} />
            <Route
              path="products/:productId/edit"
              element={<EditProductPage />}
            />

            <Route path="categories" element={<DashboardSectionPage />} />
            <Route path="categories/new" element={<NewCategoryPage />} />
            <Route
              path="categories/:categoryId/edit"
              element={<EditCategoryPage />}
            />

            <Route path="orders" element={<DashboardSectionPage />} />
            <Route path="kitchen" element={<KitchenDisplay />} />
            <Route path="customers" element={<DashboardSectionPage />} />
            <Route path="analytics" element={<DashboardSectionPage />} />
            <Route path="payments" element={<DashboardSectionPage />} />
            <Route path="settings" element={<SettingsPage />} />
<Route
  path="settings/subscription"
  element={<SubscriptionSettingsPage />}
/>
<Route
  path="settings/account"
  element={<AccountSettingsPage />}
/>
<Route path="store/settings" element={<StoreSettingsPage />} />

            <Route
  path="settings/messenger"
  element={<MessengerSettingsPage />}
/>
          </Route>

          {/* SUPER ADMIN DASHBOARD */}
          <Route
            path="/super-admin"
            element={<SuperAdminDashboard />}
          />

          {/* CREATE STORE */}
          <Route
            path="/createStore"
            element={
              <DashboardStoreProvider>
                <StoreManagement />
              </DashboardStoreProvider>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
