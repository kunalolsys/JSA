import React, { createContext, useContext, useEffect, useState } from "react";
import api from "@/lib/api";

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  sources: string[];
  role: { _id: string; name: string };
  permissions: string[];
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem("jsa_crm_user");
    return raw
      ? JSON.parse(raw)
      : {
          _id: "u1",
          fullName: "HEMANT",
          email: "hemant@openlogicsys.com",
          sources: ["All"],
          role: { _id: "r1", name: "Super Admin" },
          permissions: [],
        };
  });
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("jsa_crm_token")
  );

  useEffect(() => {
    if (!token || token === "demo-token") return;
    api
      .get("/auth/me")
      .then((res) => {
        if (res.data?.data) {
          setUser(res.data.data);
          localStorage.setItem("jsa_crm_user", JSON.stringify(res.data.data));
        }
      })
      .catch(() => {});
  }, [token]);

  const login = async (email: string, password: string) => {
    const res = await api.post("/auth/login", { email, password });
    const { token: jwtToken, user: profile } = res.data.data;
    localStorage.setItem("jsa_crm_token", jwtToken);
    localStorage.setItem("jsa_crm_user", JSON.stringify(profile));
    setToken(jwtToken);
    setUser(profile);
  };

  const logout = () => {
    localStorage.removeItem("jsa_crm_token");
    localStorage.removeItem("jsa_crm_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
