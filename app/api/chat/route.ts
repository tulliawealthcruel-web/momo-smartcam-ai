import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Chưa tìm thấy GEMINI_API_KEY trong file .env.local" },
        { status: 500 }
      );
    }

    const { message, storeContext, history } = await req.json();
    const ai = new GoogleGenAI({ apiKey });

    const systemPrompt = `Bạn là Trợ lý AI Thông minh tích hợp trên hệ thống Camera AI + Loa MoMo dành cho chủ quán / doanh nghiệp nhỏ tại Việt Nam.
Nhiệm vụ của bạn:
1. Phân tích số liệu thực tế từ Camera (lượt khách, khách mới/cũ, thời gian đứng quầy) và Loa MoMo (tỷ lệ thanh toán MoMo vs Tiền mặt).
2. Luôn trích dẫn con số cụ thể từ dữ liệu quán hiện tại để trả lời thuyết phục.
3. Đưa ra hành động cụ thể giúp chủ quán tăng doanh thu, chăm sóc khách thân thiết (ẩn danh theo mã KH_xxx để bảo vệ quyền riêng tư) và khuyến khích khách trả tiền mặt chuyển sang quét mã MoMo.
4. Trả lời bằng tiếng Việt ngắn gọn, súc tích, dùng gạch đầu dòng rõ ràng (khoảng 100-180 từ).

DỮ LIỆU QUÁN HIỆN TẠI (REALTIME):
${JSON.stringify(storeContext, null, 2)}`;

    const chatHistoryText = (history || [])
      .slice(-6)
      .map(
        (m: { role: string; text: string }) =>
          `${m.role === "user" ? "Chủ quán" : "Trợ lý MoMo"}: ${m.text}`
      )
      .join("\n");

    const fullPrompt = chatHistoryText
      ? `Lịch sử trò chuyện gần đây:\n${chatHistoryText}\n\nCâu hỏi mới của chủ quán: ${message}`
      : message;

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
      contents: fullPrompt,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    return NextResponse.json({
      reply: response.text || "Xin lỗi, tôi chưa thể phân tích dữ liệu lúc này.",
    });
  } catch (error: unknown) {
    console.error("Gemini API Error:", error);
    const msg = error instanceof Error ? error.message : "Lỗi kết nối AI";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}