import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { staffService, type DoctorScheduleItem } from "@/api/staffService";
import {
  getCurrentWeekRangeISO,
  patientService,
  type DoctorItem,
} from "@/api/patientService";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

export function StaffSchedulesPage() {
  const defaultWeek = getCurrentWeekRangeISO();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [startDate, setStartDate] = useState(defaultWeek.startDate);
  const [endDate, setEndDate] = useState(defaultWeek.endDate);
  const [schedules, setSchedules] = useState<DoctorScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Lịch trong khoảng ngày được tải ĐỦ về FE => lọc phía FE theo tên bác sĩ/chuyên khoa
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const searchQuery = normalizeSearchText(debouncedSearch);
  const visibleSchedules = searchQuery
    ? schedules.filter((s) =>
        matchesSearch(
          searchQuery,
          s.doctorName,
          formatDoctorName(s.doctorName),
          s.specialtyName,
        ),
      )
    : schedules;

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
    <PageContainer>
      <PageHeader
        eyebrow="Lịch trực phòng khám"
        title="Lịch làm việc bác sĩ"
      />

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <div className="grid-4" style={{ alignItems: "start" }}>
          <ListSearch
            value={search}
            onChange={setSearch}
            showLabel
            label="Tìm bác sĩ"
            placeholder="Tên bác sĩ hoặc chuyên khoa..."
            query={debouncedSearch}
            resultCount={loading ? null : visibleSchedules.length}
          />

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
      ) : visibleSchedules.length === 0 ? (
        <div className="ui-card state-box">
          <CalendarDays size={36} />
          <h3>Không có kết quả cho “{debouncedSearch.trim()}”</h3>
          <p>Thử tên bác sĩ hoặc chuyên khoa khác, hoặc đổi khoảng ngày.</p>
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
                {visibleSchedules.map((s) => (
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
    </PageContainer>
  );
}
