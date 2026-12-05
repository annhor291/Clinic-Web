import { useId } from "react";
import { Search, X } from "lucide-react";

// Ô tìm kiếm TRONG TRANG (chỉ lọc danh sách của chính trang đó, không điều hướng).
// Trang tự lo debounce (useDebouncedValue) và cách tìm (gọi API hay lọc FE).
export function ListSearch({
  value,
  onChange,
  placeholder,
  label = "Tìm kiếm trong danh sách",
  query,
  resultCount,
  className,
  showLabel = false,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Nhãn cho trình đọc màn hình */
  label?: string;
  /** Từ khóa ĐÃ áp dụng (sau debounce); rỗng => không hiện dòng kết quả */
  query?: string;
  /** Số kết quả của từ khóa đã áp dụng; null/undefined khi đang tải */
  resultCount?: number | null;
  className?: string;
  /** Hiện nhãn (form-label) phía trên, dùng khi ô nằm cùng hàng các bộ lọc có nhãn */
  showLabel?: boolean;
}) {
  const inputId = useId();
  const applied = (query ?? "").trim();
  const showMeta = applied.length > 0 && resultCount != null;

  return (
    <div className={`list-search${className ? ` ${className}` : ""}`}>
      {showLabel && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}
      <div className="list-search-box">
        {!showLabel && (
          <label htmlFor={inputId} className="sr-only">
            {label}
          </label>
        )}
        <Search size={17} className="list-search-icon" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          className="form-input list-search-input"
          placeholder={placeholder}
          value={value}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && value) {
              e.preventDefault();
              onChange("");
            }
          }}
        />
        {value && (
          <button
            type="button"
            className="list-search-clear"
            aria-label="Xóa từ khóa tìm kiếm"
            title="Xóa"
            onClick={() => onChange("")}
          >
            <X size={15} />
          </button>
        )}
      </div>
      <div className="list-search-meta" role="status" aria-live="polite">
        {showMeta &&
          (resultCount === 0 ? (
            <span className="list-search-empty">
              Không có kết quả cho “{applied}”
            </span>
          ) : (
            <span>
              <strong>{resultCount}</strong> kết quả
            </span>
          ))}
      </div>
    </div>
  );
}
