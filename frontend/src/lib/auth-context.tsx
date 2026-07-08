"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import axiosInstance from "@/lib/axios";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export interface User {
  id: string;
  email: string;
  role: "ADMIN" | "TRAINER" | "SUPER_ADMIN";
  status: string;
  trainerProfile?: {
    id: string;
    fullName: string;
    employeeId: string;
    mobileNumber: string;
    department: string;
    qualification: string;
    photoUrl?: string;
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, role: "admin" | "trainer", rememberMe?: boolean) => Promise<void>;
  logout: () => void;
  register: (data: Record<string, unknown>) => Promise<void>;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
  isTrainer: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      const data = await axiosInstance.get("/auth/me") as { success: boolean; data: User };
      const userData = data.data || data;
      setUser(userData);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string, role: "admin" | "trainer", rememberMe?: boolean) => {
    const endpoint = role === "admin" ? "/auth/admin/login" : "/auth/trainer/login";
    const data = await axiosInstance.post(endpoint, { email, password, rememberMe }) as { success: boolean; data: { accessToken: string; refreshToken: string; user: User } };
    const result = data.data || data;
    localStorage.setItem("accessToken", result.accessToken);
    localStorage.setItem("refreshToken", result.refreshToken);
    localStorage.setItem("user", JSON.stringify(result.user));
    document.cookie = `access_token=${result.accessToken}; path=/; max-age=${rememberMe ? 2592000 : 86400}; SameSite=Lax`;
    setUser(result.user);
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    document.cookie = "access_token=; path=/; max-age=0; SameSite=Lax";
    setUser(null);
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      if (path.startsWith("/admin")) {
        window.location.href = `${BASE_PATH}/admin/login`;
      } else {
        window.location.href = `${BASE_PATH}/trainer/login`;
      }
    }
  };

  const register = async (formData: Record<string, unknown>) => {
    const data = await axiosInstance.post("/auth/trainer/register", formData) as { success: boolean; data: { accessToken: string; refreshToken: string; user: User } };
    const result = data.data || data;
    localStorage.setItem("accessToken", result.accessToken);
    localStorage.setItem("refreshToken", result.refreshToken);
    localStorage.setItem("user", JSON.stringify(result.user));
    document.cookie = `access_token=${result.accessToken}; path=/; max-age=86400; SameSite=Lax`;
    setUser(result.user);
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout, 
    register,
    refreshUser,
    isAdmin: user?.role === "ADMIN" || user?.role === "SUPER_ADMIN",
    isTrainer: user?.role === "TRAINER",
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
