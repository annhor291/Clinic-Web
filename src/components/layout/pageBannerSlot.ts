import { createContext } from "react";

// Vị trí (DOM) của banner tiêu đề trong MainLayout: ngay dưới thanh trên cùng,
// trải hết bề rộng vùng nội dung chính. PageHeader render vào đây qua portal.
export const PageBannerSlotContext = createContext<HTMLElement | null>(null);
