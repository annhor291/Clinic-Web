import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Bell,
  BellOff,
  CalendarCheck,
  CalendarPlus,
  CalendarX,
  CheckCheck,
  ChevronRight,
  Clock,
  CreditCard,
  FileCheck,
  FilePlus,
  FileX,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/common/useToast";
import { Card, CardBody, CardHeader } from "@/components/common/Card";
import { extractApiError } from "@/utils/apiError";
import {
  emitUnreadCountSync,
  getNotificationTypeMeta,
  notificationService,
  resolveNotificationTargetPath,
  subscribeIncomingNotifications,
  subscribeUnreadCountSync,
  type NotificationItem,
  type NotificationTypeMeta,
} from "@/service/notificationRealtime";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

// Phân trang thật từ BE: lần đầu 10 mục, mỗi lần "Xem thêm" thêm 5 mục.
const INITIAL_PAGE_SIZE = 10;
const LOAD_MORE_SIZE = 5;

function formatDateTime(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function renderNotificationIcon(iconKey: NotificationTypeMeta["iconKey"]) {
  switch (iconKey) {
    case "calendar_plus":
      return <CalendarPlus size={13} style={{ verticalAlign: "-2px" }} />;
    case "calendar_check":
      return <CalendarCheck size={13} style={{ verticalAlign: "-2px" }} />;
    case "calendar_x":
      return <CalendarX size={13} style={{ verticalAlign: "-2px" }} />;
    case "file_plus":
      return <FilePlus size={13} style={{ verticalAlign: "-2px" }} />;
    case "file_check":
      return <FileCheck size={13} style={{ verticalAlign: "-2px" }} />;
    case "file_x":
      return <FileX size={13} style={{ verticalAlign: "-2px" }} />;
    case "credit_card":
      return <CreditCard size={13} style={{ verticalAlign: "-2px" }} />;
    case "bell":
    default:
      return <Bell size={13} style={{ verticalAlign: "-2px" }} />;
  }
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const highlightedId = searchParams.get("highlight");
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filterUnread, setFilterUnread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // Tổng số chưa đọc từ BE (cùng nguồn với chuông thông báo); null = chưa lấy được.
  const [totalUnread, setTotalUnread] = useState<number | null>(null);

  // Vị trí (theo thứ tự của BE) của mục kế tiếp cần tải; dịch theo thông báo
  // realtime mới và mục bị đánh dấu đọc khi đang lọc "chưa đọc".
  const serverOffsetRef = useRef(0);
  // Tăng mỗi lần tải lại danh sách để bỏ kết quả "Xem thêm" đã cũ.
  const requestSeqRef = useRef(0);
  const notificationsRef = useRef<NotificationItem[]>([]);
  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const refreshTotalUnread = useCallback(async () => {
    try {
      const count = await notificationService.getUnreadCount();
      setTotalUnread(Number.isFinite(count) ? Math.max(0, count) : null);
    } catch {
      // Giữ giá trị cũ; nút sẽ dựa thêm vào các mục đã tải
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    void refreshTotalUnread();
    setLoading(true);
    setLoadingMore(false);
    setErrorMsg(null);
    try {
      const { items, totalElements } =
        await notificationService.getMyNotificationsPage({
          unreadOnly: filterUnread,
          page: 0,
          size: INITIAL_PAGE_SIZE,
        });
      if (seq !== requestSeqRef.current) return;
      serverOffsetRef.current = items.length;
      setNotifications(items);
      setHasMore(
        totalElements != null
          ? items.length < totalElements
          : items.length === INITIAL_PAGE_SIZE,
      );
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setHasMore(false);
      setErrorMsg(extractApiError(err, "Không thể tải danh sách thông báo."));
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [filterUnread, refreshTotalUnread]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;
    const seq = requestSeqRef.current;
    setLoadingMore(true);
    try {
      const known = new Set(notificationsRef.current.map((n) => n.id));
      const fresh: NotificationItem[] = [];
      let offset = serverOffsetRef.current;
      let more = true;
      // Đọc theo trang cỡ 5; nếu trang trả về mục đã có (do thông báo mới chèn
      // lên đầu) thì đọc tiếp trang sau, tối đa 3 lần cho mỗi lần bấm.
      for (
        let attempt = 0;
        attempt < 3 && more && fresh.length < LOAD_MORE_SIZE;
        attempt++
      ) {
        const page = Math.floor(offset / LOAD_MORE_SIZE);
        const { items, totalElements } =
          await notificationService.getMyNotificationsPage({
            unreadOnly: filterUnread,
            page,
            size: LOAD_MORE_SIZE,
          });
        let consumedAll = true;
        for (let i = 0; i < items.length; i++) {
          if (fresh.length >= LOAD_MORE_SIZE) {
            consumedAll = false;
            break;
          }
          offset = Math.max(offset, page * LOAD_MORE_SIZE + i + 1);
          if (!known.has(items[i].id)) {
            known.add(items[i].id);
            fresh.push(items[i]);
          }
        }
        more =
          totalElements != null
            ? offset < totalElements
            : !consumedAll || items.length === LOAD_MORE_SIZE;
      }
      if (seq !== requestSeqRef.current) return;
      serverOffsetRef.current = offset;
      setNotifications((prev) => {
        const ids = new Set(prev.map((n) => n.id));
        return [...prev, ...fresh.filter((n) => !ids.has(n.id))];
      });
      setHasMore(more);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      toast.error(extractApiError(err, "Không thể tải thêm thông báo."));
    } finally {
      if (seq === requestSeqRef.current) setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (loading || !highlightedId) return;
    const targetEl = itemRefs.current[highlightedId];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [loading, highlightedId, notifications]);

  useEffect(() => {
    return subscribeIncomingNotifications((incoming) => {
      if (
        !incoming.id ||
        !notificationsRef.current.some((x) => x.id === incoming.id)
      ) {
        // Mục mới chèn lên đầu danh sách của BE => các trang sau dịch xuống 1.
        serverOffsetRef.current += 1;
      }
      setNotifications((prev) => {
        if (incoming.id && prev.some((x) => x.id === incoming.id)) {
          return prev;
        }
        return [incoming, ...prev];
      });
    });
  }, []);

  // Đồng bộ tổng chưa đọc giống chuông: +1 khi có thông báo mới chưa đọc,
  // nhận delta/exact khi đánh dấu đọc ở trang này hoặc ở chuông.
  useEffect(() => {
    const unsubscribeIncoming = subscribeIncomingNotifications((incoming) => {
      if (!incoming.read) {
        setTotalUnread((prev) => (prev == null ? prev : prev + 1));
      }
    });
    const unsubscribeSync = subscribeUnreadCountSync(({ delta, exact }) => {
      if (typeof exact === "number") {
        setTotalUnread(Math.max(0, exact));
      } else if (typeof delta === "number") {
        setTotalUnread((prev) =>
          prev == null ? prev : Math.max(0, prev + delta),
        );
      }
    });
    return () => {
      unsubscribeIncoming();
      unsubscribeSync();
    };
  }, []);

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await notificationService.markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
        );
        emitUnreadCountSync({ delta: -1 });
        if (filterUnread) {
          // Mục vừa đọc rời khỏi danh sách "chưa đọc" của BE => trang sau dịch lên 1.
          serverOffsetRef.current = Math.max(0, serverOffsetRef.current - 1);
        }
      } catch {
        // Vẫn điều hướng ngay cả khi đánh dấu đọc lỗi mạng tạm thời
      }
    }

    const targetPath = resolveNotificationTargetPath(item, user?.role);
    if (targetPath) {
      navigate(targetPath);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      emitUnreadCountSync({ exact: 0 });
      toast.success("Đã đánh dấu tất cả thông báo là đã đọc.");
      // Tải lại từ đầu (10 mục) để danh sách khớp trạng thái mới của BE.
      await loadNotifications();
    } catch (err) {
      toast.error(extractApiError(err, "Thao tác thất bại."));
    } finally {
      setMarkingAll(false);
    }
  };

  const loadedUnreadCount = notifications.filter((n) => !n.read).length;
  // Dựa trên tổng chưa đọc của BE, không chỉ các mục đã tải (có thể nằm ngoài 10 mục đầu).
  const showMarkAllRead = (totalUnread ?? 0) > 0 || loadedUnreadCount > 0;

  return (
    <PageContainer size="narrow">
      <PageHeader
        eyebrow="Trung tâm cập nhật"
        title="Thông báo của bạn"
        description="Cập nhật trạng thái lịch hẹn, lịch làm việc, đơn nghỉ và thanh toán theo thời gian thực"
        actions={
          <>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className={`btn btn-sm ${filterUnread ? "btn-teal" : "btn-outline"}`}
                onClick={() => setFilterUnread((v) => !v)}
              >
                {filterUnread ? "Đang lọc: Chưa đọc" : "Chỉ xem chưa đọc"}
              </button>

              {showMarkAllRead && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={markingAll}
                  onClick={() => void handleMarkAllRead()}
                >
                  <CheckCheck size={16} />
                  {markingAll ? "Đang xử lý..." : "Đánh dấu đọc tất cả"}
                </button>
              )}
            </div>
          </>
        }
      />

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "45%", height: 20, marginBottom: 8 }}
              />
              <div className="skeleton-line" style={{ width: "80%" }} />
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="ui-card state-box">
          <BellOff size={36} />
          <h3>
            {filterUnread
              ? "Không có thông báo nào chưa đọc"
              : "Hộp thông báo đang trống"}
          </h3>
          <p>
            Các thông báo mới về lịch khám, lịch trực và đơn từ sẽ tự động hiển
            thị tại đây.
          </p>
        </div>
      ) : (
        <div className="info-card-list">
          {notifications.map((item) => {
            const typeMeta = getNotificationTypeMeta(item.type);
            const targetPath = resolveNotificationTargetPath(item, user?.role);
            const isHighlighted = highlightedId === String(item.id);

            return (
              <div
                key={item.id}
                ref={(el) => {
                  itemRefs.current[String(item.id)] = el;
                }}
              >
                <Card
                  tone={item.read ? "default" : "unread"}
                  className={
                    [
                      item.read ? "notice-read" : "",
                      isHighlighted ? "info-card-highlighted" : "",
                    ]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  onClick={() => void handleOpenNotification(item)}
                  ariaLabel={`${item.read ? "" : "Chưa đọc. "}${item.title}`}
                >
                  <CardHeader
                    leading={
                      !item.read ? (
                        <span className="info-card-dot" aria-hidden="true" />
                      ) : undefined
                    }
                    actions={
                      <span style={{ whiteSpace: "nowrap" }}>
                        <Clock size={12} style={{ verticalAlign: "-1px" }} />{" "}
                        {formatDateTime(item.createdAt)}
                      </span>
                    }
                  >
                    <span className={`ui-badge ${typeMeta.badgeClass}`}>
                      {renderNotificationIcon(typeMeta.iconKey)}{" "}
                      {typeMeta.label}
                    </span>
                    {!item.read && (
                      <span className="ui-badge ui-badge-teal">Mới</span>
                    )}
                  </CardHeader>

                  <CardBody>
                    <h3
                      style={{
                        fontSize: "0.98rem",
                        fontWeight: item.read ? 600 : 800,
                        marginBottom: "0.25rem",
                      }}
                    >
                      {item.title}
                    </h3>

                    {item.message && (
                      <p
                        style={{
                          fontSize: "0.88rem",
                          color: "var(--color-text-secondary)",
                          marginBottom: targetPath ? "0.5rem" : 0,
                        }}
                      >
                        {item.message}
                      </p>
                    )}

                    {targetPath && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 2,
                          fontSize: "0.82rem",
                          fontWeight: 600,
                          color: "var(--color-primary-dark)",
                        }}
                      >
                        Xem chi tiết
                        <ChevronRight size={15} />
                      </span>
                    )}
                  </CardBody>
                </Card>
              </div>
            );
          })}

          {hasMore && (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={loadingMore}
                aria-busy={loadingMore}
                onClick={() => void handleLoadMore()}
              >
                {loadingMore ? "Đang tải..." : "Xem thêm"}
              </button>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
