import { useEffect, useState } from "react";
import {
  Activity,
  Award,
  BarChart3,
  CalendarCheck,
  DollarSign,
  Stethoscope,
  Users,
} from "lucide-react";
import {
  adminService,
  type DashboardMonthlyResponse,
} from "@/api/adminService";
import { extractApiError } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { formatCurrency } from "@/utils/formatCurrency";

interface BreakdownItem {
  label: string;
  value: number;
}

export function AdminDashboardPage() {
  const now = new Date();
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [year, setYear] = useState<number>(now.getFullYear());

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<DashboardMonthlyResponse>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    adminService
      .getDashboardMonthly(month, year)
      .then((data) => {
        if (active) setDashboard(data || {});
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(extractApiError(err, "Không thể tải dữ liệu thống kê."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [month, year]);

  const overview = dashboard.overview || {};

  const statusItems: BreakdownItem[] = Object.entries(
    dashboard.appointmentsByStatus || {},
  ).map(([label, value]) => ({
    label,
    value: Number(value ?? 0),
  }));
  const maxStatus = Math.max(...statusItems.map((i) => i.value), 1);

  const specialtyItems = dashboard.appointmentsBySpecialty || [];
  const maxSpec = Math.max(
    ...specialtyItems.map((i) => Number(i.totalAppointments ?? 0)),
    1,
  );

  const monthlyRevenueItems = dashboard.monthlyRevenue || [];
  const maxRev = Math.max(
    ...monthlyRevenueItems.map((i) => Number(i.totalRevenue ?? 0)),
    1,
  );

  const topDoctors = dashboard.topDoctors || [];

  const currentYear = now.getFullYear();
  const yearOptions = Array.from({ length: 5 }, (_, idx) => currentYear - idx);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Quản trị phòng khám"
        title="Dashboard tổng quan"
        description={`Thống kê hoạt động khám chữa bệnh, chuyên khoa và doanh thu tháng ${month}/${year}`}
        actions={
          <>
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
              <select
                className="form-select"
                style={{ width: 130 }}
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {m}
                  </option>
                ))}
              </select>

              <select
                className="form-select"
                style={{ width: 110 }}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </>
        }
      />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {/* KPI Cards từ overview */}
      <div className="grid-4" style={{ marginBottom: "1.5rem" }}>
        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Lịch hẹn hôm nay
            </span>
            <CalendarCheck size={20} color="var(--color-primary)" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>
            {loading
              ? "..."
              : (overview.totalAppointmentsToday ?? 0).toLocaleString("vi-VN")}
          </div>
        </div>

        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Lịch hẹn trong tháng
            </span>
            <CalendarCheck size={20} color="var(--color-info)" />
          </div>
          <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>
            {loading
              ? "..."
              : (overview.totalAppointmentsMonth ?? 0).toLocaleString("vi-VN")}
          </div>
        </div>

        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Bệnh nhân / Bác sĩ
            </span>
            <Users size={20} color="var(--color-warning)" />
          </div>
          <div style={{ fontSize: "1.55rem", fontWeight: 800 }}>
            {loading
              ? "..."
              : `${(overview.totalPatients ?? 0).toLocaleString("vi-VN")} BN / ${(
                  overview.totalDoctors ?? 0
                ).toLocaleString("vi-VN")} BS`}
          </div>
        </div>

        <div className="ui-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
          >
            <span
              style={{
                fontSize: "0.84rem",
                fontWeight: 600,
                color: "var(--color-text-muted)",
              }}
            >
              Doanh thu tháng
            </span>
            <DollarSign size={20} color="var(--color-accent)" />
          </div>
          <div
            style={{
              fontSize: "1.5rem",
              fontWeight: 800,
              color: "var(--color-primary-dark)",
            }}
          >
            {loading
              ? "..."
              : formatCurrency(overview.revenueMonth)}
          </div>
        </div>
      </div>

      {/* Hàng biểu đồ 1: Trạng thái & Chuyên khoa */}
      <div className="grid-2" style={{ marginBottom: "1.5rem" }}>
        <div className="ui-card">
          <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
            <Activity
              size={17}
              style={{ verticalAlign: "-3px", marginRight: 6 }}
            />
            Lịch hẹn theo trạng thái
          </h3>
          {statusItems.length === 0 ? (
            <p style={{ margin: 0 }}>Chưa có dữ liệu phân bổ trạng thái.</p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
              }}
            >
              {statusItems.map((item) => (
                <div key={item.label}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.86rem",
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      background: "var(--color-surface-subtle)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round((item.value / maxStatus) * 100)}%`,
                        height: "100%",
                        background: "var(--color-primary)",
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ui-card">
          <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
            <BarChart3
              size={17}
              style={{ verticalAlign: "-3px", marginRight: 6 }}
            />
            Lịch hẹn theo chuyên khoa
          </h3>
          {specialtyItems.length === 0 ? (
            <p style={{ margin: 0 }}>Chưa có dữ liệu phân bổ chuyên khoa.</p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
              }}
            >
              {specialtyItems.map((sp) => (
                <div key={sp.specialtyId}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.86rem",
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{sp.specialtyName}</span>
                    <strong>{sp.totalAppointments} lượt</strong>
                  </div>
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      background: "var(--color-surface-subtle)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round(
                          (Number(sp.totalAppointments ?? 0) / maxSpec) * 100,
                        )}%`,
                        height: "100%",
                        background: "var(--color-accent)",
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hàng 2: Biểu đồ Doanh thu theo tháng & Bảng Top bác sĩ */}
      <div className="grid-2">
        <div className="ui-card">
          <h3 style={{ fontSize: "1.05rem", marginBottom: "1.25rem" }}>
            <DollarSign
              size={17}
              style={{ verticalAlign: "-3px", marginRight: 6 }}
            />
            Doanh thu theo tháng
          </h3>
          {monthlyRevenueItems.length === 0 ? (
            <p style={{ margin: 0 }}>Chưa có dữ liệu doanh thu theo tháng.</p>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${monthlyRevenueItems.length}, minmax(0, 1fr))`,
                gap: "0.65rem",
                alignItems: "end",
                height: 210,
                paddingTop: "1rem",
              }}
            >
              {monthlyRevenueItems.map((m) => {
                const rev = Number(m.totalRevenue ?? 0);
                const revLabel =
                  rev >= 1_000_000
                    ? `${(rev / 1_000_000).toFixed(1)}tr`
                    : `${Math.round(rev / 1000)}k`;
                return (
                  <div
                    key={`${m.year}-${m.month}`}
                    title={`Tháng ${m.month}/${m.year}: ${formatCurrency(rev)} (${m.totalAppointments} lượt)`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      height: "100%",
                      justifyContent: "flex-end",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.74rem",
                        fontWeight: 700,
                        marginBottom: 4,
                      }}
                    >
                      {revLabel}
                    </div>
                    <div
                      style={{
                        width: "100%",
                        maxWidth: 44,
                        height: `${Math.max(8, Math.round((rev / maxRev) * 130))}px`,
                        background: "var(--color-primary)",
                        borderRadius: "8px 8px 0 0",
                      }}
                    />
                    <div
                      style={{
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        marginTop: 6,
                        color: "var(--color-text-muted)",
                      }}
                    >
                      T{m.month}/{String(m.year).slice(-2)}
                    </div>
                    <div
                      style={{
                        fontSize: "0.7rem",
                        color: "var(--color-text-muted)",
                      }}
                    >
                      {m.totalAppointments} lượt
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="ui-card">
          <h3 style={{ fontSize: "1.05rem", marginBottom: "1rem" }}>
            <Award
              size={17}
              style={{ verticalAlign: "-3px", marginRight: 6 }}
            />
            Top bác sĩ có nhiều lượt khám
          </h3>
          {topDoctors.length === 0 ? (
            <p style={{ margin: 0 }}>Chưa có dữ liệu thống kê bác sĩ.</p>
          ) : (
            <div className="table-responsive">
              <table className="ui-table">
                <thead>
                  <tr>
                    <th className="col-num">#</th>
                    <th>Bác sĩ</th>
                    <th>Chuyên khoa</th>
                    <th className="col-num">Số lượt khám</th>
                  </tr>
                </thead>
                <tbody>
                  {topDoctors.map((doc, idx) => (
                    <tr key={doc.doctorId ?? idx}>
                      <td className="col-num" style={{ fontWeight: 700 }}>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>
                        <Stethoscope
                          size={14}
                          style={{ verticalAlign: "-2px", marginRight: 5 }}
                        />
                        {doc.doctorName}
                      </td>
                      <td>{doc.specialtyName || "—"}</td>
                      <td className="col-num" style={{ fontWeight: 700 }}>
                        {doc.totalAppointments}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
