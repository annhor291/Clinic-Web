import type { ReactNode } from "react";
import { formatDateVN } from "@/utils/formatDate";

export function formatGender(g?: string): string {
  if (g === "MALE") return "Nam";
  if (g === "FEMALE") return "Nữ";
  if (g === "OTHER") return "Khác";
  return "";
}

const EMPTY_TEXT = "Chưa cập nhật";

function DetailItem({ label, value }: { label: string; value?: ReactNode }) {
  const isEmpty =
    value == null || (typeof value === "string" && value.trim() === "");
  return (
    <div>
      <div
        style={{
          fontSize: "0.78rem",
          color: "var(--color-text-muted)",
          marginBottom: 2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontWeight: isEmpty ? 400 : 600,
          fontStyle: isEmpty ? "italic" : "normal",
          color: isEmpty ? "var(--color-text-muted)" : "var(--color-text)",
          wordBreak: "break-word",
        }}
      >
        {isEmpty ? EMPTY_TEXT : value}
      </div>
    </div>
  );
}

// Lưới chỉ đọc: màn hình hẹp tự xếp thành một cột
function DetailGrid({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
        gap: "0.9rem 1.25rem",
      }}
    >
      {children}
    </div>
  );
}

export interface ProfileDetailData {
  fullName?: string;
  relationshipLabel?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  identityNumber?: string | null;
  identityCard?: string | null;
  cccd?: string | null;
  insuranceNumber?: string | null;
  address?: string;
  medicalNotes?: string;
  allergies?: string;
  guardianFullName?: string | null;
  guardianRelationship?: string | null;
  guardianPhone?: string | null;
  guardianEmail?: string | null;
  guardianIdentityNumber?: string | null;
}

/** Hiển thị chỉ đọc mọi trường của hồ sơ bệnh nhân / người thân. */
export function ProfileDetailView({
  data,
  email,
  emailLabel = "Email",
  showRelationship = false,
}: {
  data: ProfileDetailData;
  email?: string;
  emailLabel?: string;
  showRelationship?: boolean;
}) {
  const hasGuardian = Boolean(
    data.guardianFullName ||
      data.guardianRelationship ||
      data.guardianPhone ||
      data.guardianEmail ||
      data.guardianIdentityNumber,
  );

  return (
    <>
      <DetailGrid>
        <DetailItem label="Họ và tên" value={data.fullName} />
        {showRelationship && (
          <DetailItem
            label="Mối quan hệ"
            value={data.relationshipLabel || "Người thân"}
          />
        )}
        <DetailItem label="Số điện thoại" value={data.phone} />
        <DetailItem
          label="Ngày sinh"
          value={data.dateOfBirth ? formatDateVN(data.dateOfBirth) : ""}
        />
        <DetailItem label="Giới tính" value={formatGender(data.gender)} />
        <DetailItem
          label="Số định danh (CCCD/CMND)"
          value={data.identityNumber || data.identityCard || data.cccd || ""}
        />
        <DetailItem label="Số thẻ BHYT" value={data.insuranceNumber || ""} />
        <DetailItem label={emailLabel} value={email} />
        <DetailItem label="Địa chỉ" value={data.address} />
        <DetailItem label="Tiền sử bệnh" value={data.medicalNotes} />
        <DetailItem label="Dị ứng" value={data.allergies} />
      </DetailGrid>

      {hasGuardian && (
        <div
          style={{
            marginTop: "1.1rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          <div
            style={{
              fontWeight: 700,
              marginBottom: "0.75rem",
              color: "var(--color-primary-dark)",
            }}
          >
            Người giám hộ
          </div>
          <DetailGrid>
            <DetailItem label="Họ và tên" value={data.guardianFullName || ""} />
            <DetailItem
              label="Quan hệ với bệnh nhân"
              value={data.guardianRelationship || ""}
            />
            <DetailItem
              label="Số điện thoại"
              value={data.guardianPhone || ""}
            />
            <DetailItem label="Email" value={data.guardianEmail || ""} />
            <DetailItem
              label="Số định danh"
              value={data.guardianIdentityNumber || ""}
            />
          </DetailGrid>
        </div>
      )}
    </>
  );
}
