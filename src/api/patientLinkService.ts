import axiosClient from "./axiosClient";
import { unwrapData, unwrapList } from "./patientService";

export type PatientLinkStatus = "SUSPECTED" | "CONFIRMED_SAME" | "DISMISSED";

export type PatientLinkDecisionStatus = "CONFIRMED_SAME" | "DISMISSED";

export interface LinkedPatientProfile {
  id?: number;
  fullName?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  identityNumber?: string | null;
  identityCard?: string | null;
  cccd?: string | null;
  address?: string | null;
  isManaged?: boolean;
  relationship?: string | null;
  relationshipLabel?: string | null;
  email?: string | null;
  contactEmail?: string | null;
  guardianFullName?: string | null;
  guardianPhone?: string | null;
}

export interface PatientLinkItem {
  id: number;
  status: PatientLinkStatus | string;
  reason?: string | null;
  createdAt?: string | null;
  resolvedAt?: string | null;
  patientA: LinkedPatientProfile;
  patientB: LinkedPatientProfile;
}

export const patientLinkService = {
  async getPatientLinks(
    status: PatientLinkStatus = "SUSPECTED",
  ): Promise<PatientLinkItem[]> {
    const res = await axiosClient.get("/patient-links", {
      params: { status },
    });
    return unwrapList<PatientLinkItem>(res.data);
  },

  async resolvePatientLink(
    id: number | string,
    status: PatientLinkDecisionStatus,
  ): Promise<PatientLinkItem> {
    const res = await axiosClient.patch(`/patient-links/${id}`, { status });
    return unwrapData<PatientLinkItem>(res.data);
  },
};
