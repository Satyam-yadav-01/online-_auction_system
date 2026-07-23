import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  resendVerification: () => api.post('/auth/resend-verification'),
};

export const auctionAPI = {
  getAll: (params) => api.get('/auctions', { params }),
  getFeatured: () => api.get('/auctions/featured'),
  getById: (id) => api.get(`/auctions/${id}`),
  create: (formData) => api.post('/auctions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id, formData) => api.put(`/auctions/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (id) => api.delete(`/auctions/${id}`),
  getSellerAuctions: (params) => api.get('/auctions/seller/mine', { params }),
  getSellerStats: () => api.get('/auctions/seller/stats'),
  getBids: (id, params) => api.get(`/auctions/${id}/bids`, { params }),
  getMyBids: (params) => api.get('/auctions/my-bids', { params }),
  endEarly: (id) => api.post(`/auctions/${id}/end`),
};

export const bidAPI = {
  place: (auctionId, amount) => api.post(`/auctions/${auctionId}/bids`, { amount }),
  getHistory: (auctionId) => api.get(`/auctions/${auctionId}/bids/history`),
  getHighest: (auctionId) => api.get(`/auctions/${auctionId}/bids/highest`),
  getMyBid: (auctionId) => api.get(`/auctions/${auctionId}/bids/my-bid`),
};

export const categoryAPI = {
  getAll: (params) => api.get('/categories', { params }),
  getById: (id) => api.get(`/categories/${id}`),
};

export const wishlistAPI = {
  getAll: (params) => api.get('/wishlist', { params }),
  add: (auctionId) => api.post(`/wishlist/${auctionId}`),
  remove: (auctionId) => api.delete(`/wishlist/${auctionId}`),
  toggle: (auctionId) => api.put(`/wishlist/${auctionId}/toggle`),
};

export const paymentAPI = {
  checkout: (auctionId) => api.post(`/payments/checkout/${auctionId}`),
  verifyRazorpay: (data) => api.post('/payments/razorpay/verify', data),
  confirmStripe: (sessionId) => api.post('/payments/stripe/confirm', { sessionId }),
  getOrders: (params) => api.get('/payments/orders', { params }),
  getWonAuctions: (params) => api.get('/payments/won-auctions', { params }),
  getPayment: (id) => api.get(`/payments/${id}`),
};

export const reviewAPI = {
  create: (auctionId, data) => api.post(`/reviews/${auctionId}`, data),
  getUserReviews: (userId, params) => api.get(`/reviews/user/${userId}`, { params }),
  getAuctionReviews: (auctionId) => api.get(`/reviews/auction/${auctionId}`),
  update: (id, data) => api.put(`/reviews/${id}`, data),
  delete: (id) => api.delete(`/reviews/${id}`),
};

export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getReports: (params) => api.get('/admin/reports', { params }),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getAuctions: (params) => api.get('/admin/auctions', { params }),
  updateAuction: (id, data) => api.put(`/admin/auctions/${id}`, data),
  getPayments: (params) => api.get('/admin/payments', { params }),
  createCategory: (data) => api.post('/admin/categories', data),
  updateCategory: (id, data) => api.put(`/admin/categories/${id}`, data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  getReviews: (params) => api.get('/admin/reviews', { params }),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`),
};
