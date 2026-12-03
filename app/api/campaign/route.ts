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

interface TimeBucket {
  label?: string;
  momo?: number;
  cash?: number;
}

interface StoreContext {
  tong_luot_khach_camera?: number;
  so_giao_dich_momo_loa?: number;
  ty_le_momo_phan_tram?: number;
  so_giao_dich_tien_mat_doi_soat?: number;
  ty_le_tien_mat_phan_tram?: number;
  luot_khach_quen_quay_lai?: number;
  tong_doanh_thu_vnd?: number;
  phan_bo_khung_gio?: TimeBucket[];
}

const CAMPAIGN_MECHANICS = [
  {
    style: "Giảm giá theo phần trăm (%) linh hoạt",
    hint: "Giảm 10%, 15%, 20% hoặc 25% (có mức giảm tối đa phù hợp giá trị đơn trung bình) khi khách chuyển sang quét MoMo.",
  },
  {
    style: "Hoàn tiền trực tiếp về Ví MoMo (Cashback)",
    hint: "Hoàn ngay 15.000đ, 30.000đ, 50.000đ hoặc 100.000đ tùy quy mô hóa đơn khi Loa MoMo báo Ting Ting.",
  },
  {
    style: "Lì xì bí ẩn - Ting Ting Trúng Quà",
    hint: "Minigame tại quầy: quét MoMo mở lì xì ngẫu nhiên từ 10.000đ đến 100.000đ hoặc vòng quay trúng quà.",
  },
  {
    style: "Đặc quyền Khách VIP & Tích Lượt Ẩn Danh",
    hint: "Tặng món/quà miễn phí, nâng size hoặc giảm sâu 20%-30% cho khách quen quay lại trả qua MoMo.",
  },
  {
    style: "Flash Sale Giờ Vàng Không Tiền Mặt",
    hint: "Ưu đãi chớp nhoáng 2 tiếng vàng: giảm sốc 25%-30% hoặc mua 1 tặng 1 đồ uống/phụ kiện khi quét MoMo.",
  },
  {
    style: "Combo Đi Nhóm & Gộp Hóa Đơn",
    hint: "Đi từ 2 người trở lên quét MoMo giảm ngay 25.000đ - 150.000đ hoặc tặng 1 phần quà cho cả nhóm.",
  },
];

let fallbackCursor = Math.floor(Math.random() * 6);

function buildSmartFallback(ctx: StoreContext): AiCampaign {
  const totalVisitors = Math.max(1, Number(ctx.tong_luot_khach_camera || 8));
  const cashRate = Number(ctx.ty_le_tien_mat_phan_tram ?? 60);
  const totalRev = Number(ctx.tong_doanh_thu_vnd || 400000);
  const avgOrder = Math.max(30000, Math.round(totalRev / totalVisitors));

  const buckets = Array.isArray(ctx.phan_bo_khung_gio)
    ? ctx.phan_bo_khung_gio
    : [];
  const peakBucket =
    buckets.reduce<TimeBucket | null>((best, item) => {
      if (!best) return item;
      return (item.cash || 0) > (best.cash || 0) ? item : best;
    }, null) || { label: "Trưa (11h–13h)" };
  const peakLabel = peakBucket.label || "Trưa (11h–13h)";

  const cashback = Math.min(
    100000,
    Math.max(15000, Math.round((avgOrder * 0.2) / 5000) * 5000)
  );
  const groupDiscount = Math.min(
    150000,
    Math.max(25000, Math.round((avgOrder * 0.35) / 5000) * 5000)
  );
  const tag = Math.floor(10 + Math.random() * 89);

  const templates: AiCampaign[] = [
    {
      title: "Quét MoMo Giờ Vàng - Giảm Ngay 15%",
      code: `MOMO15_${tag}`,
      discount: `Giảm 15% (tối đa ${(cashback * 2).toLocaleString("vi-VN")}đ)`,
      target_segment: `Khách trả tiền mặt (${cashRate}% tổng đơn)`,
      time_window: peakLabel,
      speaker_announcement:
        "Quét mã Mô Mô ngay bây giờ để được giảm 15 phần trăm hóa đơn cực nhanh nhé quý khách!",
      reason: `Khung giờ ${peakLabel} có tỷ lệ tiền mặt cao (${cashRate}%). Mức giảm 15% đủ hấp dẫn để khách đổi thói quen ngay tại quầy.`,
      expected_impact:
        "Chuyển đổi 30%–40% đơn tiền mặt sang MoMo trong khung giờ cao điểm",
    },
    {
      title: "Ting Ting Hoàn Tiền Thẳng Về Ví",
      code: `HOAN${Math.round(cashback / 1000)}K`,
      discount: `Hoàn tiền ${cashback.toLocaleString("vi-VN")}đ về Ví MoMo`,
      target_segment: "Khách có hóa đơn từ mức trung bình trở lên",
      time_window: "Cả ngày hôm nay",
      speaker_announcement: `Thanh toán Mô Mô hôm nay được hoàn ngay ${Math.round(
        cashback / 1000
      )} nghìn đồng về ví, nhanh tay quét mã nhé!`,
      reason: `Giá trị đơn trung bình đạt ${avgOrder.toLocaleString(
        "vi-VN"
      )}đ, ưu đãi hoàn tiền trực tiếp kích thích khách quét QR thay vì rút tiền lẻ.`,
      expected_impact:
        "Tăng 28% số giao dịch MoMo và giảm thời gian thối tiền tại quầy",
    },
    {
      title: "Lì Xì Bí Ẩn - Ting Ting Trúng Quà",
      code: `LIXI${tag}`,
      discount: "Mở bao lì xì ngẫu nhiên 10.000đ – 100.000đ",
      target_segment: "Khách mới & khách lần đầu quét MoMo tại quán",
      time_window: peakLabel,
      speaker_announcement:
        "Quét Mô Mô nhận ngay lượt mở bao lì xì bí ẩn trị giá lên đến 100 nghìn đồng tại quầy!",
      reason: `Tạo yếu tố bất ngờ ngay khi Loa MoMo phát tiếng Ting Ting, giúp ${cashRate}% nhóm khách tiền mặt hào hứng thử quét mã.`,
      expected_impact:
        "Tăng 35% tỷ lệ khách mới chuyển sang thanh toán không tiền mặt",
    },
    {
      title: "Đặc Quyền Khách VIP Ẩn Danh",
      code: `VIP25_${tag}`,
      discount: "Giảm sâu 25% hoặc tặng 1 phần quà miễn phí",
      target_segment: "Khách quen ghé từ lần thứ 3 trở lên",
      time_window: "Áp dụng mọi khung giờ",
      speaker_announcement:
        "Cảm ơn khách quen đã quay lại! Quét Mô Mô hôm nay để nhận ngay ưu đãi giảm 25 phần trăm đặc biệt.",
      reason:
        "Camera AI nhận diện nhóm khách quen quay lại đều đặn; thưởng ưu đãi sâu giúp khóa chặt lòng trung thành và tăng tần suất ghé quán.",
      expected_impact: "Tăng 40% tỷ lệ khách quen quay lại trong tuần tới",
    },
    {
      title: "Flash Sale 2 Tiếng Không Tiền Mặt",
      code: `FLASH20_${tag}`,
      discount: "Giảm sốc 20% + Mua 1 Tặng 1 món kèm",
      target_segment: `Toàn bộ khách ghé khung ${peakLabel}`,
      time_window: peakLabel,
      speaker_announcement:
        "Giờ vàng không tiền mặt! Quét mã Mô Mô nhận ngay ưu đãi giảm 20 phần trăm và quà tặng kèm.",
      reason: `Tập trung đẩy mạnh doanh số trong khung ${peakLabel} đồng thời giải phóng hàng chờ tại quầy thu ngân.`,
      expected_impact:
        "Tăng 25% doanh thu giờ cao điểm và rút ngắn 40% thời gian đứng quầy",
    },
    {
      title: "Combo Đi Nhóm - Quét Chung Giảm Sâu",
      code: `NHOM${Math.round(groupDiscount / 1000)}K`,
      discount: `Giảm thẳng ${groupDiscount.toLocaleString("vi-VN")}đ cho hóa đơn nhóm`,
      target_segment: "Nhóm khách đi từ 2 người hoặc gộp đơn",
      time_window: "Trưa & Tối (11h–21h)",
      speaker_announcement: `Đi nhóm quét Mô Mô được giảm ngay ${Math.round(
        groupDiscount / 1000
      )} nghìn đồng trên tổng hóa đơn, mời cả nhóm cùng quét mã!`,
      reason: `Khuyến khích khách gộp hóa đơn lớn qua MoMo giúp kéo giá trị đơn trung bình vượt mức ${avgOrder.toLocaleString(
        "vi-VN"
      )}đ.`,
      expected_impact:
        "Tăng 22% giá trị đơn hàng trung bình và đẩy mạnh tỷ lệ MoMo",
    },
  ];

  const chosen = templates[fallbackCursor % templates.length];
  fallbackCursor += 1;
  return chosen;
}

async function discoverFlashModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    return (data.models || [])
      .filter(
        (m) =>
          m.name?.toLowerCase().includes("flash") &&
          m.supportedGenerationMethods?.includes("generateContent")
      )
      .map((m) => (m.name || "").replace(/^models\//, ""))
      .filter(Boolean)
      .slice(0, 3);
  } catch {
    return [];
  }
}

async function tryGenerateWithModel(
  model: string,
  apiKey: string,
  prompt: string
): Promise<AiCampaign | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(6500),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 1.0,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) return null;

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawText) return null;

    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as Partial<AiCampaign>;
    if (
      parsed.title &&
      parsed.code &&
      parsed.discount &&
      parsed.target_segment &&
      parsed.time_window &&
      parsed.speaker_announcement &&
      parsed.reason &&
      parsed.expected_impact
    ) {
      return parsed as AiCampaign;
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let storeContext: StoreContext = {};
  try {
    const body = (await request.json()) as {
      storeContext?: StoreContext;
      goal?: string;
    };

    storeContext = body.storeContext ?? {};
    const goal =
      body.goal ||
      "Chuyển đổi khách tiền mặt sang MoMo và tăng tỷ lệ khách quen quay lại";

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        campaign: buildSmartFallback(storeContext),
      });
    }

    const mechanic =
      CAMPAIGN_MECHANICS[Math.floor(Math.random() * CAMPAIGN_MECHANICS.length)];
    const randomTag = Math.floor(100 + Math.random() * 900);

    const prompt = `Bạn là chuyên gia tăng trưởng bán lẻ tích hợp trên hệ thống Camera & Loa MoMo.
Hãy thiết kế MỘT chiến dịch khuyến mãi sáng tạo, thực tế và nổi bật dựa trên dữ liệu quán dưới đây:

Dữ liệu quán hiện tại (JSON):
${JSON.stringify(storeContext, null, 2)}

Mục tiêu: ${goal}
Hình thức BẮT BUỘC áp dụng lần này: ${mechanic.style}
Gợi ý triển khai: ${mechanic.hint}
Mã phiên sáng tạo: #${randomTag}

Quy tắc bắt buộc:
1. TUYỆT ĐỐI KHÔNG dùng mức giảm cố định nhàm chán "giảm 5.000đ" hay "giảm 5k". Hãy tính mức giảm hoặc quà tặng tương xứng với doanh thu và giá trị đơn trung bình của quán.
2. Tên chiến dịch và nội dung ưu đãi phải thu hút, khác biệt, dễ áp dụng ngay tại quầy thu ngân.
3. Câu phát trên Loa MoMo (speaker_announcement) viết bằng tiếng Việt tự nhiên, ngắn gọn dưới 25 từ.
4. Trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm chữ thừa, không markdown) gồm đúng 8 trường:
{
  "title": "Tên chiến dịch ấn tượng",
  "code": "MA_NGAN_IN_HOA",
  "discount": "Mô tả ngắn gọn mức giảm hoặc quà tặng",
  "target_segment": "Nhóm khách hàng mục tiêu dựa trên số liệu quán",
  "time_window": "Khung giờ áp dụng cụ thể",
  "speaker_announcement": "Câu mời ngắn gọn phát trên Loa MoMo",
  "reason": "1-2 câu giải thích vì sao chọn chiến dịch này từ dữ liệu Camera & đối soát",
  "expected_impact": "Tác động dự kiến cụ thể bằng con số %"
}`;

    const initialModels = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];
    for (const model of initialModels) {
      const result = await tryGenerateWithModel(model, apiKey, prompt);
      if (result) {
        return NextResponse.json({ campaign: result });
      }
    }

    const discovered = await discoverFlashModels(apiKey);
    for (const model of discovered) {
      if (initialModels.includes(model)) continue;
      const result = await tryGenerateWithModel(model, apiKey, prompt);
      if (result) {
        return NextResponse.json({ campaign: result });
      }
    }

    return NextResponse.json({
      campaign: buildSmartFallback(storeContext),
    });
  } catch {
    return NextResponse.json({
      campaign: buildSmartFallback(storeContext),
    });
  }
}