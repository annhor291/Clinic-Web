import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { staffService, type DoctorScheduleItem } from "@/api/staffService";
import {
  getCurrentWeekRangeISO,
  patientService,
  type DoctorItem,
} from "@/api/patientService";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";

export function StaffSchedulesPage() {
  const defaultWeek = getCurrentWeekRangeISO();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [startDate, setStartDate] = useState(defaultWeek.startDate);
  const [endDate, setEndDate] = useState(defaultWeek.endDate);
  const [schedules, setSchedules] = useState<DoctorScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    patientService
      .getDoctors()
      .then(setDoctors)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    staffService
      .getDoctorSchedules({
        doctorId: selectedDoctorId || undefined,
        startDate,
        endDate,
      })
      .then((list) => {
        if (active) setSchedules(list);
      })
      .catch(() => {
        if (active) setSchedules([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDoctorId, startDate, endDate]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Lịch trực phòng khám</div>
          <h1 className="page-title">Lịch làm việc bác sĩ</h1>
        </div>
      </div>

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid-3">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Bác sĩ</label>
            <select
              className="form-select"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
            >
              <option value="">Tất cả bác sĩ</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {formatDoctorName(d.fullName)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Từ ngày</label>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Đến ngày</label>
            <input
              type="date"
              className="form-input"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 100 }} />
        </div>
      ) : schedules.length === 0 ? (
        <div className="ui-card state-box">
          <CalendarDays size={36} />
          <h3>Chưa có lịch làm việc trong khoảng thời gian này</h3>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Ngày làm việc</th>
                  <th>Bác sĩ</th>
                  <th>Chuyên khoa</th>
                  <th>Khung giờ</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 700 }}>{formatDateVN(s.workDate)}</td>
                    <td>{formatDoctorName(s.doctorName, undefined, `BS. #${s.doctorId}`)}</td>
                    <td>{s.specialtyName || "—"}</td>
                    <td>
                      <span className="ui-badge ui-badge-teal">
                        {s.startTime?.slice(0, 5)} – {s.endTime?.slice(0, 5)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
