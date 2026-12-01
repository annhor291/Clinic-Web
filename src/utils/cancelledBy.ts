// Ánh xạ enum CancelledBy của BE (PATIENT | DOCTOR | ADMIN | RECEPTIONIST) sang tiếng Việt.
// BE đặt cancelledByClinic = false khi bệnh nhân tự hủy hoặc admin/lễ tân hủy hộ
// theo yêu cầu bệnh nhân; = true khi phía phòng khám chủ động hủy.
export function getCancelledByLabel(
  cancelledBy?: string | null,
  cancelledByClinic?: boolean | null,
): string {
  const value = (cancelledBy || "").trim().toUpperCase();
  switch (value) {
    case "PATIENT":
      return "Bệnh nhân";
    case "ADMIN":
    case "RECEPTIONIST":
      return cancelledByClinic === false
        ? "Phòng khám (theo yêu cầu của bệnh nhân)"
        : "Phòng khám";
    case "DOCTOR":
      return "Phòng khám";
    case "":
      // Dữ liệu cũ không có cancelledBy: dựa vào cờ cancelledByClinic
      return cancelledByClinic ? "Phòng khám" : "Bệnh nhân";
    default:
      return "Khác";
  }
}
