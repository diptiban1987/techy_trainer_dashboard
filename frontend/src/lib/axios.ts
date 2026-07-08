import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

const axiosInstance = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

const AUTH_ENDPOINTS = ["/auth/admin/login", "/auth/trainer/login", "/auth/trainer/register", "/auth/refresh", "/auth/forgot-password", "/auth/reset-password"];

const isAuthEndpoint = (url?: string): boolean => {
  if (!url) return false;
  return AUTH_ENDPOINTS.some(ep => url.includes(ep));
};

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token && !isAuthEndpoint(config.url)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => {
    if (response.data && response.data.success !== undefined) {
      return response.data;
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || "";

    if (isAuthEndpoint(url)) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem("refreshToken");
        if (refreshToken) {
          const response = await axios.post(
            `${API_BASE}/auth/refresh`,
            { refreshToken },
            { withCredentials: true }
          );
          const data = response.data.data || response.data;
          const { accessToken, refreshToken: newRefreshToken } = data;
          localStorage.setItem("accessToken", accessToken);
          if (newRefreshToken) {
            localStorage.setItem("refreshToken", newRefreshToken);
          }
          document.cookie = `access_token=${accessToken}; path=/; max-age=86400; SameSite=Lax`;
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return axiosInstance(originalRequest);
        }
      } catch {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        document.cookie = "access_token=; path=/; max-age=0; SameSite=Lax";
        if (typeof window !== "undefined") {
          const path = window.location.pathname;
          if (!path.includes("/login") && !path.includes("/register")) {
            if (path.startsWith("/admin")) {
              window.location.href = `${BASE_PATH}/admin/login`;
            } else {
              window.location.href = `${BASE_PATH}/trainer/login`;
            }
          }
        }
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
