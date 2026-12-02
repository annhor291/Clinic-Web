import { useEffect, useState } from "react";
import { patientService, type RelativeItem } from "@/api/patientService";
import { extractApiError } from "@/utils/apiError";

// BE không cho vai trò PATIENT gọi GET /patients/{id}, nên lấy danh sách người thân
// của tài khoản (GET /patients/managed) rồi tìm theo id. Id không có trong danh sách
// (không tồn tại hoặc không thuộc tài khoản) → relative = null, notFound = true.
export function useRelativeById(id?: string) {
  const [relative, setRelative] = useState<RelativeItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    setNotFound(false);
    setRelative(null);

    const numericId = Number(id);
    if (!id || !Number.isInteger(numericId) || numericId <= 0) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    patientService
      .getRelatives()
      .then((list) => {
        if (!active) return;
        const found = list.find((r) => Number(r.id) === numericId) || null;
        setRelative(found);
        setNotFound(!found);
      })
      .catch((err) => {
        if (active)
          setErrorMsg(
            extractApiError(err, "Không thể tải hồ sơ người thân."),
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return { relative, loading, errorMsg, notFound };
}
