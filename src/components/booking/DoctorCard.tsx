import { Award, CalendarPlus, Eye } from "lucide-react";
import type { DoctorItem } from "@/api/patientService";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { formatCurrency } from "@/utils/formatCurrency";

// Thẻ bác sĩ dùng ở /doctors và /doctors/all. Chỉ hiển thị; hành vi nút do trang truyền vào.
export function DoctorCard({
  doctor,
  displayName,
  onViewDetail,
  onBook,
}: {
  doctor: DoctorItem;
  displayName: string;
  onViewDetail: () => void;
  onBook: () => void;
}) {
  return (
    <Card hoverable>
      <CardHeader
        title={displayName}
        leading={
          <span className="info-card-avatar" aria-hidden="true">
            {doctor.fullName?.trim().charAt(0) || "B"}
          </span>
        }
      >
        <span className="ui-badge ui-badge-teal">
          {doctor.specialtyName || "Chuyên khoa"}
        </span>
      </CardHeader>

      <CardBody>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.45rem",
            fontSize: "0.88rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.4rem",
              color: "var(--color-text-strong)",
            }}
          >
            <Award size={15} color="var(--color-primary)" />
            <span>
              {doctor.experienceYears != null
                ? `${doctor.experienceYears} năm kinh nghiệm`
                : "Chưa cập nhật kinh nghiệm"}
            </span>
          </div>
          <div>
            Phí khám:{" "}
            <strong style={{ color: "var(--color-primary-dark)" }}>
              {doctor.consultationFee != null
                ? formatCurrency(doctor.consultationFee)
                : "Liên hệ phòng khám"}
            </strong>
          </div>
        </div>

        {/* Nút luôn nằm cuối thẻ để các thẻ cùng hàng thẳng hàng */}
        <div className="info-card-footer">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: "1 1 auto" }}
            onClick={onViewDetail}
          >
            <Eye size={15} /> Xem chi tiết
          </button>
          <button
            type="button"
            className="btn btn-accent btn-sm"
            style={{ flex: "1 1 auto" }}
            onClick={onBook}
          >
            <CalendarPlus size={15} /> Xem lịch & Đặt khám
          </button>
        </div>
      </CardBody>
    </Card>
  );
}
