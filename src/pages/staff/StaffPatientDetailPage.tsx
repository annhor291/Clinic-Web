import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Calendar, Mail, MapPin, Phone, User } from "lucide-react";
import { staffService } from "@/api/staffService";
import type { AppointmentItem, PatientProfile } from "@/api/patientService";
import {
  AppointmentStatusBadge,
  PaymentStatusBadge,
} from "@/components/common/StatusBadge";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

export function StaffPatientDetailPage() {
  const { id } = useParams();

  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    Promise.all([
      staffService.getPatientById(id),
      staffService
        .getAppointments({ patientId: id, size: 100 })
        .catch(() => []),
    ])
      .then(([pat, apptRaw]) => {
        if (!active) return;
        setPatient(pat);
        const list: AppointmentItem[] = Array.isArray(apptRaw)
          ? apptRaw
          : Array.isArray((apptRaw as { content?: AppointmentItem[] })?.content)
            ? (apptRaw as { content: AppointmentItem[] }).content
            : [];
        setAppointments(list);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            extractApiError(err, "Không thể tải thông tin bệnh nhân."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <PageContainer size="narrow">
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 120 }} />
        </div>
      </PageContainer>
    );
  }

  if (errorMsg || !patient) {
    return (
      <PageContainer size="narrow">
        <div className="alert-banner alert-danger">
          {errorMsg || "Không tìm thấy hồ sơ bệnh nhân."}
        </div>
        <Link to="/staff/patients" className="btn btn-secondary">
          Quay lại danh sách bệnh nhân
        </Link>
      </PageContainer>
    );
  }

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/staff/patients"
        eyebrow="Hồ sơ bệnh nhân"
        title="Chi tiết bệnh nhân"
      />

      <div className="ui-card" style={{ marginBottom: "1.5rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.9rem",
            marginBottom: "1.25rem",
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: "50%",
              background: "var(--color-primary-light)",
              color: "var(--color-primary-dark)",
              fontWeight: 800,
              fontSize: "1.25rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {patient.fullName?.charAt(0) || <User size={22} />}
          </div>
          <div>
            <h1 style={{ fontSize: "1.4rem", marginBottom: 4 }}>
              {patient.fullName}
            </h1>
            <span className="ui-badge ui-badge-teal">
              {patient.gender === "MALE"
                ? "Nam"
                : patient.gender === "FEMALE"
                  ? "Nữ"
                  : "Khác"}
            </span>
          </div>
        </div>

        <div className="grid-2" style={{ gap: "0.85rem", fontSize: "0.92rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={16} color="var(--color-primary)" />
            <span style={{ minWidth: 0 }}>
              Ngày sinh:{" "}
              <strong>{patient.dateOfBirth?.slice(0, 10) || "—"}</strong>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Phone size={16} color="var(--color-primary)" />
            <span style={{ minWidth: 0 }}>
              Điện thoại: <strong>{patient.phone || "—"}</strong>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Mail size={16} color="var(--color-primary)" />
            <span style={{ minWidth: 0 }}>
              Email: <strong>{patient.email || "—"}</strong>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <MapPin size={16} color="var(--color-primary)" />
            <span style={{ minWidth: 0 }}>
              Địa chỉ: <strong>{patient.address || "—"}</strong>
            </span>
          </div>
        </div>

        {(patient.medicalNotes || patient.allergies) && (
          <div
            style={{
              marginTop: "1rem",
              paddingTop: "1rem",
              borderTop: "1px solid var(--color-border)",
              display: "grid",
              gap: "0.5rem",
              fontSize: "0.9rem",
            }}
          >
            {patient.medicalNotes && (
              <div>
                <strong>Tiền sử bệnh lý:</strong> {patient.medicalNotes}
              </div>
            )}
            {patient.allergies && (
              <div>
                <strong>Dị ứng:</strong> {patient.allergies}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lịch sử đặt khám của bệnh nhân */}
      <div className="ui-card">
        <h3 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>
          Lịch sử đặt khám ({appointments.length})
        </h3>

        {appointments.length === 0 ? (
          <p style={{ margin: 0 }}>Bệnh nhân chưa có lịch hẹn nào.</p>
        ) : (
          <div className="table-responsive">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Mã đặt lịch</th>
                  <th>Ngày & Giờ</th>
                  <th>Bác sĩ</th>
                  <th className="col-center">Trạng thái</th>
                  <th className="col-center">Thanh toán</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt.id}>
                    <td>
                      <span className="mono-code">
                        {appt.bookingCode || `#${appt.id}`}
                      </span>
                    </td>
                    <td>
                      {formatDateVN(appt.appointmentDate)} ({appt.startTime?.slice(0, 5)} –{" "}
                      {appt.endTime?.slice(0, 5)})
                    </td>
                    <td>{formatDoctorName(appt.doctorName)}</td>
                    <td className="col-center">
                      <AppointmentStatusBadge status={appt.status} />
                    </td>
                    <td className="col-center">
                      <PaymentStatusBadge appointment={appt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
