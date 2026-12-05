import axiosClient from "./axiosClient";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}

export interface RegisterResponse {
  success?: boolean;
  message?: string;
}

export interface AuthUserResponse {
  token: string;
  refreshToken: string;
  user: {
    userId: number;
    username: string;
    email: string;
    role: string;
    profileId: number | null;
  };
}

function findJwtRecursively(obj: unknown, depth = 0): string {
  if (!obj || depth > 4) return "";
  if (
    typeof obj === "string" &&
    obj.startsWith("eyJ") &&
    obj.split(".").length === 3
  ) {
    return obj;
  }
  if (typeof obj === "object") {
    const record = obj as Record<string, unknown>;
    const candidateKeys = [
      "token",
      "accessToken",
      "access_token",
      "jwt",
      "jwtToken",
    ];
    for (const key of candidateKeys) {
      const val = record[key];
      if (typeof val === "string" && val.trim().length > 0) {
        return val.trim();
      }
    }
    for (const val of Object.values(record)) {
      const found = findJwtRecursively(val, depth + 1);
      if (found) return found;
    }
  }
  return "";
}

function unwrapAuthResponse(raw: Record<string, unknown>): AuthUserResponse {
  const payload = (
    raw?.data && typeof raw.data === "object" ? raw.data : raw
  ) as Record<string, unknown>;

  const token = findJwtRecursively(raw);
  const refreshToken = String(
    payload.refreshToken ?? payload.refresh_token ?? "",
  );
  const u = (
    payload.user && typeof payload.user === "object" ? payload.user : payload
  ) as Record<string, unknown>;

  const email = String(u.email ?? "");
  const role = String(u.role ?? "PATIENT");
  const profileId = u.profileId != null ? Number(u.profileId) : null;
  const rawName = u.username ?? u.fullName;
  const displayName =
    role.toUpperCase() === "PATIENT" && profileId == null
      ? email
      : String(rawName || email);

  return {
    token,
    refreshToken,
    user: {
      userId: Number(u.userId ?? u.id ?? 0),
      username: displayName,
      email,
      role,
      profileId,
    },
  };
}

export const authService = {
  async login(data: LoginPayload): Promise<AuthUserResponse> {
    const res = await axiosClient.post("/auth/login", data);
    return unwrapAuthResponse(res.data);
  },

  async loginWithGoogle(idToken: string): Promise<AuthUserResponse> {
    const res = await axiosClient.post("/auth/google", { idToken });
    return unwrapAuthResponse(res.data);
  },

  async register(data: RegisterPayload): Promise<RegisterResponse> {
    const res = await axiosClient.post("/auth/register", data);
    return (res.data ?? {}) as RegisterResponse;
  },

  async verifyEmail(token: string): Promise<RegisterResponse> {
    const res = await axiosClient.post("/auth/verify-email", { token });
    return (res.data ?? {}) as RegisterResponse;
  },

  async forgotPassword(email: string) {
    const res = await axiosClient.post("/auth/forgot-password", { email });
    return res.data;
  },

  async resetPassword(token: string, newPassword: string) {
    const res = await axiosClient.post("/auth/reset-password", {
      // BE ResetPasswordRequest: { resetToken, newPassword }
      resetToken: token,
      newPassword,
    });
    return res.data;
  },

  async changePassword(
    oldPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) {
    const res = await axiosClient.post("/auth/change-password", {
      oldPassword,
      newPassword,
      confirmPassword,
    });
    return res.data;
  },

  async logout(refreshToken?: string | null) {
    return axiosClient.post(
      "/auth/logout",
      refreshToken ? { refreshToken } : {},
    );
  },
};
