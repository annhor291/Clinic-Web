import { useNavigate } from "react-router-dom";
import {
  AlertOctagon,
  ArrowLeft,
  Award,
  Calendar,
  CalendarPlus,
  Clock,
  HeartHandshake,
  Info,
  PhoneCall,
  RotateCcw,
  Stethoscope,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { TriageDoctorDto, TriageResponse } from "@/types/triage";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { formatCurrency } from "@/utils/formatCurrency";

interface TriageResultStepProps {
  response: TriageResponse;
  onBack: () => void;
  onRestart: () => void;
}

export function TriageResultStep({
  response,
  onBack,
  onRestart,
}: TriageResultStepProps) {
  const { token } = useAuth();
  const navigate = useNavigate();

  const handleNavigateBooking = (targetUrl: string) => {
    if (token) {
      navigate(targetUrl);
    } else {
      navigate("/login", { state: { redirectTo: targetUrl } });
    }
  };

  // =========================================================
  // 1. MÀN EMERGENCY (Cấp cứu / Hỗ trợ khẩn cấp)
  // =========================================================
  if (response.status === "EMERGENCY") {
    const isSelfHarm = Boolean(response.supportMessage && response.supportMessage.trim() !== "");

    return (
      <div
        className="ui-card"
        style={{
          padding: "2rem 1.75rem",
          border: `2px solid ${isSelfHarm ? "var(--color-primary)" : "var(--color-danger)"}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.85rem",
            marginBottom: "1.15rem",
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: "50%",
              background: isSelfHarm ? "var(--color-primary-light)" : "var(--color-danger-light)",
              color: isSelfHarm ? "var(--color-primary-dark)" : "var(--color-danger)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {isSelfHarm ? <HeartHandshake size={30} /> : <AlertOctagon size={30} />}
          </div>
          <div>
            <div
              className="page-eyebrow"
              style={{ color: isSelfHarm ? "var(--color-primary-dark)" : "var(--color-danger)" }}
            >
              {isSelfHarm ? "Hỗ trợ lắng nghe & đồng hành" : "Cảnh báo y tế khẩn cấp"}
            </div>
            <h1 style={{ fontSize: "1.45rem", margin: 0 }}>
              {isSelfHarm
                ? "Bạn không đơn độc — Hãy kết nối để được hỗ trợ ngay"
                : "Cần được cấp cứu y tế ngay lập tức"}
            </h1>
          </div>
        </div>

        {response.message && (
          <p style={{ fontSize: "1.05rem", color: "var(--color-text)", lineHeight: 1.6 }}>
            {response.message}
          </p>
        )}

        {isSelfHarm && response.supportMessage && (
          <div
            className="alert-banner alert-teal"
            style={{ fontSize: "1rem", lineHeight: 1.6, marginTop: "0.75rem" }}
          >
            <span>{response.supportMessage}</span>
          </div>
        )}

        {response.reasons && response.reasons.length > 0 && (
          <div style={{ margin: "1rem 0" }}>
            <div style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.4rem" }}>
              Dấu hiệu đã ghi nhận:
            </div>
            <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "var(--color-text)" }}>
              {response.reasons.map((r, idx) => (
                <li key={idx} style={{ marginBottom: 4 }}>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Số điện thoại khẩn cấp hiển thị dạng chữ (không dùng href tel:) */}
        {response.emergencyNumber && (
          <div
            style={{
              margin: "1.5rem 0",
              padding: "1.25rem",
              borderRadius: "var(--radius-md)",
              background: isSelfHarm ? "var(--color-primary-light)" : "var(--color-danger-light)",
              border: `1px solid ${isSelfHarm ? "#bce3de" : "#f5c2c2"}`,
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: "0.9rem",
                fontWeight: 600,
                color: "var(--color-text)",
                marginBottom: "0.35rem",
              }}
            >
              Số điện thoại hỗ trợ khẩn cấp
            </div>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "2rem",
                fontWeight: 800,
                letterSpacing: "0.04em",
                color: isSelfHarm ? "var(--color-primary-dark)" : "var(--color-danger)",
                userSelect: "all",
              }}
            >
              {response.emergencyNumber}
            </div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "0.75rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          <button type="button" className="btn btn-outline" style={{ minHeight: 46 }} onClick={onBack}>
            <ArrowLeft size={17} /> Quay lại câu trước
          </button>
          <button type="button" className="btn btn-secondary" style={{ minHeight: 46 }} onClick={onRestart}>
            <RotateCcw size={17} /> Làm lại từ đầu
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // 2. MÀN REFER (Liên hệ quầy tư vấn của chính phòng khám)
  // =========================================================
  if (response.status === "REFER") {
    return (
      <div
        className="ui-card"
        style={{
          padding: "2rem 1.75rem",
          border: "2px solid var(--color-warning)",
        }}
      >
        <div className="page-eyebrow" style={{ color: "#965d0e" }}>
          Cần tư vấn trực tiếp
        </div>
        <h1 style={{ fontSize: "1.45rem", marginBottom: "0.65rem" }}>
          Vui lòng liên hệ quầy tư vấn của phòng khám
        </h1>

        {response.message && (
          <p style={{ fontSize: "1.02rem", color: "var(--color-text)", lineHeight: 1.6 }}>
            {response.message}
          </p>
        )}

        {response.reasons && response.reasons.length > 0 && (
          <div
            style={{
              padding: "1rem 1.15rem",
              borderRadius: "var(--radius-md)",
              background: "var(--color-warning-light)",
              border: "1px solid #f7dba7",
              margin: "1rem 0",
            }}
          >
            <div style={{ fontWeight: 700, color: "#8f5608", marginBottom: "0.45rem" }}>
              Lý do cần nhân viên y tế hỗ trợ trực tiếp:
            </div>
            <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#6b4006" }}>
              {response.reasons.map((reason, idx) => (
                <li key={idx} style={{ marginBottom: 4, fontSize: "0.96rem" }}>
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {response.clinicPhone && (
          <div
            style={{
              margin: "1.35rem 0",
              padding: "1.15rem",
              borderRadius: "var(--radius-md)",
              background: "var(--color-surface-subtle)",
              border: "1px solid var(--color-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.75rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
              <PhoneCall size={22} color="var(--color-primary)" />
              <div>
                <div style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
                  Tổng đài tư vấn phòng khám
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "1.35rem",
                    fontWeight: 800,
                    color: "var(--color-primary-dark)",
                  }}
                >
                  {response.clinicPhone}
                </div>
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "0.75rem",
            paddingTop: "1rem",
            borderTop: "1px solid var(--color-border)",
          }}
        >
          <button type="button" className="btn btn-outline" style={{ minHeight: 46 }} onClick={onBack}>
            <ArrowLeft size={17} /> Quay lại câu trước
          </button>
          <button type="button" className="btn btn-teal" style={{ minHeight: 46 }} onClick={onRestart}>
            <RotateCcw size={17} /> Làm lại từ đầu
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // 3. MÀN PASS (Gợi ý 1 chuyên khoa + Danh sách bác sĩ & nextSlot)
  // =========================================================
  const specialty = response.specialty;
  const doctors: TriageDoctorDto[] = response.doctors ?? [];
  const specialtyDoctorsUrl = specialty?.id
    ? `/doctors?specialtyId=${specialty.id}`
    : "/doctors";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {/* Khối chuyên khoa gợi ý */}
      <div
        className="ui-card"
        style={{
          padding: "1.75rem",
          borderTop: "4px solid var(--color-primary)",
        }}
      >
        <div className="page-eyebrow">Kết quả gợi ý chuyên khoa</div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            marginBottom: "0.75rem",
          }}
        >
          <h1 style={{ fontSize: "1.6rem", margin: 0, color: "var(--color-primary-dark)" }}>
            <Stethoscope
              size={24}
              style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--color-primary)" }}
            />
            {specialty?.name || "Chuyên khoa phù hợp"}
          </h1>

          <button
            type="button"
            className="btn btn-teal"
            style={{ minHeight: 46 }}
            onClick={() => handleNavigateBooking(specialtyDoctorsUrl)}
          >
            <CalendarPlus size={17} /> Xem tất cả bác sĩ khoa này
          </button>
        </div>

        {response.message && (
          <p style={{ fontSize: "1.02rem", color: "var(--color-text)", margin: 0, lineHeight: 1.6 }}>
            {response.message}
          </p>
        )}
      </div>

      {/* Khối Disclaimer bắt buộc hiển thị nguyên văn từ API */}
      {response.disclaimer && (
        <div
          className="alert-banner alert-warning"
          style={{ margin: 0, padding: "1rem 1.15rem", fontSize: "0.94rem", lineHeight: 1.55 }}
        >
          <Info size={19} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{response.disclaimer}</span>
        </div>
      )}

      {/* Danh sách bác sĩ gợi ý */}
      <div className="ui-card" style={{ padding: "1.5rem" }}>
        <h2 style={{ fontSize: "1.18rem", marginBottom: "1rem" }}>
          Bác sĩ gợi ý thuộc chuyên khoa ({doctors.length})
        </h2>

        {doctors.length === 0 ? (
          <div className="state-box" style={{ padding: "1.5rem 1rem" }}>
            <p style={{ marginBottom: "1rem" }}>
              Hiện chưa có danh sách bác sĩ trực tuyến cho chuyên khoa này. Bạn có thể xem toàn bộ danh sách bác sĩ của phòng khám.
            </p>
            <button
              type="button"
              className="btn btn-teal"
              onClick={() => handleNavigateBooking(specialtyDoctorsUrl)}
            >
              Tìm bác sĩ & Đặt lịch
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
            {doctors.map((doc) => {
              const slot = doc.nextSlot;
              const doctorDetailUrl = `/doctors/${doc.id}`;

              return (
                <div
                  key={doc.id}
                  style={{
                    padding: "1.15rem",
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--color-border)",
                    background: "var(--color-surface-subtle)",
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "1rem",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 230 }}>
                    <h3 style={{ fontSize: "1.08rem", marginBottom: "0.3rem" }}>
                      {formatDoctorName(doc.fullName, doc.title)}
                    </h3>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.9rem",
                        fontSize: "0.88rem",
                        color: "var(--color-text-muted)",
                        marginBottom: "0.55rem",
                      }}
                    >
                      {doc.experienceYears != null && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Award size={15} color="var(--color-primary)" />
                          {doc.experienceYears} năm kinh nghiệm
                        </span>
                      )}
                      {doc.consultationFee != null && (
                        <span>
                          Phí khám:{" "}
                          <strong style={{ color: "var(--color-primary-dark)" }}>
                            {formatCurrency(doc.consultationFee)}
                          </strong>
                        </span>
                      )}
                    </div>

                    {slot ? (
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          padding: "0.35rem 0.75rem",
                          borderRadius: "var(--radius-sm)",
                          background: "var(--color-primary-light)",
                          color: "var(--color-primary-dark)",
                          fontSize: "0.86rem",
                          fontWeight: 600,
                        }}
                      >
                        <Calendar size={14} />
                        <span>Lịch trống gần nhất: {formatDateVN(slot.date)}</span>
                        <span>•</span>
                        <Clock size={14} />
                        <span>
                          {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          fontSize: "0.86rem",
                          color: "var(--color-text-muted)",
                          fontStyle: "italic",
                        }}
                      >
                        Chưa có lịch trống trong thời gian tìm kiếm
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`btn ${slot ? "btn-primary" : "btn-outline"}`}
                    style={{ minHeight: 46 }}
                    onClick={() => handleNavigateBooking(doctorDetailUrl)}
                  >
                    <CalendarPlus size={16} />
                    {slot ? "Đặt lịch với bác sĩ này" : "Xem lịch ngày khác"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Thanh điều hướng dưới cùng */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <button type="button" className="btn btn-outline" style={{ minHeight: 46 }} onClick={onBack}>
          <ArrowLeft size={17} /> Quay lại câu trước
        </button>
        <button type="button" className="btn btn-secondary" style={{ minHeight: 46 }} onClick={onRestart}>
          <RotateCcw size={17} /> Làm lại từ đầu
        </button>
      </div>
    </div>
  );
}
