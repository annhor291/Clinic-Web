import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCw,
} from "lucide-react";
import type { TriageOptionDto, TriageQuestionDto } from "@/types/triage";

interface QuestionStepProps {
  questionNumber: number;
  question: TriageQuestionDto;
  selectedCodes: string[];
  isSubmitting: boolean;
  backLabel: string;
  errorMessage: string | null;
  onChangeSelection: (nextCodes: string[]) => void;
  onNext: () => void;
  onBack: () => void;
  onRetry: () => void;
}

export function QuestionStep({
  questionNumber,
  question,
  selectedCodes,
  isSubmitting,
  backLabel,
  errorMessage,
  onChangeSelection,
  onNext,
  onBack,
  onRetry,
}: QuestionStepProps) {
  const isSingle = question.type === "SINGLE";

  const handleToggleOption = (opt: TriageOptionDto) => {
    if (isSubmitting) return;

    if (isSingle) {
      onChangeSelection([opt.code]);
      return;
    }

    // MULTI: xử lý cờ exclusive của API
    const alreadyChecked = selectedCodes.includes(opt.code);
    if (alreadyChecked) {
      onChangeSelection(selectedCodes.filter((c) => c !== opt.code));
      return;
    }

    if (opt.exclusive) {
      // Chọn đáp án loại trừ ("Không có dấu hiệu nào ở trên") -> xoá hết các lựa chọn khác
      onChangeSelection([opt.code]);
      return;
    }

    // Chọn đáp án thường -> loại bỏ các đáp án có exclusive: true đang được chọn
    const exclusiveCodes = new Set(
      question.options.filter((o) => o.exclusive).map((o) => o.code),
    );
    const cleaned = selectedCodes.filter((c) => !exclusiveCodes.has(c));
    onChangeSelection([...cleaned, opt.code]);
  };

  const canProceed = selectedCodes.length > 0 && !isSubmitting;

  return (
    <div className="ui-card" style={{ padding: "1.75rem" }}>
      {/* Header số câu */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.75rem",
        }}
      >
        <span
          aria-live="polite"
          style={{
            display: "inline-block",
            padding: "0.3rem 0.85rem",
            borderRadius: 999,
            background: "var(--color-primary-light)",
            color: "var(--color-primary-dark)",
            fontWeight: 700,
            fontSize: "0.9rem",
          }}
        >
          Câu {questionNumber}
        </span>
        <span style={{ fontSize: "0.86rem", color: "var(--color-text-muted)" }}>
          {isSingle ? "Chọn 1 đáp án" : "Có thể chọn nhiều đáp án"}
        </span>
      </div>

      {/* Nội dung câu hỏi */}
      <h1
        id={`triage-q-title-${question.code}`}
        style={{
          fontSize: "1.35rem",
          lineHeight: 1.35,
          marginBottom: "1.35rem",
        }}
      >
        {question.text}
      </h1>

      {/* Lỗi nếu có + nút Thử lại */}
      {errorMessage && (
        <div
          role="alert"
          className="alert-banner alert-danger"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "1.25rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "0.55rem",
              flex: 1,
            }}
          >
            <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            className="btn btn-danger-solid btn-sm"
            disabled={isSubmitting}
            onClick={onRetry}
          >
            <RotateCw size={15} /> Thử lại
          </button>
        </div>
      )}

      {/* Danh sách đáp án */}
      <div
        role={isSingle ? "radiogroup" : "group"}
        aria-labelledby={`triage-q-title-${question.code}`}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          marginBottom: "1.75rem",
        }}
      >
        {question.options.map((opt) => {
          const checked = selectedCodes.includes(opt.code);
          return (
            <label
              key={opt.code}
              className={`triage-option-card ${checked ? "selected" : ""}`}
            >
              <input
                type={isSingle ? "radio" : "checkbox"}
                name={isSingle ? `triage-q-${question.code}` : undefined}
                className="sr-only"
                value={opt.code}
                checked={checked}
                disabled={isSubmitting}
                onChange={() => handleToggleOption(opt)}
              />
              <span
                className={`triage-indicator ${isSingle ? "radio" : "checkbox"}`}
              >
                {checked && <Check size={14} strokeWidth={3} />}
              </span>
              <span style={{ flex: 1 }}>{opt.label}</span>
            </label>
          );
        })}
      </div>

      {/* Thanh nút điều hướng */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.85rem",
          paddingTop: "1rem",
          borderTop: "1px solid var(--color-border)",
        }}
      >
        <button
          type="button"
          className="btn btn-outline"
          style={{ minHeight: 48, padding: "0 1.25rem", fontSize: "0.98rem" }}
          disabled={isSubmitting}
          onClick={onBack}
        >
          <ArrowLeft size={18} /> {backLabel}
        </button>

        <button
          type="button"
          className="btn btn-teal"
          style={{ minHeight: 48, padding: "0 1.6rem", fontSize: "1rem" }}
          disabled={!canProceed}
          onClick={onNext}
        >
          {isSubmitting ? "Đang xử lý..." : "Tiếp tục"}
          {!isSubmitting && <ArrowRight size={18} />}
        </button>
      </div>
    </div>
  );
}
