import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  Stethoscope,
} from "lucide-react";
import { patientService, type DoctorItem } from "@/api/patientService";
import { BookingSteps } from "@/components/booking/BookingSteps";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { extractApiError } from "@/utils/apiError";
import { formatDoctorName } from "@/utils/doctorName";
import { DoctorCard } from "@/components/booking/DoctorCard";
import { PageContainer, PageHeader } from "@/components/layout/PageLayout";
import { matchesSearch, normalizeSearchText } from "@/utils/searchText";
import { DATE_SEARCH_HINT, parseDateQuery } from "@/utils/dateQuery";

function formatDoctorDisplayName(doc: DoctorItem): string {
  return formatDoctorName(doc.fullName, doc.title);
}

export function AllDoctorsListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlKeyword = searchParams.get("q") || "";
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  // Từ khóa ban đầu lấy từ ô tìm kiếm trên cùng (/doctors/all?q=...)
  const [keyword, setKeyword] = useState(urlKeyword);

  useEffect(() => {
    setKeyword(urlKeyword);
  }, [urlKeyword]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorItem | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);

    patientService
      .getDoctors({ active: true })
      .then((list) => {
        if (active) setDoctors(list);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(extractApiError(err, "Không thể tải danh sách bác sĩ."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = normalizeSearchText(keyword);
    if (!q) return doctors;
    return doctors.filter((doc) =>
      matchesSearch(q, doc.fullName, doc.specialtyName),
    );
  }, [doctors, keyword]);

  return (
    <PageContainer>
      <PageHeader
        backTo="/app"
        eyebrow="Đặt lịch khám trực tuyến"
        title="Tất cả bác sĩ"
        description="Chọn bác sĩ bạn mong muốn để xem lịch trống và đặt lịch khám"
      />

      <BookingSteps currentStep={1} />

      <div className="ui-card" style={{ marginBottom: "1.5rem" }}>
        <div style={{ position: "relative" }}>
          <Search
            size={18}
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-text-muted)",
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 42 }}
            placeholder="Tìm kiếm theo tên bác sĩ hoặc chuyên khoa..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      </div>

      {errorMsg && <div className="alert-banner alert-danger">{errorMsg}</div>}

      {loading ? (
        <div className="grid-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="ui-card">
              <div
                className="skeleton-line"
                style={{ width: "65%", height: 20, marginBottom: 10 }}
              />
              <div
                className="skeleton-line"
                style={{ width: "45%", marginBottom: 16 }}
              />
              <div className="skeleton-line" style={{ height: 36 }} />
            </div>
          ))}
        </div>
      ) : filteredDoctors.length === 0 ? (
        <div className="ui-card state-box">
          <Stethoscope size={36} />
          <h3>Không tìm thấy bác sĩ phù hợp</h3>
          {parseDateQuery(keyword) ? (
            <p>{DATE_SEARCH_HINT}</p>
          ) : (
            <p>Thử nhập từ khoá khác hoặc đặt lại bộ lọc tìm kiếm.</p>
          )}
          {keyword && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setKeyword("")}
            >
              Xoá từ khoá
            </button>
          )}
        </div>
      ) : (
        <div className="info-card-grid-3">
          {filteredDoctors.map((doc) => (
            <DoctorCard
              key={doc.id}
              doctor={doc}
              displayName={formatDoctorDisplayName(doc)}
              onViewDetail={() =>
                navigate(`/doctors/${doc.id}/detail`, {
                  state: {
                    backTo: "/doctors/all",
                    backLabel: "Quay lại tất cả bác sĩ",
                  },
                })
              }
              onBook={() => setSelectedDoctor(doc)}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(selectedDoctor)}
        variant="primary"
        headerTone="primary"
        title="Xác nhận đặt lịch khám"
        description={
          selectedDoctor
            ? `Bạn muốn đặt lịch khám bệnh với ${formatDoctorDisplayName(selectedDoctor)} thuộc ${selectedDoctor.specialtyName || "Chuyên khoa"} đúng chứ?`
            : ""
        }
        cancelText="Bỏ qua"
        confirmText="Xác nhận"
        onConfirm={() => {
          if (!selectedDoctor) return;
          const targetId = selectedDoctor.id;
          setSelectedDoctor(null);
          navigate(`/doctors/${targetId}`, {
            state: {
              backTo: "/doctors/all",
              backLabel: "Quay lại tất cả bác sĩ",
            },
          });
        }}
        onClose={() => setSelectedDoctor(null)}
      />
    </PageContainer>
  );
}
