import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import axios from "axios";
import { unwrapData } from "@/api/patientService";

export interface User {
  userId: number;
  username: string;
  email: string;
  role: string;
  profileId: number | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, refreshToken: string, user: User) => void;
  updateUser: (patch: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeUserDisplay(u: User): User {
  if (u.role?.toUpperCase() === "PATIENT" && u.profileId == null) {
    return { ...u, username: u.email || u.username };
  }
  return u;
}

function isJwtExpired(token: string, bufferSeconds = 10): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    const nowInSeconds = Math.floor(Date.now() / 1000);
    return payload.exp <= nowInSeconds + bufferSeconds;
  } catch {
    return true;
  }
}

function clearAuthStorage() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const initSession = async () => {
      const savedToken = localStorage.getItem("accessToken");
      const savedRefreshToken = localStorage.getItem("refreshToken");
      const savedUserRaw = localStorage.getItem("user");

      if (!savedToken || !savedUserRaw) {
        clearAuthStorage();
        if (active) setIsLoading(false);
        return;
      }

      let parsedUser: User;
      try {
        parsedUser = normalizeUserDisplay(JSON.parse(savedUserRaw) as User);
      } catch {
        clearAuthStorage();
        if (active) setIsLoading(false);
        return;
      }

      if (!isJwtExpired(savedToken)) {
        if (active) {
          setToken(savedToken);
          setUser(parsedUser);
          setIsLoading(false);
        }
        return;
      }

      if (!savedRefreshToken || isJwtExpired(savedRefreshToken)) {
        clearAuthStorage();
        if (active) setIsLoading(false);
        return;
      }

      try {
        const baseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(
          /\/+$/,
          "",
        );
        const res = await axios.post(
          `${baseUrl}/auth/refresh`,
          { refreshToken: savedRefreshToken },
          { headers: { "Content-Type": "application/json" } },
        );
        // BE bọc kết quả trong ApiResponse: { success, message, data: AuthResponse }
        const { token: newToken, refreshToken: newRefreshToken } =
          (unwrapData<{ token?: string; refreshToken?: string } | null>(
            res.data,
          ) ?? {}) as { token?: string; refreshToken?: string };

        if (newToken) {
          localStorage.setItem("accessToken", newToken);
          if (newRefreshToken) {
            localStorage.setItem("refreshToken", newRefreshToken);
          }
          if (active) {
            setToken(newToken);
            setUser(parsedUser);
          }
        } else {
          clearAuthStorage();
        }
      } catch {
        clearAuthStorage();
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void initSession();

    return () => {
      active = false;
    };
  }, []);

  const login = (newToken: string, newRefreshToken: string, newUser: User) => {
    const normalized = normalizeUserDisplay(newUser);
    localStorage.setItem("accessToken", newToken);
    localStorage.setItem("refreshToken", newRefreshToken);
    localStorage.setItem("user", JSON.stringify(normalized));
    setToken(newToken);
    setUser(normalized);
  };

  const updateUser = (patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = normalizeUserDisplay({ ...prev, ...patch });
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  };

  const logout = () => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, updateUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được dùng bên trong AuthProvider");
  }
  return context;
}
