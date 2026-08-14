import axios from 'axios';

const API_BASE_URL = 'http://localhost:4000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true,
  timeout: 10000 // 10 second timeout
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Network error (backend not reachable)
    if (!error.response) {
      console.error('❌ Network Error: Cannot reach backend server');
      console.error('Make sure backend is running on http://localhost:4000');
      error.message = 'Cannot connect to server. Please check if backend is running.';
      return Promise.reject(error);
    }
    
    // Unauthorized - redirect to login
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data),
  changePassword: (data) => api.patch('/auth/change-password', data)
};

// Member endpoints
export const memberApi = {
  getAll: (params) => api.get('/members', { params }),
  getById: (id) => api.get(`/members/${id}`),
  create: (data) => api.post('/members', data),
  update: (id, data) => api.patch(`/members/${id}`, data),
  delete: (id) => api.delete(`/members/${id}`)
};

// Loan endpoints
export const loanApi = {
  getAll: (params) => api.get('/loans', { params }),
  getById: (id) => api.get(`/loans/${id}`),
  create: (data) => api.post('/loans', data),
  approveGuarantor: (id, data) => api.patch(`/loans/${id}/guarantors/approve`, data),
  rejectGuarantor: (id, data) => api.patch(`/loans/${id}/guarantors/reject`, data),
  approve: (id, data) => api.patch(`/loans/${id}/approve`, data),
  reject: (id, data) => api.patch(`/loans/${id}/reject`, data),
  disburse: (id) => api.patch(`/loans/${id}/disburse`),
  submitPayment: (id, data) => api.post(`/loans/${id}/payments`, data),
  verifyPayment: (paymentId, data) => api.patch(`/loans/payments/${paymentId}/verify`, data),
  rejectPayment: (paymentId, data) => api.patch(`/loans/payments/${paymentId}/reject`, data)
};

// Contribution endpoints
export const contributionApi = {
  getAll: (params) => api.get('/contributions', { params }),
  getById: (id) => api.get(`/contributions/${id}`),
  create: (data) => api.post('/contributions', data),
  verify: (id, data) => api.patch(`/contributions/${id}/verify`, data),
  reject: (id, data) => api.patch(`/contributions/${id}/reject`, data)
};

// Notification endpoints
export const notificationApi = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnread: () => api.get('/notifications/unread'),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read-all')
};

// Dashboard endpoints
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getLoanStats: () => api.get('/dashboard/loans'),
  getContributionStats: () => api.get('/dashboard/contributions')
};

// Reports endpoints
export const reportsApi = {
  getLoanReport: (params) => api.get('/reports/loans', { params }),
  getContributionReport: (params) => api.get('/reports/contributions', { params }),
  getMemberReport: (params) => api.get('/reports/members', { params })
};

// Role endpoints
export const roleApi = {
  getAvailableRoles: () => api.get('/roles/available'),
  getUsersWithRoles: () => api.get('/roles/users'),
  getUserRoles: (userId) => api.get(`/roles/user/${userId}`),
  updateUserRoles: (userId, roles) => api.put(`/roles/user/${userId}`, { roles }),
  assignRole: (userId, role) => api.post(`/roles/user/${userId}/assign`, { role }),
  removeRole: (userId, role) => api.delete(`/roles/user/${userId}/remove`, { data: { role } })
};

export default api;
