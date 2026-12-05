import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  FileClock,
  FileText,
  GitCompare,
  Home,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldAlert,
  Stethoscope,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/api/authService";
import { GlobalSearch } from "@/components/common/GlobalSearch";
import { NotificationBell } from "@/components/common/NotificationBell";
import { CompleteProfileModal } from "@/components/patient/CompleteProfileModal";
import { getHomeRouteByRole, getRoleLabel } from "@/utils/apiError";
import type { UserRole } from "@/types/common";
import { Logo } from "@/components/common/Logo";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

// Nhân sự (bác sĩ, lễ tân, quản trị) dùng chung trang /account để đổi mật khẩu
const staffAccountGroup: NavGroup = {
  title: "Tài khoản",
  items: [
    {
      to: "/account",
      label: "Đổi mật khẩu",
      icon: <KeyRound size={18} />,
    },
  ],
};

// Mục menu khớp URL hiện tại: khớp chính xác, hoặc là tiền tố theo từng đoạn
// (trừ mục `end`). Chọn mục có đường dẫn dài nhất để mỗi lúc chỉ một mục sáng:
// ở /staff/appointments/new thì "Đặt lịch hộ" sáng, không phải "Quản lý lịch hẹn";
// còn ở /staff/appointments/12 (không có mục riêng) thì "Quản lý lịch hẹn" vẫn sáng.
function findActiveNavPath(groups: NavGroup[], pathname: string): string | null {
  let best: string | null = null;
  for (const item of groups.flatMap((g) => g.items)) {
    const matches =
      pathname === item.to ||
      (!item.end && pathname.startsWith(`${item.to}/`));
    if (matches && (best === null || item.to.length > best.length)) {
      best = item.to;
    }
  }
  return best;
}

function getMenuByRole(role?: string): NavGroup[] {
  const r = role?.toUpperCase() as UserRole;

  if (r === "PATIENT") {
    return [
      {
        title: "Khám chữa bệnh",
        items: [
          {
            to: "/app",
            label: "Trang chủ",
            icon: <Home size={18} />,
            end: true,
          },
          {
            to: "/doctors",
            label: "Tìm bác sĩ & Đặt lịch",
            icon: <Stethoscope size={18} />,
          },
          {
            to: "/appointments",
            label: "Lịch hẹn của tôi",
            icon: <CalendarCheck size={18} />,
          },
        ],
      },
      {
        title: "Cá nhân",
        items: [
          {
            to: "/profile",
            label: "Hồ sơ bệnh nhân",
            icon: <User size={18} />,
          },
          {
            to: "/relatives",
            label: "Quản lý người thân",
            icon: <Users size={18} />,
          },
          {
            to: "/notifications",
            label: "Hộp thông báo",
            icon: <Bell size={18} />,
          },
          {
            to: "/account",
            label: "Tài khoản & Bảo mật",
            icon: <Settings size={18} />,
          },
        ],
      },
      {
        title: "Hỗ trợ",
        items: [
          {
            to: "/app/support",
            label: "Hỗ trợ & liên hệ",
            icon: <LifeBuoy size={18} />,
          },
        ],
      },
    ];
  }

  if (r === "DOCTOR") {
    return [
      {
        title: "Khám bệnh",
        items: [
          {
            to: "/doctor",
            label: "Tổng quan hôm nay",
            icon: <LayoutDashboard size={18} />,
            end: true,
          },
          {
            to: "/doctor/appointments",
            label: "Lịch hẹn khám",
            icon: <CalendarCheck size={18} />,
          },
        ],
      },
      {
        title: "Lịch làm việc",
        items: [
          {
            to: "/doctor/schedule",
            label: "Lịch làm việc tuần",
            icon: <CalendarDays size={18} />,
          },
          {
            to: "/doctor/registrations",
            label: "Đăng ký ca làm",
            icon: <CalendarClock size={18} />,
          },
          {
            to: "/doctor/leave",
            label: "Đơn xin nghỉ",
            icon: <FileText size={18} />,
          },
          {
            to: "/doctor/profile",
            label: "Hồ sơ chuyên môn",
            icon: <User size={18} />,
          },
        ],
      },
      staffAccountGroup,
    ];
  }

  // ADMIN đã có "Hồ sơ nghi trùng" (/admin/patient-links) ở nhóm Quản trị,
  // nên chỉ lễ tân mới có mục này trong nhóm Tiếp đón.
  const isAdmin = r === "ADMIN";

  const receptionGroups: NavGroup[] = [
    {
      title: "Tiếp đón & Lịch hẹn",
      items: [
        {
          to: "/staff",
          label: "Bảng điều khiển",
          icon: <LayoutDashboard size={18} />,
          end: true,
        },
        {
          to: "/staff/appointments",
          label: "Quản lý lịch hẹn",
          icon: <CalendarCheck size={18} />,
        },
        {
          to: "/staff/appointments/new",
          label: "Đặt lịch hộ",
          icon: <CalendarClock size={18} />,
        },
        {
          to: "/staff/patients",
          label: "Hồ sơ bệnh nhân",
          icon: <Users size={18} />,
        },
        ...(isAdmin
          ? []
          : [
              {
                to: "/staff/patient-links",
                label: "Hồ sơ nghi trùng",
                icon: <GitCompare size={18} />,
              },
            ]),
      ],
    },
    // Duyệt đăng ký ca, duyệt đơn nghỉ, nhật ký lịch làm: CHỈ ADMIN (route cũng chỉ ADMIN).
    // Lễ tân chỉ xem lịch làm việc bác sĩ.
    isAdmin
      ? {
          title: "Điều phối nhân sự",
          items: [
            {
              to: "/staff/registrations",
              label: "Duyệt đăng ký ca",
              icon: <ClipboardCheck size={18} />,
            },
            {
              to: "/staff/leave-requests",
              label: "Duyệt đơn nghỉ",
              icon: <FileText size={18} />,
            },
            {
              to: "/staff/schedules",
              label: "Lịch làm việc BS",
              icon: <CalendarDays size={18} />,
            },
            {
              to: "/staff/work-audit",
              label: "Nhật ký lịch làm",
              icon: <FileClock size={18} />,
            },
          ],
        }
      : {
          title: "Lịch bác sĩ",
          items: [
            {
              to: "/staff/schedules",
              label: "Lịch làm việc BS",
              icon: <CalendarDays size={18} />,
            },
          ],
        },
  ];

  if (r === "RECEPTIONIST") {
    return [...receptionGroups, staffAccountGroup];
  }

  // ADMIN dùng toàn bộ menu REC + menu Quản trị
  return [
    {
      title: "Quản trị hệ thống",
      items: [
        {
          to: "/admin",
          label: "Dashboard tổng quan",
          icon: <LayoutDashboard size={18} />,
          end: true,
        },
        {
          to: "/admin/users",
          label: "Người dùng & Phân quyền",
          icon: <UserCheck size={18} />,
        },
        {
          to: "/admin/doctors",
          label: "Quản lý bác sĩ",
          icon: <Stethoscope size={18} />,
        },
        {
          to: "/admin/specialties",
          label: "Chuyên khoa",
          icon: <Building2 size={18} />,
        },
        {
          to: "/admin/schedules",
          label: "Lịch & Khung giờ",
          icon: <CalendarClock size={18} />,
        },
        {
          to: "/admin/patient-links",
          label: "Hồ sơ nghi trùng",
          icon: <GitCompare size={18} />,
        },
        {
          to: "/admin/payments",
          label: "Thanh toán & Hoàn tiền",
          icon: <Wallet size={18} />,
        },
        {
          to: "/admin/notifications",
          label: "Thông báo chung",
          icon: <Megaphone size={18} />,
        },
        {
          to: "/admin/audit-logs",
          label: "Nhật ký hệ thống",
          icon: <ShieldAlert size={18} />,
        },
      ],
    },
    ...receptionGroups,
    staffAccountGroup,
  ];
}

export function MainLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const isPatientWithoutProfile =
    user?.role?.toUpperCase() === "PATIENT" && user?.profileId == null;

  useEffect(() => {
    if (
      isPatientWithoutProfile &&
      sessionStorage.getItem("promptPatientProfile") === "1"
    ) {
      sessionStorage.removeItem("promptPatientProfile");
      setProfileModalOpen(true);
    }
  }, [isPatientWithoutProfile]);

  const displayName = isPatientWithoutProfile
    ? user?.email || "Tài khoản"
    : user?.username || user?.email || "Tài khoản";

  const menuGroups = getMenuByRole(user?.role);
  const activeNavPath = findActiveNavPath(menuGroups, location.pathname);
  const homePath = getHomeRouteByRole(user?.role);

  // Gọi /auth/logout để BE thu hồi refresh token (giống trang Cài đặt tài khoản).
  // Lỗi mạng / token hết hạn thì vẫn xóa phiên ở FE và về trang đăng nhập.
  const handleLogout = async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    try {
      await authService.logout(refreshToken);
    } catch {
      // bỏ qua, vẫn đăng xuất phía FE
    } finally {
      logout();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="app-shell">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`app-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand-row">
          {/* Logo bản dark (chữ sáng) trên nền sidebar xanh đậm */}
          <button
            type="button"
            className="sidebar-logo"
            onClick={() => navigate(homePath)}
            title="Về trang chủ"
          >
            <Logo variant="dark" height={42} />
          </button>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {menuGroups.map((group) => (
            <div key={group.title} className="nav-group">
              <div className="nav-group-title">{group.title}</div>
              {group.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`nav-link ${item.to === activeNavPath ? "active" : ""}`}
                  aria-current={item.to === activeNavPath ? "page" : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-link logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="app-main-wrap">
        <header className="app-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu"
            >
              <Menu size={20} />
            </button>
            {user?.role === "PATIENT" && (
              <GlobalSearch />
            )}
          </div>

          <div className="topbar-right">
            <NotificationBell />
            <button
              type="button"
              className="topbar-user-card"
              title={`${displayName} - ${getRoleLabel(user?.role)}`}
              onClick={() =>
                navigate(user?.role === "PATIENT" ? "/profile" : homePath)
              }
            >
              <span className="user-avatar" aria-hidden="true">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="user-meta">
                <span className="user-name">{displayName}</span>
                <span className="user-role-tag">
                  {getRoleLabel(user?.role)}
                </span>
              </span>
            </button>
          </div>
        </header>

        <main className="app-content">
          {isPatientWithoutProfile && (
            <div
              className="alert-banner alert-warning"
              style={{
                maxWidth: 1180,
                margin: "0 auto 1rem",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
              }}
            >
              <span>
                <strong>Hãy hoàn thiện hồ sơ để đặt lịch nhanh chóng.</strong>{" "}
                Bạn cần có hồ sơ bệnh nhân trước khi xác nhận đặt lịch khám.
              </span>
              <button
                type="button"
                className="btn btn-teal btn-sm"
                onClick={() => setProfileModalOpen(true)}
              >
                Hoàn thiện hồ sơ
              </button>
            </div>
          )}

          <Outlet />
        </main>
      </div>

      <CompleteProfileModal
        open={profileModalOpen}
        mode="onboarding"
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
}
