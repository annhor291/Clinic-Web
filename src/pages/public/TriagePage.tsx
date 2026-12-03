import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, AlertCircle, ArrowLeft, Home, RotateCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { patientService, type PatientProfile } from "@/api/patientService";
import { triageService } from "@/api/triageService";
import { useToast } from "@/components/common/useToast";
import { extractApiError, getHomeRouteByRole } from "@/utils/apiError";
import { ProfileSelectorStep } from "@/components/triage/ProfileSelectorStep";
import { QuestionStep } from "@/components/triage/QuestionStep";
import { TriageResultStep } from "@/components/triage/TriageResultStep";
import type {
  TriageAnswersMap,
  TriageQuestionDto,
  TriageRequest,
  TriageResponse,
} from "@/types/triage";
import { APP_NAME_ACCENT, APP_NAME_LEAD } from "@/config/brand";

type TriagePhase =
  | "LOADING_PROFILES"
  | "SELECT_PROFILE"
  | "SURVEY"
  | "RESULT"
  | "INIT_ERROR";

export function TriagePage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const [phase, setPhase] = useState<TriagePhase>("LOADING_PROFILES");

  // Hồ sơ người dùng (nếu đã đăng nhập)
  const [myProfile, setMyProfile] = useState<PatientProfile | null>(null);
  const [relatives, setRelatives] = useState<PatientProfile[]>([]);
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null);
  const [hasAvailableProfiles, setHasAvailableProfiles] = useState(false);

  // State máy trạng thái Triage
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(
    null,
  );
  const [answers, setAnswers] = useState<TriageAnswersMap>({});
  const [questionHistory, setQuestionHistory] = useState<TriageQuestionDto[]>(
    [],
  );
  const [draftSelection, setDraftSelection] = useState<string[]>([]);
  const [resultResponse, setResultResponse] = useState<TriageResponse | null>(
    null,
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryPayload, setRetryPayload] = useState<TriageRequest | null>(null);

  const anonymousInitRef = useRef(false);

  const sendTriageStep = useCallback(
    async (payload: TriageRequest, options?: { resetHistory?: boolean }) => {
      setIsSubmitting(true);
      setErrorMessage(null);
      setRetryPayload(payload);

      try {
        const { data, fellBackToAnonymous } = await triageService.next(payload);

        if (fellBackToAnonymous) {
          setSelectedPatientId(null);
          toastRef.current.info(
            "Không thể dùng hồ sơ đã chọn, đã chuyển sang chế độ hỏi trực tiếp.",
          );
        }

        // Lưu lại bộ answers đã được server chấp nhận ở bước này
        setAnswers(payload.answers);
        setRetryPayload(null);

        if (data.status === "QUESTION" && data.question) {
          const nextQ = data.question;
          setQuestionHistory((prev) => {
            const base = options?.resetHistory ? [] : prev;
            if (base.some((q) => q.code === nextQ.code)) {
              return base.map((q) => (q.code === nextQ.code ? nextQ : q));
            }
            return [...base, nextQ];
          });
          setDraftSelection([]);
          setResultResponse(null);
          setPhase("SURVEY");
        } else {
          setResultResponse(data);
          setPhase("RESULT");
        }
      } catch (err) {
        const msg = extractApiError(
          err,
          "Không thể kết nối hệ thống gợi ý chuyên khoa. Vui lòng thử lại.",
        );
        setErrorMessage(msg);
        setQuestionHistory((prev) => {
          if (options?.resetHistory || prev.length === 0) {
            setPhase("INIT_ERROR");
          }
          return prev;
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [],
  );

  // Đợi AuthContext isLoading === false trước khi quyết định ẩn danh hay chọn hồ sơ
  useEffect(() => {
    if (authLoading) return;

    if (!token) {
      if (anonymousInitRef.current) return;
      anonymousInitRef.current = true;
      setSelectedPatientId(null);
      setHasAvailableProfiles(false);
      void sendTriageStep({ answers: {} }, { resetHistory: true });
      return;
    }

    let active = true;
    setPhase("LOADING_PROFILES");

    Promise.all([
      patientService.getMyProfile().catch((err) => ({ __err: err })),
      patientService.getManagedPatients().catch((err) => ({ __err: err })),
    ]).then(([meRes, relRes]) => {
      if (!active) return;

      const meErr = meRes && typeof meRes === "object" && "__err" in meRes;
      const relErr = relRes && typeof relRes === "object" && "__err" in relRes;

      const validMe =
        !meErr && meRes && (meRes as PatientProfile).id != null
          ? (meRes as PatientProfile)
          : null;
      const validRels =
        !relErr && Array.isArray(relRes) ? (relRes as PatientProfile[]) : [];

      setMyProfile(validMe);
      setRelatives(validRels);

      const hasAny = Boolean(validMe || validRels.length > 0);
      setHasAvailableProfiles(hasAny);

      if (meErr && relErr) {
        setProfileLoadError("Không thể tải danh sách hồ sơ của bạn lúc này.");
        setPhase("SELECT_PROFILE");
      } else if (hasAny) {
        setPhase("SELECT_PROFILE");
      } else {
        setSelectedPatientId(null);
        void sendTriageStep({ answers: {} }, { resetHistory: true });
      }
    });

    return () => {
      active = false;
    };
  }, [authLoading, token, sendTriageStep]);

  const handleStartWithProfile = (patientId: number | null) => {
    setSelectedPatientId(patientId);
    setAnswers({});
    setQuestionHistory([]);
    setDraftSelection([]);
    void sendTriageStep(
      {
        ...(patientId != null ? { patientId } : {}),
        answers: {},
      },
      { resetHistory: true },
    );
  };

  const handleNextQuestion = () => {
    const currentQ = questionHistory[questionHistory.length - 1];
    if (!currentQ || draftSelection.length === 0) return;

    const nextAnswers: TriageAnswersMap = {
      ...answers,
      [currentQ.code]: draftSelection,
    };

    void sendTriageStep({
      ...(selectedPatientId != null ? { patientId: selectedPatientId } : {}),
      answers: nextAnswers,
    });
  };

  const handleBackFromQuestion = () => {
    setErrorMessage(null);
    setRetryPayload(null);

    if (questionHistory.length > 1) {
      const currentQ = questionHistory[questionHistory.length - 1];
      const prevQ = questionHistory[questionHistory.length - 2];

      const restoredSelection = answers[prevQ.code] ?? [];
      const nextAnswers = { ...answers };
      delete nextAnswers[currentQ.code];
      delete nextAnswers[prevQ.code];

      setQuestionHistory((prev) => prev.slice(0, -1));
      setAnswers(nextAnswers);
      setDraftSelection(restoredSelection);
      return;
    }

    if (token && (hasAvailableProfiles || profileLoadError)) {
      setAnswers({});
      setQuestionHistory([]);
      setDraftSelection([]);
      setPhase("SELECT_PROFILE");
    } else {
      navigate("/");
    }
  };

  const handleBackFromResult = () => {
    if (questionHistory.length === 0) {
      handleRestart();
      return;
    }
    const lastQ = questionHistory[questionHistory.length - 1];
    const restoredSelection = answers[lastQ.code] ?? [];
    const nextAnswers = { ...answers };
    delete nextAnswers[lastQ.code];

    setAnswers(nextAnswers);
    setDraftSelection(restoredSelection);
    setResultResponse(null);
    setErrorMessage(null);
    setPhase("SURVEY");
  };

  const handleRestart = () => {
    setAnswers({});
    setQuestionHistory([]);
    setDraftSelection([]);
    setResultResponse(null);
    setErrorMessage(null);
    setRetryPayload(null);

    if (token && (hasAvailableProfiles || profileLoadError)) {
      setPhase("SELECT_PROFILE");
    } else {
      setSelectedPatientId(null);
      void sendTriageStep({ answers: {} }, { resetHistory: true });
    }
  };

  const handleRetry = () => {
    if (!retryPayload) return;
    void sendTriageStep(retryPayload, {
      resetHistory: questionHistory.length === 0,
    });
  };

  const currentQuestion =
    questionHistory.length > 0
      ? questionHistory[questionHistory.length - 1]
      : null;

  const firstQuestionBackLabel =
    questionHistory.length > 1
      ? "Quay lại"
      : token && (hasAvailableProfiles || profileLoadError)
        ? "Chọn lại hồ sơ"
        : "Thoát";

  const homeUrl = token && user ? getHomeRouteByRole(user.role) : "/";

  return (
    <div style={{ minHeight: "100vh", background: "var(--color-bg)" }}>
      {/* Focused Header */}
      <header
        style={{
          background: "var(--color-surface)",
          borderBottom: "1px solid var(--color-border)",
          padding: "0.9rem 1.5rem",
        }}
      >
        <div
          style={{
            maxWidth: 760,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link
            to="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.6rem",
              textDecoration: "none",
            }}
          >
            <span className="brand-icon">
              <Activity size={20} />
            </span>
            <span className="brand-name">
              {APP_NAME_LEAD} <span>{APP_NAME_ACCENT}</span>
            </span>
          </Link>

          <Link to={homeUrl} className="btn btn-ghost btn-sm">
            <Home size={16} /> {token ? "Về trang chính" : "Trang chủ"}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{
          maxWidth: 760,
          margin: "0 auto",
          padding: "2rem 1.25rem 4rem",
        }}
      >
        {(authLoading || phase === "LOADING_PROFILES") && (
          <div
            className="ui-card"
            style={{ textAlign: "center", padding: "3rem 1.5rem" }}
          >
            <div className="spinner" style={{ margin: "0 auto 1rem" }} />
            <p style={{ margin: 0, fontSize: "1rem" }}>
              Đang chuẩn bị công cụ gợi ý chuyên khoa...
            </p>
          </div>
        )}

        {!authLoading && phase === "INIT_ERROR" && (
          <div
            className="ui-card"
            style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}
          >
            <AlertCircle
              size={38}
              color="var(--color-danger)"
              style={{ marginBottom: 12 }}
            />
            <h3>Không thể tải câu hỏi</h3>
            <p style={{ maxWidth: 460, margin: "0.35rem auto 1.5rem" }}>
              {errorMessage || "Đã xảy ra lỗi kết nối đến hệ thống."}
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "0.75rem",
              }}
            >
              <Link to={homeUrl} className="btn btn-outline">
                <ArrowLeft size={16} /> Quay về
              </Link>
              <button
                type="button"
                className="btn btn-teal"
                disabled={isSubmitting}
                onClick={handleRetry}
              >
                <RotateCw size={16} />{" "}
                {isSubmitting ? "Đang thử lại..." : "Thử lại"}
              </button>
            </div>
          </div>
        )}

        {!authLoading && phase === "SELECT_PROFILE" && (
          <ProfileSelectorStep
            myProfile={myProfile}
            relatives={relatives}
            loadError={profileLoadError}
            isSubmitting={isSubmitting}
            onStart={handleStartWithProfile}
          />
        )}

        {!authLoading && phase === "SURVEY" && currentQuestion && (
          <QuestionStep
            questionNumber={questionHistory.length}
            question={currentQuestion}
            selectedCodes={draftSelection}
            isSubmitting={isSubmitting}
            backLabel={firstQuestionBackLabel}
            errorMessage={errorMessage}
            onChangeSelection={setDraftSelection}
            onNext={handleNextQuestion}
            onBack={handleBackFromQuestion}
            onRetry={handleRetry}
          />
        )}

        {!authLoading && phase === "RESULT" && resultResponse && (
          <TriageResultStep
            response={resultResponse}
            onBack={handleBackFromResult}
            onRestart={handleRestart}
          />
        )}
      </main>
    </div>
  );
}
