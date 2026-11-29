import { useState, type CSSProperties } from "react";
import { Clock } from "lucide-react";
import type { TimeSlotItem } from "@/api/patientService";

export type SlotVisualState =
  | "CURRENT"
  | "AVAILABLE"
  | "BOOKED"
  | "BLOCKED"
  | "EXPIRED";

export interface EvaluatedTimeSlot {
  slot: TimeSlotItem;
  visualState: SlotVisualState;
  label: string;
  selectable: boolean;
}

export interface CurrentSlotMatch {
  slotId?: number;
  appointmentDate?: string;
  startTime?: string;
  endTime?: string;
}

const MIN_LEAD_MINUTES = 30;

function parseSlotStartDateTime(
  dateStr: string,
  startTime: string,
): Date | null {
  const dateParts = dateStr.split("-").map(Number);
  if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return null;
  const timeParts = (startTime || "").split(":").map(Number);
  if (
    timeParts.length < 2 ||
    Number.isNaN(timeParts[0]) ||
    Number.isNaN(timeParts[1])
  ) {
    return null;
  }
  return new Date(
    dateParts[0],
    dateParts[1] - 1,
    dateParts[2],
    timeParts[0],
    timeParts[1],
    timeParts[2] || 0,
  );
}

function isSameAsCurrentAppointmentSlot(
  slot: TimeSlotItem,
  selectedDate: string,
  currentSlot?: CurrentSlotMatch | null,
): boolean {
  if (!currentSlot) return false;
  if (currentSlot.slotId != null && slot.id === currentSlot.slotId) {
    return true;
  }
  const sameDate =
    Boolean(currentSlot.appointmentDate) &&
    currentSlot.appointmentDate === (slot.date || selectedDate);
  if (!sameDate) return false;

  const slotStart = (slot.startTime || "").slice(0, 5);
  const curStart = (currentSlot.startTime || "").slice(0, 5);
  const slotEnd = (slot.endTime || "").slice(0, 5);
  const curEnd = (currentSlot.endTime || "").slice(0, 5);

  return Boolean(
    slotStart &&
    curStart &&
    slotStart === curStart &&
    (!curEnd || slotEnd === curEnd),
  );
}

export function evaluateDaySlots(
  slots: TimeSlotItem[],
  selectedDate: string,
  currentSlot?: CurrentSlotMatch | null,
): EvaluatedTimeSlot[] {
  const sorted = [...slots].sort((a, b) =>
    (a.startTime || "").localeCompare(b.startTime || ""),
  );

  const minAllowedTime = Date.now() + MIN_LEAD_MINUTES * 60 * 1000;

  return sorted.map((slot) => {
    if (isSameAsCurrentAppointmentSlot(slot, selectedDate, currentSlot)) {
      return {
        slot,
        visualState: "CURRENT",
        label: "Lịch hiện tại",
        selectable: false,
      };
    }

    const rawStatus = (slot.status || "").toUpperCase();

    if (rawStatus === "BOOKED" || rawStatus === "COMPLETED") {
      return {
        slot,
        visualState: "BOOKED",
        label: "Đã được đặt",
        selectable: false,
      };
    }

    if (rawStatus === "BLOCKED") {
      return {
        slot,
        visualState: "BLOCKED",
        label: "Bác sĩ không nhận khám",
        selectable: false,
      };
    }

    const effectiveDate = slot.date || selectedDate;
    const startDt = parseSlotStartDateTime(effectiveDate, slot.startTime);
    const isWithinLeadTime =
      startDt !== null && startDt.getTime() < minAllowedTime;

    if (
      (rawStatus === "AVAILABLE" || rawStatus === "CANCELLED" || !rawStatus) &&
      isWithinLeadTime
    ) {
      return {
        slot,
        visualState: "EXPIRED",
        label: "Đã qua giờ đặt",
        selectable: false,
      };
    }

    if (rawStatus === "AVAILABLE" || rawStatus === "CANCELLED") {
      return {
        slot,
        visualState: "AVAILABLE",
        label: "Còn trống",
        selectable: true,
      };
    }

    const remaining =
      slot.remainingCapacity ??
      (slot.maxPatients != null && slot.bookedCount != null
        ? slot.maxPatients - slot.bookedCount
        : undefined);
    const open =
      slot.available !== false &&
      slot.isAvailable !== false &&
      (remaining === undefined || remaining > 0);

    if (!open) {
      return {
        slot,
        visualState: "BOOKED",
        label: "Đã được đặt",
        selectable: false,
      };
    }

    return {
      slot,
      visualState: "AVAILABLE",
      label: "Còn trống",
      selectable: true,
    };
  });
}

interface TimeSlotSeatGridProps {
  slots: TimeSlotItem[];
  selectedDate: string;
  selectedSlotId?: number | null;
  currentSlot?: CurrentSlotMatch | null;
  loading?: boolean;
  onSelectSlot: (slot: TimeSlotItem) => void;
}

export function TimeSlotSeatGrid({
  slots,
  selectedDate,
  selectedSlotId,
  currentSlot,
  loading = false,
  onSelectSlot,
}: TimeSlotSeatGridProps) {
  const [hoveredSlotId, setHoveredSlotId] = useState<number | null>(null);

  if (loading) {
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="skeleton-line"
            style={{ height: 64, borderRadius: "var(--radius-md)" }}
          />
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="state-box">
        <Clock size={36} />
        <h3>Bác sĩ chưa có lịch làm việc ngày này</h3>
        <p>Vui lòng chọn ngày khám khác ở ô phía trên.</p>
      </div>
    );
  }

  const evaluated = evaluateDaySlots(slots, selectedDate, currentSlot);
  const hasAnySelectable = evaluated.some((item) => item.selectable);
  const hasCurrentSlot = evaluated.some(
    (item) => item.visualState === "CURRENT",
  );

  return (
    <div>
      {/* Chú thích màu phía trên lưới */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1rem",
          fontSize: "0.82rem",
          color: "var(--color-text-muted)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              border: "1.5px solid var(--color-primary)",
              background: "var(--color-primary-light, #f0fdfa)",
              display: "inline-block",
            }}
          />
          Còn trống
        </span>

        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              border: "1.5px solid #ea580c",
              background: "#f97316",
              display: "inline-block",
            }}
          />
          Đã chọn
        </span>

        {hasCurrentSlot && (
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                border: "1.5px dashed #0284c7",
                background: "#e0f2fe",
                display: "inline-block",
              }}
            />
            Lịch hiện tại
          </span>
        )}

        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              border: "1.5px solid #cbd5e1",
              background: "#e2e8f0",
              display: "inline-block",
            }}
          />
          Đã được đặt / không khả dụng
        </span>
      </div>

      {!hasAnySelectable && (
        <div
          className="alert-banner alert-warning"
          style={{ marginBottom: "1rem" }}
        >
          <Clock size={18} style={{ flexShrink: 0 }} />
          <span>Ngày này đã kín lịch</span>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: "0.75rem",
        }}
      >
        {evaluated.map(({ slot, visualState, label, selectable }) => {
          const isSelected = selectable && selectedSlotId === slot.id;
          const isHovered =
            selectable && !isSelected && hoveredSlotId === slot.id;

          let cardStyle: CSSProperties;
          if (isSelected) {
            cardStyle = {
              border: "1.5px solid #ea580c",
              background: "#f97316",
              color: "#ffffff",
              cursor: "pointer",
              transform: "none",
              boxShadow: "0 4px 12px rgba(249, 115, 22, 0.28)",
            };
          } else if (visualState === "CURRENT") {
            cardStyle = {
              border: "1.5px dashed #0284c7",
              background: "#e0f2fe",
              color: "#0369a1",
              cursor: "not-allowed",
            };
          } else if (visualState === "AVAILABLE") {
            cardStyle = {
              border: isHovered
                ? "1.5px solid var(--color-primary-dark, #0f766e)"
                : "1.5px solid var(--color-primary)",
              background: isHovered
                ? "#ccfbf1"
                : "var(--color-primary-light, #f0fdfa)",
              color: "var(--color-primary-dark, #0f766e)",
              cursor: "pointer",
              transform: isHovered ? "translateY(-2px)" : "none",
              boxShadow: isHovered
                ? "0 6px 14px rgba(13, 148, 136, 0.16)"
                : "none",
            };
          } else if (visualState === "BLOCKED") {
            cardStyle = {
              border: "1.5px solid #e2e8f0",
              background: "#f8fafc",
              color: "#94a3b8",
              cursor: "not-allowed",
            };
          } else {
            cardStyle = {
              border: "1.5px solid #cbd5e1",
              background: "#e2e8f0",
              color: "#64748b",
              cursor: "not-allowed",
            };
          }

          return (
            <button
              key={slot.id}
              type="button"
              disabled={!selectable}
              onClick={() => onSelectSlot(slot)}
              onMouseEnter={() => {
                if (selectable) setHoveredSlotId(slot.id);
              }}
              onMouseLeave={() => {
                setHoveredSlotId((prev) => (prev === slot.id ? null : prev));
              }}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                minHeight: 66,
                padding: "0.75rem 0.65rem",
                borderRadius: "var(--radius-md)",
                boxSizing: "border-box",
                transition:
                  "transform 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease, border-color 0.16s ease",
                textAlign: "center",
                ...cardStyle,
              }}
            >
              <span
                style={{
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  lineHeight: 1.25,
                }}
              >
                {slot.startTime?.slice(0, 5)} – {slot.endTime?.slice(0, 5)}
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  lineHeight: 1.2,
                  fontWeight:
                    isSelected || visualState === "CURRENT" ? 600 : 500,
                  opacity: isSelected ? 0.95 : 0.9,
                }}
              >
                {isSelected ? "Đã chọn" : label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
