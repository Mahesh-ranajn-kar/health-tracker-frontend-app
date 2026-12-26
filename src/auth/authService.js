import api from "@/services/api";



export const authService = {
  async login(credentials) {
    const response = await api.post("/auth/login", credentials);
    return response.data;
  },
  async verifyOtp(payload) {
    const response = await api.post("/auth/verify-otp", payload);
    return response.data;
  },
  async forgotPassword(payload) {
    const response = await api.post("/auth/forgot-password", payload);
    return response.data;
  },
  async verifyResetOtp(payload) {
    const response = await api.post("/auth/verify-reset-otp", payload);
    return response.data;
  },
  async resetPassword(payload) {
    const response = await api.post("/auth/reset-password", payload);
    return response.data;
  },
  async register(userData) {
    const response = await api.post("/auth/signup", userData);
    return response.data;
  },
};