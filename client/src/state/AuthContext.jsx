import { createContext, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { api, getToken, setToken } from "../api/http";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    async function loadSession() {
      if (!getToken()) {
        setBooting(false);
        return;
      }

      try {
        const data = await api("/auth/me");
        setUser(data.user);
      } catch {
        setToken(null);
      } finally {
        setBooting(false);
      }
    }

    loadSession();
  }, []);

  async function login(payload) {
    const data = await api("/auth/login", { method: "POST", body: payload });
    setToken(data.token);
    setUser(data.user);
    toast.success("Welcome back");
  }

  async function signup(payload) {
    const data = await api("/auth/signup", { method: "POST", body: payload });
    setToken(data.token);
    setUser(data.user);
    toast.success("Your workspace is ready");
  }

  function logout() {
    setToken(null);
    setUser(null);
    toast("Signed out. Your data is safely stored.");
  }

  const value = useMemo(() => ({ user, setUser, booting, login, signup, logout }), [user, booting]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
