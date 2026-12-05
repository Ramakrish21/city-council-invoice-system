import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const invoiceApi = {
  // Dashboard
  getSummary: () => api.get('/dashboard/summary').then((res) => res.data),
  getRecentInvoices: () => api.get('/dashboard/recent').then((res) => res.data),
  getStatusDistribution: () => api.get('/dashboard/status-distribution').then((res) => res.data),
  getRecentActivity: () => api.get('/dashboard/activity').then((res) => res.data),

  // Invoices
  uploadInvoice: (file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post('/invoices/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
      .then((res) => res.data);
  },

  getInvoices: (params = {}) =>
    api.get('/invoices', { params }).then((res) => res.data),

  getInvoiceById: (id) =>
    api.get(`/invoices/${id}`).then((res) => res.data),

  getDocumentUrl: (id) => `${API_BASE_URL}/invoices/${id}/document`,

  updateInvoice: (id, invoiceData, performedBy = 'Clerk', comments = '') =>
    api
      .put(`/invoices/${id}`, invoiceData, {
        params: { performedBy, comments },
      })
      .then((res) => res.data),

  deleteInvoice: (id) =>
    api.delete(`/invoices/${id}`),

  // Human Review & Approval
  approveInvoice: (id, performedBy, comments) =>
    api.post(`/invoices/${id}/approve`, { performedBy, comments }).then((res) => res.data),

  rejectInvoice: (id, performedBy, comments) =>
    api.post(`/invoices/${id}/reject`, { performedBy, comments }).then((res) => res.data),

  saveReview: (id, performedBy, comments) =>
    api.post(`/invoices/${id}/review`, { performedBy, comments }).then((res) => res.data),

  // Duplicates
  getDuplicates: () =>
    api.get('/duplicates').then((res) => res.data),

  confirmDuplicate: (id, performedBy, comments) =>
    api.post(`/duplicates/${id}/confirm`, { performedBy, comments }).then((res) => res.data),

  dismissDuplicate: (id, performedBy, comments) =>
    api.post(`/duplicates/${id}/dismiss`, { performedBy, comments }).then((res) => res.data),
};