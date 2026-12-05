import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  GitCompare,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  patientLinkService,
  type PatientLinkDecisionStatus,
  type PatientLinkItem,
  type PatientLinkStatus,
  type LinkedPatientProfile,
} from "@/api/patientLinkService";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ListSearch } from "@/components/common/ListSearch";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import { useToast } from "@/components/common/useToast";
import { extractApiError } from "@/utils/apiError";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";

// Các trường dùng để tìm một cặp hồ sơ (cả hồ sơ A và B)
function linkSearchFields(item: PatientLinkItem): (string | number | null | undefined)[] {
  const fields: (string | number | null | undefined)[] = [item.id, `#${item.id}`];
  for (const p of [item.patientA, item.patientB]) {
    if (!p) continue;
    fields.push(
      p.fullName,
      p.phone,
      p.identityNumber,
      p.identityCard,
      p.cccd,
      p.email,
      p.contactEmail,
      p.id,
    );
  }
  return fields;
}

const TABS: Array<{ key: PatientLinkStatus; label: string }> = [
  { key: "SUSPECTED", label: "Chờ xử lý" },
  { key: "CONFIRMED_SAME", label: "Cùng một người" },
  { key: "DISMISSED", label: "Không phải cùng người" },
];

function normalizeComparableValue(value?: string | null): string {
  if (!value) return "";
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function areValuesEqual(a?: string | null, b?: string | null): boolean {
  const normA = normalizeComparableValue(a);
  const normB = normalizeComparableValue(b);
  if (!normA || !normB) return false;
  return normA === normB;
}

function formatGender(gender?: string | null): string {
  const g = (gender || "").trim().toUpperCase();
  if (g === "MALE") return "Nam";
  if (g === "FEMALE") return "Nữ";
  if (g === "OTHER") return "Khác";
  return gender ? "Khác" : "—";
}

function formatProfileType(p?: LinkedPatientProfile): string {
  if (!p) return "—";
  const rel = (p.relationshipLabel || p.relationship || "").trim();
  if (p.isManaged) {
    return rel ? `Người thân (${rel})` : "Người thân";
  }
  return rel ? `Chính chủ (${rel})` : "Chính chủ";
}

function getIdentityValue(p?: LinkedPatientProfile): string {
  if (!p) return "";
  return (p.identityNumber || p.identityCard || p.cccd || "").trim();
}

function getEmailValue(p?: LinkedPatientProfile): string {
  if (!p) return "";
  return (p.email || p.contactEmail || "").trim();
}

function formatDateValue(dob?: string | null): string {
  if (!dob) return "";
  return dob.slice(0, 10).trim();
}

interface ComparisonFieldRow {
  label: string;
  valA: string;
  valB: string;
  isSame: boolean;
}

function buildComparisonRows(
  patientA?: LinkedPatientProfile,
  patientB?: LinkedPatientProfile,
): ComparisonFieldRow[] {
  const dobA = formatDateValue(patientA?.dateOfBirth);
  const dobB = formatDateValue(patientB?.dateOfBirth);

  const idA = getIdentityValue(patientA);
  const idB = getIdentityValue(patientB);

  const emailA = getEmailValue(patientA);
  const emailB = getEmailValue(patientB);

  const typeA = formatProfileType(patientA);
  const typeB = formatProfileType(patientB);

  return [
    {
      label: "Họ tên",
      valA: (patientA?.fullName || "").trim() || "—",
      valB: (patientB?.fullName || "").trim() || "—",
      isSame: areValuesEqual(patientA?.fullName, patientB?.fullName),
    },
    {
      label: "Ngày sinh",
      valA: dobA || "—",
      valB: dobB || "—",
      isSame: areValuesEqual(dobA, dobB),
    },
    {
      label: "Giới tính",
      valA: formatGender(patientA?.gender),
      valB: formatGender(patientB?.gender),
      isSame: areValuesEqual(patientA?.gender, patientB?.gender),
    },
    {
      label: "SĐT",
      valA: (patientA?.phone || "").trim() || "—",
      valB: (patientB?.phone || "").trim() || "—",
      isSame: areValuesEqual(patientA?.phone, patientB?.phone),
    },
    {
      label: "CCCD",
      valA: idA || "—",
      valB: idB || "—",
      isSame: areValuesEqual(idA, idB),
    },
    {
      label: "Địa chỉ",
      valA: (patientA?.address || "").trim() || "—",
      valB: (patientB?.address || "").trim() || "—",
      isSame: areValuesEqual(patientA?.address, patientB?.address),
    },
    {
      label: "Loại hồ sơ",
      valA: typeA,
      valB: typeB,
      isSame: areValuesEqual(typeA, typeB),
    },
    {
      label: "Email",
      valA: emailA || "—",
      valB: emailB || "—",
      isSame: areValuesEqual(emailA, emailB),
    },
  ];
}

export function StaffPatientLinksPage() {
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<PatientLinkStatus>("SUSPECTED");
  const [links, setLinks] = useState<PatientLinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // API trả ĐỦ danh sách theo trạng thái (không phân trang) => lọc phía FE (bỏ dấu)
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const searchQuery = normalizeSearchText(debouncedSearch);
  const visibleLinks = searchQuery
    ? links.filter((item) => matchesSearch(searchQuery, ...linkSearchFields(item)))
    : links;

  const [pendingDecision, setPendingDecision] = useState<{
    link: PatientLinkItem;
    decision: PatientLinkDecisionStatus;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await patientLinkService.getPatientLinks(activeTab);
      setLinks(list);
    } catch (err) {
      setErrorMsg(
        extractApiError(err, "Không thể tải danh sách hồ sơ nghi trùng."),
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  const handleConfirmDecision = async () => {
    if (!pendingDecision) return;
    setSubmitting(true);
    try {
      await patientLinkService.resolvePatientLink(
        pendingDecision.link.id,
        pendingDecision.decision,
      );
      setLinks((prev) =>
        prev.filter((item) => item.id !== pendingDecision.link.id),
      );
      toast.success(
        pendingDecision.decision === "CONFIRMED_SAME"
          ? "Đã xác nhận hai hồ sơ là cùng một người."
          : "Đã xác nhận hai hồ sơ không phải cùng một người.",
      );
      setPendingDecision(null);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật trạng thái liên kết hồ sơ."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderProfileColumn = (
    title: string,
    profile: LinkedPatientProfile,
    rows: ComparisonFieldRow[],
    side: "A" | "B",
  ) => {
    return (
      <div
        style={{
          flex: 1,
          minWidth: 260,
          padding: "0.9rem 1rem",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border)",
          background: "var(--color-surface)",
        }}
      >
        <div
          style={{
            fontWeight: 800,
            fontSize: "0.92rem",
            color: "var(--color-primary-dark)",
            marginBottom: "0.65rem",
            paddingBottom: "0.35rem",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          {title}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.45rem",
          }}
        >
          {rows.map((row) => {
            const val = side === "A" ? row.valA : row.valB;
            return (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "0.65rem",
                  padding: "0.35rem 0.55rem",
                  borderRadius: "var(--radius-sm)",
                  background: row.isSame ? "#fef9c3" : "transparent",
                  border: row.isSame
                    ? "1px solid #facc15"
                    : "1px solid transparent",
                  fontSize: "0.86rem",
                }}
              >
                <span
                  style={{
                    color: "var(--color-text-muted)",
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {row.label}:
                </span>
                <span
                  style={{
                    fontWeight: row.isSame ? 700 : 500,
                    color: row.isSame ? "#854d0e" : "var(--color-text)",
                    textAlign: "right",
                    wordBreak: "break-word",
                  }}
                >
                  {val}
                </span>
              </div>
            );
          })}
        </div>

        {(profile?.guardianFullName || profile?.guardianPhone) && (
          <div
            style={{
              marginTop: "0.65rem",
              paddingTop: "0.55rem",
              borderTop: "1px dashed var(--color-border)",
              fontSize: "0.8rem",
              color: "var(--color-text-muted)",
            }}
          >
            Người giám hộ: <strong>{profile.guardianFullName || "—"}</strong>
            {profile.guardianPhone ? ` (${profile.guardianPhone})` : ""}
          </div>
        )}
      </div>
    );
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Kiểm soát dữ liệu bệnh nhân"
        title="Hồ sơ nghi trùng"
        description="Đối chiếu các cặp hồ sơ bệnh nhân có dấu hiệu trùng lặp để xử lý"
        actions={
          <>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => void loadLinks()}
            >
              <RefreshCw size={15} /> Làm mới
            </button>
          </>
        }
      />

      {/* 3 Tab trạng thái */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          marginBottom: "1rem",
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              className={`btn btn-sm ${isActive ? "btn-teal" : "btn-outline"}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "SUSPECTED" && (
        <div
          className="alert-banner alert-info"
          style={{ marginBottom: "1rem", fontSize: "0.85rem" }}
        >
          Cùng một người: hệ thống tiếp tục chặn đặt lịch trùng/sát giờ giữa hai
          hồ sơ. Không phải cùng người: bỏ chặn.
        </div>
      )}

      <div className="ui-card" style={{ marginBottom: "1rem" }}>
        <ListSearch
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo họ tên, SĐT, CCCD hoặc email của một trong hai hồ sơ..."
          label="Tìm cặp hồ sơ nghi trùng"
          query={debouncedSearch}
          resultCount={loading || errorMsg ? null : visibleLinks.length}
        />
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div
          style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "40%", height: 22, marginBottom: 12 }}
              />
              <div className="skeleton-line" style={{ width: "90%" }} />
            </div>
          ))}
        </div>
      ) : links.length === 0 ? (
        <div className="ui-card state-box">
          <GitCompare size={36} />
          <h3>Không có liên kết hồ sơ nào trong mục này</h3>
          <p>Chọn tab khác hoặc bấm Làm mới để kiểm tra lại.</p>
        </div>
      ) : visibleLinks.length === 0 ? (
        <div className="ui-card state-box">
          <GitCompare size={36} />
          <h3>Không có kết quả cho “{debouncedSearch.trim()}”</h3>
          <p>Thử họ tên, số điện thoại hoặc CCCD khác.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {visibleLinks.map((item) => {
            const rows = buildComparisonRows(item.patientA, item.patientB);

            return (
              <div key={item.id} className="ui-card">
                {/* Lý do nghi trùng phía trên thẻ */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    marginBottom: "0.85rem",
                    paddingBottom: "0.65rem",
                    borderBottom: "1px solid var(--color-border)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <AlertCircle size={17} color="var(--color-primary-dark)" />
                    <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                      Lý do: {item.reason || "Nghi ngờ trùng hồ sơ"}
                    </span>
                  </div>

                  <span className="mono-code">#{item.id}</span>
                </div>

                {/* Hai cột cạnh nhau: Hồ sơ A & Hồ sơ B */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.85rem",
                  }}
                >
                  {renderProfileColumn("Hồ sơ A", item.patientA, rows, "A")}
                  {renderProfileColumn("Hồ sơ B", item.patientB, rows, "B")}
                </div>

                {/* Hành động ở tab Chờ xử lý */}
                {activeTab === "SUSPECTED" && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      gap: "0.6rem",
                      flexWrap: "wrap",
                      marginTop: "0.95rem",
                      paddingTop: "0.75rem",
                      borderTop: "1px solid var(--color-border)",
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setPendingDecision({
                          link: item,
                          decision: "DISMISSED",
                        })
                      }
                    >
                      <XCircle size={15} /> Không phải cùng người
                    </button>
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      onClick={() =>
                        setPendingDecision({
                          link: item,
                          decision: "CONFIRMED_SAME",
                        })
                      }
                    >
                      <CheckCircle2 size={15} /> Cùng một người
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDecision)}
        variant={
          pendingDecision?.decision === "CONFIRMED_SAME" ? "primary" : "danger"
        }
        title={
          pendingDecision?.decision === "CONFIRMED_SAME"
            ? "Xác nhận cùng một người"
            : "Xác nhận không phải cùng người"
        }
        description={
          pendingDecision?.decision === "CONFIRMED_SAME"
            ? `Xác nhận "${pendingDecision.link.patientA?.fullName || "Hồ sơ A"}" và "${pendingDecision.link.patientB?.fullName || "Hồ sơ B"}" là cùng một người? Hệ thống sẽ tiếp tục chặn đặt lịch trùng/sát giờ giữa hai hồ sơ.`
            : `Xác nhận "${pendingDecision?.link.patientA?.fullName || "Hồ sơ A"}" và "${pendingDecision?.link.patientB?.fullName || "Hồ sơ B"}" không phải cùng một người và bỏ chặn?`
        }
        confirmText={
          pendingDecision?.decision === "CONFIRMED_SAME"
            ? "Cùng một người"
            : "Không phải cùng người"
        }
        loading={submitting}
        onConfirm={() => void handleConfirmDecision()}
        onClose={() => setPendingDecision(null)}
      />
    </PageContainer>
  );
}
