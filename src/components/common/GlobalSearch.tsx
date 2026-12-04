import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  Layers,
  Loader2,
  Search,
  Stethoscope,
  User,
  Users,
  X,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type DoctorItem,
  type PatientProfile,
  type RelativeItem,
  type SpecialtyItem,
} from "@/api/patientService";
import { formatDoctorName } from "@/utils/doctorName";
import { formatDateVN } from "@/utils/formatDate";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import {
  DATE_SEARCH_HINT,
  matchesDateQuery,
  parseDateQuery,
  type DateQuery,
} from "@/utils/dateQuery";
import {
  APPOINTMENT_LIST_GROUPS,
  groupAppointmentsForList,
} from "@/utils/appointmentBucket";
import { getAppointmentStatusLabel } from "@/components/common/StatusBadge";

// Ô tìm kiếm trên thanh trên cùng (layout bệnh nhân). Dữ liệu lấy từ các API sẵn có,
// tải MỘT lần khi người dùng bắt đầu dùng ô tìm kiếm rồi lọc phía client.

const MAX_PER_GROUP = 4;
const DEBOUNCE_MS = 150;

type SearchData = {
  doctors: DoctorItem[];
  specialties: SpecialtyItem[];
  appointments: AppointmentItem[];
  relatives: RelativeItem[];
  profile: PatientProfile | null;
};

type SearchResult = {
  key: string;
  icon: ReactNode;
  title: string;
  subtitle?: string;
  to: string;
};

type SearchGroup = { key: string; label: string; items: SearchResult[] };

function formatDateQueryLabel(d: DateQuery): string {
  const dd = String(d.day).padStart(2, "0");
  const mm = String(d.month).padStart(2, "0");
  return d.year != null ? `${dd}/${mm}/${d.year}` : `${dd}/${mm}`;
}

export function GlobalSearch() {
  const navigate = useNavigate();
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [data, setData] = useState<SearchData | null>(null);
  const [loading, setLoading] = useState(false);
  const loadStartedRef = useRef(false);

  const ensureLoaded = useCallback(() => {
    if (loadStartedRef.current) return;
    loadStartedRef.current = true;
    setLoading(true);
    Promise.all([
      patientService.getDoctors({ active: true }).catch(() => []),
      patientService.getSpecialties({ active: true }).catch(() => []),
      patientService.getMyAppointments({ size: 50 }).catch(() => []),
      patientService.getRelatives().catch(() => []),
      patientService.getMyProfile().catch(() => null),
    ])
      .then(([doctors, specialties, appointments, relatives, profile]) => {
        setData({ doctors, specialties, appointments, relatives, profile });
      })
      .finally(() => setLoading(false));
  }, []);

  // Debounce ngắn khi gõ
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [query]);

  // Bấm ra ngoài thì đóng
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Từ khóa là một ngày hợp lệ (vd 6/12, 06/12/2026, 2026-12-06) thì lịch hẹn
  // khớp theo ngày/tháng(/năm) chính xác thay vì "chứa chuỗi"
  const dateQuery = useMemo(() => parseDateQuery(debounced), [debounced]);

  const groups = useMemo<SearchGroup[]>(() => {
    const q = normalizeSearchText(debounced);
    if (!q || !data) return [];

    const doctorItems = data.doctors
      .filter((d) => matchesSearch(q, d.fullName))
      .slice(0, MAX_PER_GROUP)
      .map<SearchResult>((d) => ({
        key: `doctor-${d.id}`,
        icon: <Stethoscope size={15} />,
        title: formatDoctorName(d.fullName, d.title),
        subtitle: d.specialtyName || undefined,
        to: `/doctors/${d.id}/detail`,
      }));

    const specialtyItems = data.specialties
      .filter((s) => matchesSearch(q, s.name))
      .slice(0, MAX_PER_GROUP)
      .map<SearchResult>((s) => ({
        key: `specialty-${s.id}`,
        icon: <Layers size={15} />,
        title: s.name,
        subtitle: "Xem bác sĩ thuộc chuyên khoa",
        to: `/doctors?specialtyId=${s.id}`,
      }));

    // Cùng thứ tự trang "Lịch hẹn của tôi": Sắp tới (gần nhất trước) rồi các nhóm khác
    const grouped = groupAppointmentsForList(data.appointments);
    const orderedAppointments = APPOINTMENT_LIST_GROUPS.flatMap(
      (g) => grouped[g.key],
    );
    const appointmentItems = orderedAppointments
      .filter((a) =>
        dateQuery
          ? // Ngày: so sánh số ngày/tháng(/năm), không so chuỗi con trên trường ngày
            matchesDateQuery(dateQuery, a.appointmentDate) ||
            matchesSearch(
              q,
              a.bookingCode,
              a.id != null ? `#${a.id}` : null,
              a.doctorName,
              a.specialtyName,
            )
          : matchesSearch(
              q,
              a.bookingCode,
              a.id != null ? `#${a.id}` : null,
              a.doctorName,
              a.specialtyName,
              a.appointmentDate,
              formatDateVN(a.appointmentDate, ""),
            ),
      )
      .slice(0, MAX_PER_GROUP)
      .map<SearchResult>((a) => ({
        key: `appointment-${a.id}`,
        icon: <CalendarCheck size={15} />,
        title: `${a.bookingCode || `#${a.id}`} · ${formatDoctorName(a.doctorName, undefined, "Bác sĩ chuyên khoa")}`,
        subtitle: [
          formatDateVN(a.appointmentDate, ""),
          a.startTime?.slice(0, 5),
          a.specialtyName,
          getAppointmentStatusLabel(a.status),
        ]
          .filter(Boolean)
          .join(" · "),
        to: `/appointments/${a.id}`,
      }));

    const profileItems: SearchResult[] = [];
    if (data.profile && matchesSearch(q, data.profile.fullName, data.profile.phone)) {
      profileItems.push({
        key: "profile-self",
        icon: <User size={15} />,
        title: data.profile.fullName,
        subtitle: ["Hồ sơ của tôi", data.profile.phone].filter(Boolean).join(" · "),
        to: "/profile",
      });
    }
    data.relatives
      .filter((r) => matchesSearch(q, r.fullName, r.phone))
      .slice(0, MAX_PER_GROUP - profileItems.length)
      .forEach((r) =>
        profileItems.push({
          key: `relative-${r.id}`,
          icon: <Users size={15} />,
          title: r.fullName,
          subtitle: [r.relationshipLabel || "Người thân", r.phone]
            .filter(Boolean)
            .join(" · "),
          to: `/relatives/${r.id}`,
        }),
      );

    return [
      { key: "doctors", label: "Bác sĩ", items: doctorItems },
      { key: "specialties", label: "Chuyên khoa", items: specialtyItems },
      { key: "appointments", label: "Lịch hẹn của tôi", items: appointmentItems },
      { key: "profiles", label: "Hồ sơ", items: profileItems },
    ].filter((g) => g.items.length > 0);
  }, [debounced, data, dateQuery]);

  const flatResults = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  // Kết quả đổi thì bỏ chọn
  useEffect(() => {
    setActiveIndex(-1);
  }, [groups]);

  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const goTo = (to: string) => {
    close();
    setQuery("");
    setDebounced("");
    // Bỏ focus ô tìm kiếm sau khi chọn (không đọc ref để tránh lỗi lint)
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    navigate(to);
  };

  const submitKeyword = () => {
    const keyword = query.trim();
    goTo(keyword ? `/doctors/all?q=${encodeURIComponent(keyword)}` : "/doctors/all");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      if (flatResults.length > 0) {
        setActiveIndex((i) => (i + 1) % flatResults.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (flatResults.length > 0) {
        setActiveIndex((i) => (i <= 0 ? flatResults.length - 1 : i - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = open && activeIndex >= 0 ? flatResults[activeIndex] : null;
      if (selected) goTo(selected.to);
      else submitKeyword();
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        close();
      } else if (query) {
        setQuery("");
      }
    }
  };

  const hasQuery = normalizeSearchText(query).length > 0;
  const pendingDebounce = query !== debounced;
  const showDropdown = open && hasQuery;
  const optionId = (index: number) => `${listboxId}-opt-${index}`;
  // Chỉ số bắt đầu của mỗi nhóm trong danh sách phẳng (điều khiển bàn phím)
  const groupStarts = groups.map((_, gi) =>
    groups.slice(0, gi).reduce((sum, g) => sum + g.items.length, 0),
  );

  return (
    <div className="topbar-search" ref={rootRef}>
      <Search size={19} className="topbar-search-icon" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        className="topbar-search-input"
        placeholder="Tìm bác sĩ, chuyên khoa, lịch hẹn..."
        value={query}
        role="combobox"
        aria-label="Tìm bác sĩ, chuyên khoa, lịch hẹn, hồ sơ"
        aria-autocomplete="list"
        aria-expanded={showDropdown}
        aria-controls={listboxId}
        aria-activedescendant={
          showDropdown && activeIndex >= 0 ? optionId(activeIndex) : undefined
        }
        autoComplete="off"
        onFocus={() => {
          ensureLoaded();
          setOpen(true);
        }}
        onChange={(e) => {
          ensureLoaded();
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {query && (
        <button
          type="button"
          className="topbar-search-clear"
          aria-label="Xóa từ khóa"
          onClick={() => {
            setQuery("");
            setDebounced("");
            inputRef.current?.focus();
          }}
        >
          <X size={16} />
        </button>
      )}

      {showDropdown && (
        <div className="search-dropdown" id={listboxId} role="listbox">
          {loading || (!data && pendingDebounce) ? (
            <div className="search-dropdown-state">
              <Loader2 size={16} className="spin" /> Đang tải dữ liệu…
            </div>
          ) : groups.length === 0 ? (
            pendingDebounce ? null : dateQuery ? (
              <div className="search-dropdown-state search-dropdown-date-empty">
                <strong>
                  Không có lịch hẹn nào của bạn vào ngày{" "}
                  {formatDateQueryLabel(dateQuery)}.
                </strong>
                <span>{DATE_SEARCH_HINT}</span>
              </div>
            ) : (
              <div className="search-dropdown-state">
                Không tìm thấy kết quả cho “{query.trim()}”
              </div>
            )
          ) : (
            groups.map((group, gi) => (
              <div key={group.key} className="search-group" role="group" aria-label={group.label}>
                <div className="search-group-label">{group.label}</div>
                {group.items.map((item, ii) => {
                  const index = groupStarts[gi] + ii;
                  const active = index === activeIndex;
                  return (
                    <div
                      key={item.key}
                      id={optionId(index)}
                      role="option"
                      aria-selected={active}
                      className={`search-option${active ? " is-active" : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      // mousedown để không mất focus trước khi điều hướng
                      onMouseDown={(e) => {
                        e.preventDefault();
                        goTo(item.to);
                      }}
                    >
                      <span className="search-option-icon">{item.icon}</span>
                      <span className="search-option-text">
                        <span className="search-option-title">{item.title}</span>
                        {item.subtitle && (
                          <span className="search-option-sub">{item.subtitle}</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))
          )}
          {dateQuery && !pendingDebounce && groups.length > 0 && (
            <div className="search-dropdown-hint">{DATE_SEARCH_HINT}</div>
          )}
          <div className="search-dropdown-foot">
            Nhấn <kbd>Enter</kbd> để tìm bác sĩ theo “{query.trim()}” ·{" "}
            <kbd>↑</kbd>
            <kbd>↓</kbd> để chọn · <kbd>Esc</kbd> để đóng
          </div>
        </div>
      )}
    </div>
  );
}
