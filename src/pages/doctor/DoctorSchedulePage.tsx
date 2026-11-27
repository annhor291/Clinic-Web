import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { doctorPortalService } from "@/api/doctorPortalService";
import type { DoctorScheduleItem } from "@/api/staffService";
import { useAuth } from "@/contexts/AuthContext";

export function DoctorSchedulePage() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<DoctorScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    doctorPortalService
      .getMySchedules({ doctorId: user?.profileId ?? undefined })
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
  }, [user?.profileId]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Lịch trực chính thức</div>
          <h1 className="page-title">Lịch làm việc của tôi</h1>
          <p className="page-subtitle">
            Các ca làm việc đã được phê duyệt và đang mở khung giờ cho bệnh nhân
          </p>
        </div>
      </div>

      {loading ? (
        <div className="ui-card">
          <div className="skeleton-line" style={{ height: 100 }} />
        </div>
      ) : schedules.length === 0 ? (
        <div className="ui-card state-box">
          <CalendarDays size={36} />
          <h3>Chưa có lịch làm việc nào được duyệt</h3>
          <p>
            Bạn có thể vào mục Đăng ký ca làm việc tuần để gửi yêu cầu lịch
            trực.
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {schedules.map((item) => (
            <div key={item.id} className="ui-card">
              <div
                style={{
                  fontSize: "0.82rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Ngày làm việc
              </div>
              <h3 style={{ fontSize: "1.15rem", margin: "0.2rem 0 0.65rem" }}>
                {item.workDate}
              </h3>
              <span className="ui-badge ui-badge-teal">
                Ca: {item.startTime?.slice(0, 5)} – {item.endTime?.slice(0, 5)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
