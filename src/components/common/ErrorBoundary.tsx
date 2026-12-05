import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, Home, RotateCw } from "lucide-react";

// Chặn trắng trang khi một component con lỗi lúc vẽ: hiện thông báo + nút tải lại.
// Dùng điều hướng cứng (reload / href) để bỏ hẳn trạng thái lỗi.
interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Lỗi giao diện:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="full-center" role="alert" style={{ padding: "1.5rem" }}>
        <div
          className="ui-card state-box state-error"
          style={{ maxWidth: 460, width: "100%" }}
        >
          <AlertTriangle size={34} color="var(--color-danger)" aria-hidden="true" />
          <h3>Đã có lỗi xảy ra. Vui lòng tải lại trang.</h3>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.6rem",
              justifyContent: "center",
              marginTop: "0.5rem",
            }}
          >
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              <RotateCw size={16} aria-hidden="true" /> Tải lại trang
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                window.location.href = "/";
              }}
            >
              <Home size={16} aria-hidden="true" /> Về trang chủ
            </button>
          </div>
        </div>
      </div>
    );
  }
}
