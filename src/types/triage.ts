export type TriageStatus = "QUESTION" | "EMERGENCY" | "REFER" | "PASS";

export type TriageQuestionType = "SINGLE" | "MULTI";

export type TriageAnswersMap = Record<string, string[]>;

export interface TriageRequest {
  patientId?: number;
  answers: TriageAnswersMap;
}

export interface TriageOptionDto {
  code: string;
  label: string;
  exclusive: boolean;
}

export interface TriageQuestionDto {
  code: string;
  text: string;
  type: TriageQuestionType;
  options: TriageOptionDto[];
}

export interface TriageSpecialtyDto {
  id: number;
  code: string;
  name: string;
}

export interface TriageNextSlotDto {
  slotId: number;
  date: string;
  startTime: string;
  endTime: string;
}

export interface TriageDoctorDto {
  id: number;
  fullName: string;
  title?: string | null;
  experienceYears?: number | null;
  consultationFee?: number | null;
  nextSlot?: TriageNextSlotDto | null;
}

export interface TriageResponse {
  status: TriageStatus;
  ageFromProfile: boolean;
  question?: TriageQuestionDto;
  message?: string;
  supportMessage?: string;
  reasons?: string[];
  reasonCodes?: string[];
  specialty?: TriageSpecialtyDto;
  doctors?: TriageDoctorDto[];
  disclaimer?: string;
  emergencyNumber?: string;
  clinicPhone?: string;
}

export interface TriageNextResult {
  data: TriageResponse;
  fellBackToAnonymous: boolean;
}
