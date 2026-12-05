import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Power, PowerOff, Trash2 } from "lucide-react";
import { adminService } from "@/api/adminService";
import { staffService, type DoctorScheduleItem } from "@/api/staffService";
import { patientService, type DoctorItem } from "@/api/patientService";
import { useToast } from "@/components/common/useToast";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

export function AdminSchedulesPage() {
  const toast = useToast();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [schedules, setSchedules] = useState<DoctorScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [doctorId, setDoctorId] = useState("");
  const [workDate, setWorkDate] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("11:30");
  const [creating, setCreating] = useState(false);

  // Lịch tuần được tải ĐỦ về FE (không phân trang BE) => lọc phía FE (bỏ dấu)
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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [docs, scheds] = await Promise.all([
        patientService.getDoctors(),
        staffService.getDoctorSchedules(),
      ]);
      setDoctors(docs);
      setSchedules(scheds);
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tải lịch làm việc."));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!doctorId || !workDate) return;
    setCreating(true);
    try {
      await adminService.createDoctorSchedule({
        doctorId: Number(doctorId),
        workDate,
        startTime,
        endTime,
      });
      toast.success("Đã tạo lịch làm việc & sinh khung giờ cho bác sĩ!");
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, "Tạo lịch làm việc thất bại."));
    } finally {
      setCreating(false);
    }
  };

  const handleToggleScheduleActive = async (
    s: DoctorScheduleItem,
    nextActive: boolean,
  ) => {
    try {
      if (nextActive) {
        await adminService.activateDoctorSchedule(s.id);
        toast.success("Đã kích hoạt ca làm việc.");
      } else {
        await adminService.deactivateDoctorSchedule(s.id);
        toast.success("Đã vô hiệu hóa ca làm việc.");
      }
      await loadData();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật trạng thái ca làm việc."),
      );
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminService.deleteDoctorSchedule(id);
      toast.success("Đã xoá ca làm việc.");
      await loadData();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể xoá ca làm việc đã có lịch hẹn."),
      );
    }
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quản trị lịch khám"
        title="Lịch làm việc và khung giờ"
      />

      {/* Create Schedule Form */}
      <form
        className="ui-card"
        style={{ marginBottom: "1.5rem" }}
        onSubmit={handleCreateSchedule}
      >
        <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
          Tạo lịch làm việc trực tiếp cho bác sĩ
        </h3>
        <div className="grid-4" style={{ alignItems: "end" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Bác sĩ *</label>
            <select
              required
              className="form-select"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
            >
              <option value="">-- Chọn bác sĩ --</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {formatDoctorName(d.fullName)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Ngày làm việc *</label>
            <input
              type="date"
              required
              className="form-input"
              value={workDate}
              onChange={(e) => setWorkDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Giờ bắt đầu – Kết thúc *</label>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              <input
                type="time"
                required
                className="form-input"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
              <input
                type="time"
                required
                className="form-input"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary-action" disabled={creating}>
            <Plus size={16} />
            {creating ? "Đang tạo..." : "Thêm lịch & Khung giờ"}
          </button>
        </div>
      </form>

      <div className="ui-card" style={{ marginBottom: "1.25rem" }}>
        <ListSearch
          value={search}
          onChange={setSearch}
          placeholder="Tìm ca làm việc theo tên bác sĩ hoặc chuyên khoa..."
          label="Tìm ca làm việc theo bác sĩ"
          query={debouncedSearch}
          resultCount={loading ? null : visibleSchedules.length}
        />
      </div>

      <div className="table-card">
        <div className="table-responsive">
          <table className="ui-table">
            <thead>
              <tr>
                <th>Ngày làm việc</th>
                <th>Bác sĩ</th>
                <th>Khung giờ</th>
                <th className="col-center">Trạng thái</th>
                <th className="col-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>
                    <div className="skeleton-line" style={{ height: 24 }} />
                  </td>
                </tr>
              ) : visibleSchedules.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", padding: "2rem" }}
                  >
                    {searchQuery
                      ? `Không có ca làm việc nào phù hợp với “${debouncedSearch.trim()}”.`
                      : "Chưa có ca làm việc nào trong tuần này."}
                  </td>
                </tr>
              ) : (
                visibleSchedules.map((s) => {
                  const isActive = s.active !== false;
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 700 }}>{formatDateVN(s.workDate)}</td>
                      <td>{formatDoctorName(s.doctorName, undefined, `BS. #${s.doctorId}`)}</td>
                      <td>
                        <span className="ui-badge ui-badge-teal">
                          {s.startTime?.slice(0, 5)} – {s.endTime?.slice(0, 5)}
                        </span>
                      </td>
                      <td className="col-center">
                        <span
                          className={`ui-badge ${
                            isActive ? "ui-badge-teal" : "ui-badge-danger"
                          }`}
                        >
                          {isActive ? "Đang hoạt động" : "Vô hiệu hóa"}
                        </span>
                      </td>
                      <td className="col-center">
                        <div style={{ display: "inline-flex", gap: "0.4rem" }}>
                          {isActive ? (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() =>
                                handleToggleScheduleActive(s, false)
                              }
                            >
                              <PowerOff size={14} /> Vô hiệu hóa ca
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              onClick={() =>
                                handleToggleScheduleActive(s, true)
                              }
                            >
                              <Power size={14} /> Kích hoạt ca
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(s.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  );
}
