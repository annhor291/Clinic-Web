import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  patientService,
  type AppointmentItem,
  type PaymentResultData,
} from "@/api/patientService";
import { extractApiError } from "@/utils/apiError";
import { PageContainer } from "@/components/layout/PageLayout";
import { formatCurrency } from "@/utils/formatCurrency";

export function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const appointmentFromState = (
    location.state as { appointment?: AppointmentItem } | null
  )?.appointment;

  const transactionCode =
    searchParams.get("transactionCode") ||
    searchParams.get("vnp_TxnRef") ||
    appointmentFromState?.transactionCode ||
    "";

  const vnpResponseCode = searchParams.get("vnp_ResponseCode");
  const appointmentIdParam = searchParams.get("appointmentId");

  const [paymentInfo, setPaymentInfo] = useState<PaymentResultData | null>(
    null,
  );
  const [appointment, setAppointment] = useState<AppointmentItem | null>(
    appointmentFromState || null,
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadPaymentAndAppointment = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let resolvedAppointmentId: number | string | undefined =
        appointmentFromState?.id || appointmentIdParam || undefined;

      if (transactionCode) {
        const payData =
          await patientService.getPaymentByTransactionCode(transactionCode);
        setPaymentInfo(payData);
        if (payData?.appointmentId) {
          resolvedAppointmentId = payData.appointmentId;
        }
      }

      if (resolvedAppointmentId) {
        const apptData = await patientService.getAppointmentById(
          resolvedAppointmentId,
        );
        setAppointment(apptData);
      }
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể xác minh trạng thái thanh toán."),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentAndAppointment();
  }, [transactionCode, appointmentIdParam]);

  const rawPayStatus = (
    paymentInfo?.paymentStatus ||
    paymentInfo?.status ||
    appointment?.paymentStatus ||
    ""
  ).toUpperCase();

  const isSuccess =
    rawPayStatus === "SUCCESS" ||
    rawPayStatus === "PAID" ||
    vnpResponseCode === "00";

  const isFailed =
    rawPayStatus === "FAILED" ||
    rawPayStatus === "CANCELLED" ||
    (vnpResponseCode != null && vnpResponseCode !== "00");

  const isRefunded = rawPayStatus === "REFUNDED";
  const targetAppointmentId =
    appointment?.id || paymentInfo?.appointmentId || appointmentIdParam;

  // Thanh toán chỉ mở sau khi lịch đã được duyệt, nên không bao giờ nói
  // "lịch sẽ được xác nhận sau khi thanh toán".
  let statusDescription: string;
  if (isRefunded) {
    statusDescription =
      "Phí khám đã thanh toán trước được hoàn 100% cho giao dịch này.";
  } else if (isSuccess) {
    statusDescription =
      "Đã nhận thanh toán trước phí khám. Lịch hẹn của bạn đã được duyệt từ trước. Nếu hủy lịch hoặc phòng khám hủy, bạn được hoàn 100%.";
  } else if (isFailed) {
    statusDescription =
      paymentInfo?.message ||
      "Thanh toán chưa hoàn tất hoặc đã bị hủy. Bạn có thể quay lại chi tiết lịch hẹn để thử lại.";
  } else {
    statusDescription =
      "Hệ thống đang đồng bộ kết quả giao dịch. Vui lòng kiểm tra lại trong chi tiết lịch hẹn.";
  }

  return (
    <PageContainer size="narrow">
      <div className="ui-card" style={{ textAlign: "center", padding: "2rem" }}>
        {loading ? (
          <div>
            <div
              className="skeleton-line"
              style={{ width: "50%", height: 26, margin: "0 auto 12px" }}
            />
            <div
              className="skeleton-line"
              style={{ width: "70%", height: 60, margin: "0 auto" }}
            />
          </div>
        ) : (
          <>
            <div style={{ marginBottom: "1rem" }}>
              {isSuccess || isRefunded ? (
                <CheckCircle2 size={54} color="#0d9488" />
              ) : isFailed ? (
                <XCircle size={54} color="#dc2626" />
              ) : (
                <Clock size={54} color="#d97706" />
              )}
            </div>

            <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>
              {isRefunded
                ? "Đã hoàn tiền"
                : isSuccess
                ? "Thanh toán thành công"
                : isFailed
                  ? "Thanh toán không thành công"
                  : "Đang xử lý thanh toán"}
            </h1>

            <p
              style={{
                fontSize: "1rem",
                color: "var(--color-text)",
                maxWidth: 520,
                margin: "0 auto 1.25rem",
                lineHeight: 1.6,
              }}
            >
              {statusDescription}
            </p>

            {errorMsg && (
              <div
                className="alert-banner alert-warning"
                style={{ textAlign: "left", marginBottom: "1rem" }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {(transactionCode || paymentInfo?.amount != null) && (
              <div
                style={{
                  maxWidth: 440,
                  margin: "0 auto 1.5rem",
                  padding: "0.95rem 1.1rem",
                  borderRadius: "var(--radius-md)",
                  background: "var(--color-surface-subtle)",
                  border: "1px solid var(--color-border)",
                  textAlign: "left",
                  fontSize: "0.9rem",
                  lineHeight: 1.7,
                }}
              >
                {transactionCode && (
                  <div>
                    Mã giao dịch: <strong>{transactionCode}</strong>
                  </div>
                )}
                {paymentInfo?.amount != null && (
                  <div>
                    Số tiền:{" "}
                    <strong>
                      {formatCurrency(paymentInfo.amount)}
                    </strong>
                  </div>
                )}
                {paymentInfo?.gateway && (
                  <div>
                    Cổng thanh toán: <strong>{paymentInfo.gateway}</strong>
                  </div>
                )}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              {targetAppointmentId ? (
                <Link
                  to={`/appointments/${targetAppointmentId}`}
                  className="btn btn-teal"
                >
                  <ArrowLeft size={16} /> Quay lại chi tiết lịch hẹn
                </Link>
              ) : (
                <Link to="/appointments" className="btn btn-teal">
                  <ArrowLeft size={16} /> Danh sách lịch hẹn
                </Link>
              )}

              {!isSuccess && !isRefunded && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={loadPaymentAndAppointment}
                >
                  <RefreshCw size={15} /> Kiểm tra lại
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}
