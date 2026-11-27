import axios from "axios";
import axiosClient from "./axiosClient";
import { unwrapData } from "./patientService";
import type {
  TriageNextResult,
  TriageRequest,
  TriageResponse,
} from "@/types/triage";

function buildAnonymousTriageUrl(): string {
  const base = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
  return `${base}/triage/next`;
}

export const triageService = {
  async next(payload: TriageRequest): Promise<TriageNextResult> {
    const cleanPayload: TriageRequest = {
      ...(payload.patientId != null ? { patientId: payload.patientId } : {}),
      answers: payload.answers,
    };

    try {
      const res = await axiosClient.post("/triage/next", cleanPayload);
      return {
        data: unwrapData<TriageResponse>(res.data),
        fellBackToAnonymous: false,
      };
    } catch (err) {
      // Nếu có patientId mà bị 403 -> thử lại 1 lần không kèm patientId bằng axios thường (không kèm token)
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 403 &&
        cleanPayload.patientId != null
      ) {
        const anonymousPayload: TriageRequest = {
          answers: cleanPayload.answers,
        };
        const retryRes = await axios.post(
          buildAnonymousTriageUrl(),
          anonymousPayload,
          {
            headers: { "Content-Type": "application/json" },
          },
        );
        return {
          data: unwrapData<TriageResponse>(retryRes.data),
          fellBackToAnonymous: true,
        };
      }
      throw err;
    }
  },
};
