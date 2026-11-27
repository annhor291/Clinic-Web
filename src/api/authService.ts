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

function unwrapAuthResponse(raw: Record<string, unknown>): AuthUserResponse {
  const payload = (
    raw?.data && typeof raw.data === "object" ? raw.data : raw
  ) as Record<string, unknown>;

  const token = String(payload.token ?? payload.accessToken ?? "");
  const refreshToken = String(payload.refreshToken ?? "");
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
      token,
      newPassword,
    });
    return res.data;
  },

  async changePassword(oldPassword: string, newPassword: string) {
    const res = await axiosClient.post("/auth/change-password", {
      oldPassword,
      currentPassword: oldPassword,
      newPassword,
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
