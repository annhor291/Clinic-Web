import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type PaymentResultData,
} from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { PaymentStatusBadge } from "@/components/common/StatusBadge";
import { extractApiError } from "@/utils/apiError";

const MAX_POLL_ATTEMPTS = 5;
const POLL_INTERVAL_MS = 2000;

export function PaymentResultPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const appointmentFromState = (
    location.state as { appointment?: AppointmentItem } | null
  )?.appointment;

  const txCodeFromUrl =
    searchParams.get("vnp_TxnRef") ||
    searchParams.get("transactionCode") ||
    appointmentFromState?.transactionCode ||
    "";

  const [paymentInfo, setPaymentInfo] = useState<PaymentResultData | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(!!txCodeFromUrl);
  const [pollingTimedOut, setPollingTimedOut] = useState<boolean>(false);
  const [creatingPayUrl, setCreatingPayUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const clearPollTimer = () => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const verifyPaymentWithPolling = useCallback(async (code: string) => {
    clearPollTimer();
    setLoading(true);
    setPollingTimedOut(false);
    setErrorMsg(null);

    let cancelled = false;

    const attemptFetch = async (attempt: number) => {
      try {
        const serverData =
          await patientService.getPaymentByTransactionCode(code);
        if (cancelled) return;

        setPaymentInfo(serverData);
        const currentStatus = (serverData?.status || "").toUpperCase();

        if (currentStatus === "PENDING" && attempt < MAX_POLL_ATTEMPTS) {
          pollTimerRef.current = window.setTimeout(() => {
            void attemptFetch(attempt + 1);
          }, POLL_INTERVAL_MS);
          return;
        }

        if (currentStatus === "PENDING" && attempt >= MAX_POLL_ATTEMPTS) {
          setPollingTimedOut(true);
        }
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setErrorMsg(
          extractApiError(
            err,
            "Không thể xác minh trạng thái giao dịch từ máy chủ.",
          ),
        );
        setLoading(false);
      }
    };

    await attemptFetch(1);

    return () => {
      cancelled = true;
      clearPollTimer();
    };
  }, []);

  useEffect(() => {
    if (!txCodeFromUrl) return;
    let cleanupFn: (() => void) | undefined;
    void verifyPaymentWithPolling(txCodeFromUrl).then((cleanup) => {
      cleanupFn = cleanup;
    });
    return () => {
      cleanupFn?.();
      clearPollTimer();
    };
  }, [txCodeFromUrl, verifyPaymentWithPolling]);

  const handleRedirectToVNPay = async () => {
    const apptId = appointmentFromState?.id || paymentInfo?.appointmentId;
    if (!apptId) return;

    setCreatingPayUrl(true);
    setErrorMsg(null);
    try {
      const res = await patientService.createPayment(apptId);
      if (res.paymentUrl) {
        window.location.href = res.paymentUrl;
      } else if (res.transactionCode) {
        await verifyPaymentWithPolling(res.transactionCode);
      }
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể khởi tạo cổng thanh toán VNPay."),
      );
    } finally {
      setCreatingPayUrl(false);
    }
  };

  // Trường hợp 1: Vừa tạo lịch hẹn xong, chuẩn bị chuyển sang cổng thanh toán VNPay
  if (!txCodeFromUrl && appointmentFromState) {
    return (
      <div className="page-container page-narrow">
        <BookingSteps currentStep={4} />
        <div
          className="ui-card"
          style={{ textAlign: "center", padding: "2.5rem 1.75rem" }}
        >
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: "50%",
              background: "var(--color-primary-light)",
              color: "var(--color-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 1.15rem",
            }}
          >
            <CreditCard size={34} />
          </div>

          <h1 style={{ fontSize: "1.45rem" }}>Thanh toán phí khám qua VNPay</h1>
          <p style={{ maxWidth: 460, margin: "0.4rem auto 1.5rem" }}>
            Lịch hẹn{" "}
            <span className="mono-code">
              {appointmentFromState.bookingCode ||
                `#${appointmentFromState.id}`}
            </span>{" "}
            đã được giữ chỗ tạm thời. Vui lòng thanh toán để hoàn tất đặt lịch.
          </p>

          {errorMsg && (
            <div className="alert-banner alert-danger">{errorMsg}</div>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "0.75rem",
            }}
          >
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: "0.8rem 1.6rem" }}
              onClick={handleRedirectToVNPay}
              disabled={creatingPayUrl}
            >
              <ExternalLink size={17} />
              {creatingPayUrl
                ? "Đang chuyển sang VNPay..."
                : "Thanh toán ngay với VNPay"}
            </button>
            <Link
              to={`/appointments/${appointmentFromState.id}`}
              className="btn btn-outline"
            >
              Xem chi tiết lịch hẹn
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Trường hợp 2: Đã có mã giao dịch -> chỉ dùng status từ BE
  const status = (paymentInfo?.status || "").toUpperCase();
  const isSuccess = status === "SUCCESS";
  const isFailedOrCancelled = status === "FAILED" || status === "CANCELLED";

  return (
    <div className="page-container page-narrow">
      <BookingSteps currentStep={4} />
      <div
        className="ui-card"
        style={{ textAlign: "center", padding: "2.5rem 1.75rem" }}
      >
        {loading ? (
          <div style={{ padding: "1.5rem 0" }}>
            <div className="spinner" style={{ margin: "0 auto 1rem" }} />
            <h3>Đang xác thực giao dịch với máy chủ...</h3>
            <p>
              Hệ thống đang kiểm tra kết quả xác nhận IPN từ cổng thanh toán
              VNPay.
            </p>
          </div>
        ) : errorMsg ? (
          <div>
            <div className="alert-banner alert-danger">{errorMsg}</div>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "0.75rem",
                marginTop: "1rem",
              }}
            >
              {txCodeFromUrl && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void verifyPaymentWithPolling(txCodeFromUrl)}
                >
                  <RefreshCw size={16} /> Kiểm tra lại
                </button>
              )}
              <Link to="/appointments" className="btn btn-outline">
                Về mục Lịch hẹn
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                background: isSuccess
                  ? "var(--color-primary-light)"
                  : isFailedOrCancelled
                    ? "var(--color-danger-light)"
                    : "var(--color-warning-light)",
                color: isSuccess
                  ? "var(--color-primary)"
                  : isFailedOrCancelled
                    ? "var(--color-danger)"
                    : "var(--color-warning)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 1.15rem",
              }}
            >
              {isSuccess ? (
                <CheckCircle2 size={38} />
              ) : isFailedOrCancelled ? (
                <XCircle size={38} />
              ) : (
                <Clock size={38} />
              )}
            </div>

            <h1 style={{ fontSize: "1.5rem", marginBottom: "0.4rem" }}>
              {isSuccess
                ? "Thanh toán thành công!"
                : isFailedOrCancelled
                  ? status === "CANCELLED"
                    ? "Giao dịch đã bị huỷ"
                    : "Thanh toán thất bại"
                  : "Đang chờ xác nhận từ ngân hàng"}
            </h1>

            {pollingTimedOut && status === "PENDING" && (
              <p
                style={{
                  maxWidth: 480,
                  margin: "0.35rem auto 1rem",
                  color: "var(--color-text-muted)",
                }}
              >
                Đang chờ xác nhận từ ngân hàng, vui lòng kiểm tra lại ở mục Lịch
                hẹn.
              </p>
            )}

            <div style={{ marginBottom: "1.25rem" }}>
              <PaymentStatusBadge status={paymentInfo?.status || "PENDING"} />
            </div>

            <div
              style={{
                maxWidth: 420,
                margin: "0 auto 1.75rem",
                padding: "1rem 1.25rem",
                borderRadius: "var(--radius-md)",
                background: "var(--color-surface-subtle)",
                border: "1px solid var(--color-border)",
                textAlign: "left",
                fontSize: "0.9rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 8,
                }}
              >
                <span style={{ color: "var(--color-text-muted)" }}>
                  Mã giao dịch:
                </span>
                <span className="mono-code">
                  {paymentInfo?.transactionCode || txCodeFromUrl}
                </span>
              </div>
              {paymentInfo?.gateway && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <span style={{ color: "var(--color-text-muted)" }}>
                    Cổng thanh toán:
                  </span>
                  <strong>{paymentInfo.gateway}</strong>
                </div>
              )}
              {paymentInfo?.amount != null && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <span style={{ color: "var(--color-text-muted)" }}>
                    Số tiền:
                  </span>
                  <strong>
                    {paymentInfo.amount.toLocaleString("vi-VN")} đ
                  </strong>
                </div>
              )}
              {paymentInfo?.paidAt && (
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: "var(--color-text-muted)" }}>
                    Thời gian thanh toán:
                  </span>
                  <span>
                    {new Date(paymentInfo.paidAt).toLocaleString("vi-VN")}
                  </span>
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "0.75rem",
              }}
            >
              {status === "PENDING" && txCodeFromUrl && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void verifyPaymentWithPolling(txCodeFromUrl)}
                >
                  <RefreshCw size={16} /> Kiểm tra lại
                </button>
              )}

              {paymentInfo?.appointmentId && (
                <Link
                  to={`/appointments/${paymentInfo.appointmentId}`}
                  className={isSuccess ? "btn btn-teal" : "btn btn-primary"}
                >
                  {isFailedOrCancelled
                    ? "Xem chi tiết & Thử thanh toán lại"
                    : "Xem chi tiết lịch hẹn"}
                </Link>
              )}

              <Link to="/appointments" className="btn btn-outline">
                Danh sách lịch hẹn
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
