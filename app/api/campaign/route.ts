import { NextResponse } from "next/server";

interface AiCampaign {
  title: string;
  code: string;
  discount: string;
  target_segment: string;
  time_window: string;
  speaker_announcement: string;
  reason: string;
  expected_impact: string;
}

const CAMPAIGN_MECHANICS = [
  {
    style: "Giảm giá theo phần trăm (%) linh hoạt",
    hint: "Tạo ưu đãi giảm theo phần trăm (10%, 15%, 20% hoặc 25%, kèm mức giảm tối đa phù hợp giá trị đơn trung bình của quán) khi khách chuyển sang quét MoMo.",
  },
  {
    style: "Hoàn tiền trực tiếp về Ví MoMo (Cashback)",
    hint: "Tạo gói hoàn tiền hấp dẫn (15.000đ, 30.000đ, 50.000đ hoặc 100.000đ tùy quy mô hóa đơn) ngay khi Loa MoMo báo Ting Ting.",
  },
  {
    style: "Lì xì bí ẩn - Ting Ting Trúng Quà",
    hint: "Tạo chương trình minigame lạ mắt: thanh toán MoMo mở bao lì xì ngẫu nhiên từ 10.000đ đến 100.000đ hoặc quay số trúng quà trực tiếp tại quầy.",
  },
  {
    style: "Đặc quyền Khách VIP & Thẻ Tích Lượt Ẩn Danh",
    hint: "Dựa vào số lần quay lại từ Camera AI: tặng món/quà miễn phí, nâng cấp sản phẩm hoặc giảm sâu 20%-30% cho khách quen trả qua MoMo.",
  },
  {
    style: "Flash Sale Giờ Vàng Không Tiền Mặt",
    hint: "Ưu đãi chớp nhoáng trong 2 tiếng vàng: giảm sốc 25%-30%, đồng giá ưu đãi hoặc mua 1 tặng 1 phụ kiện/đồ uống kèm theo khi quét mã MoMo.",
  },
  {
    style: "Combo Đi Nhóm & Giới Thiệu Bạn Bè",
    hint: "Khuyến khích khách đi từ 2 người trở lên hoặc gộp hóa đơn: quét MoMo giảm ngay 20.000đ - 150.000đ hoặc tặng ngay 1 phần quà cho cả nhóm.",
  },
];

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Thiếu GEMINI_API_KEY trên máy chủ." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as {
      storeContext?: Record<string, unknown>;
      goal?: string;
    };

    const storeContext = body.storeContext ?? {};
    const goal =
      body.goal ||
      "Chuyển đổi khách tiền mặt sang MoMo và tăng tỷ lệ khách quen quay lại";

    const mechanic =
      CAMPAIGN_MECHANICS[Math.floor(Math.random() * CAMPAIGN_MECHANICS.length)];
    const randomTag = Math.floor(100 + Math.random() * 900);

    const prompt = `Bạn là chuyên gia tăng trưởng bán lẻ (Growth Marketing AI) tích hợp trên hệ thống Camera & Loa MoMo.
Hãy thiết kế MỘT chiến dịch khuyến mãi sáng tạo, thực tế và nổi bật dựa trên dữ liệu quán dưới đây:

Dữ liệu quán hiện tại (JSON):
${JSON.stringify(storeContext, null, 2)}

Mục tiêu: ${goal}
Hình thức BẮT BUỘC áp dụng lần này: ${mechanic.style}
Gợi ý triển khai: ${mechanic.hint}
Mã phiên sáng tạo: #${randomTag}

Quy tắc bắt buộc:
1. TUYỆT ĐỐI KHÔNG dùng mức giảm cố định nhàm chán "giảm 5.000đ" hay "giảm 5k". Hãy tính mức giảm/quà tặng tương xứng với doanh thu và giá trị đơn trung bình của quán.
2. Tên chiến dịch và nội dung ưu đãi phải thu hút, khác biệt, dễ áp dụng ngay tại quầy thu ngân.
3. Câu phát trên Loa MoMo (speaker_announcement) viết bằng tiếng Việt tự nhiên, ngắn gọn dưới 25 từ, thân thiện để đọc thành tiếng.
4. Trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm chữ thừa, không markdown) gồm đúng 8 trường sau:
{
  "title": "Tên chiến dịch ấn tượng",
  "code": "MÃ_NGẮN_IN_HOA",
  "discount": "Mô tả ngắn gọn mức giảm hoặc quà tặng",
  "target_segment": "Nhóm khách hàng mục tiêu dựa trên số liệu quán",
  "time_window": "Khung giờ áp dụng cụ thể",
  "speaker_announcement": "Câu mời ngắn gọn phát trên Loa MoMo",
  "reason": "1-2 câu giải thích vì sao chọn chiến dịch này từ dữ liệu Camera & đối soát",
  "expected_impact": "Tác động dự kiến cụ thể bằng con số %"
}`;

    const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
    let lastError = "";

    for (const model of models) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 1.0,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!res.ok) {
        lastError = `Model ${model} lỗi HTTP ${res.status}`;
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!rawText) {
        lastError = `Model ${model} trả về nội dung trống`;
        continue;
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as Partial<AiCampaign>;
      if (parsed.title && parsed.code && parsed.discount) {
        return NextResponse.json({ campaign: parsed });
      }
    }

    return NextResponse.json(
      { error: lastError || "AI không trả về đúng định dạng chiến dịch." },
      { status: 502 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Lỗi máy chủ khi tạo chiến dịch AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}