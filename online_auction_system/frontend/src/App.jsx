import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

import Home from './pages/public/Home';
import AuctionList from './pages/public/AuctionList';
import AuctionDetail from './pages/public/AuctionDetail';
import Categories from './pages/public/Categories';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';

import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAuctions from './pages/admin/AdminAuctions';
import AdminCategories from './pages/admin/AdminCategories';
import AdminPayments from './pages/admin/AdminPayments';
import AdminReports from './pages/admin/AdminReports';

import SellerLayout from './pages/seller/SellerLayout';
import SellerDashboard from './pages/seller/SellerDashboard';
import SellerAuctions from './pages/seller/SellerAuctions';
import AuctionForm from './pages/seller/AuctionForm';

import BuyerLayout from './pages/buyer/BuyerLayout';
import BuyerDashboard from './pages/buyer/BuyerDashboard';
import Wishlist from './pages/buyer/Wishlist';
import MyBids from './pages/buyer/MyBids';
import OrderHistory from './pages/buyer/OrderHistory';
import PaymentSuccess from './pages/buyer/PaymentSuccess';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
          <Routes>
            <Route element={<MainLayout />}>
              <Route index element={<Home />} />
              <Route path="auctions" element={<AuctionList />} />
              <Route path="auctions/:id" element={<AuctionDetail />} />
              <Route path="categories" element={<Categories />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
              <Route path="reset-password/:token" element={<ResetPassword />} />
              <Route path="verify-email/:token" element={<VerifyEmail />} />
              <Route path="payment/success" element={
                <ProtectedRoute roles={['buyer', 'seller']}>
                  <PaymentSuccess />
                </ProtectedRoute>
              } />
            </Route>

            <Route path="admin" element={
              <ProtectedRoute roles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="auctions" element={<AdminAuctions />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="reports" element={<AdminReports />} />
            </Route>

            <Route path="seller" element={
              <ProtectedRoute roles={['seller']}>
                <SellerLayout />
              </ProtectedRoute>
            }>
              <Route index element={<SellerDashboard />} />
              <Route path="auctions" element={<SellerAuctions />} />
              <Route path="auctions/new" element={<AuctionForm />} />
              <Route path="auctions/:id/edit" element={<AuctionForm />} />
            </Route>

            <Route path="buyer" element={
              <ProtectedRoute roles={['buyer', 'seller']}>
                <BuyerLayout />
              </ProtectedRoute>
            }>
              <Route index element={<BuyerDashboard />} />
              <Route path="bids" element={<MyBids />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="orders" element={<OrderHistory />} />
            </Route>
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
