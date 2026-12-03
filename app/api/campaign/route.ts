import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "campaign api ready" });
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Chưa tìm thấy GEMINI_API_KEY trong file .env.local" },
        { status: 500 }
      );
    }

    const { storeContext, goal } = await req.json();
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Bạn là AI Agent Marketing tích hợp trên hệ thống Camera AI + Loa MoMo cho chủ quán nhỏ tại Việt Nam.
Dựa trên dữ liệu thực tế dưới đây, hãy tự thiết kế ĐÚNG 1 chiến dịch Voucher hành động ngay tại quầy để đạt mục tiêu: "${
      goal || "Chuyển đổi khách trả tiền mặt sang quét mã MoMo và giữ chân khách quen"
    }".

DỮ LIỆU QUÁN HIỆN TẠI:
${JSON.stringify(storeContext, null, 2)}

Trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm giải thích ngoài JSON) theo đúng cấu trúc sau:
{
  "title": "Tên chiến dịch ngắn gọn, thu hút (tối đa 8 từ)",
  "code": "MÃ VOUCHER VIẾT HOA LIỀN KHÔNG DẤU (VD: MOMO5K)",
  "discount": "Mức ưu đãi cụ thể (VD: Giảm 5.000đ cho đơn từ 40.000đ)",
  "target_segment": "Nhóm khách mục tiêu, có trích dẫn mã KH_xxx cụ thể từ dữ liệu",
  "time_window": "Khung giờ áp dụng hiệu quả nhất (VD: 11:00 - 13:30)",
  "speaker_announcement": "Câu thông báo ngắn gọn tự nhiên (1-2 câu) để Loa MoMo phát trực tiếp khi khách đứng trước quầy",
  "reason": "Lý do AI đề xuất, trích dẫn đúng con số tỷ lệ tiền mặt/MoMo hiện tại",
  "expected_impact": "Tác động dự kiến ngắn gọn (VD: Tăng tỷ lệ thanh toán MoMo thêm 15-20%)"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const rawText = (response.text || "{}")
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const campaign = JSON.parse(rawText);

    return NextResponse.json({ campaign });
  } catch (error: unknown) {
    console.error("Campaign API Error:", error);
    const msg =
      error instanceof Error ? error.message : "Không thể tạo chiến dịch AI";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}