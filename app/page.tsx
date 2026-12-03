"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Volume2,
  VolumeX,
  Users,
  Wallet,
  Banknote,
  Sparkles,
  Send,
  ShieldCheck,
  UserPlus,
  UserCheck,
  Clock,
  Loader2,
  Code2,
  Camera,
  CameraOff,
  Ticket,
  Megaphone,
  CheckCircle2,
  BarChart3,
  Radio,
  RotateCcw,
} from "lucide-react";

type PaymentMethod = "momo" | "cash";

interface CameraEvent {
  id: string;
  visitor_id: string;
  timestamp: string;
  is_returning: boolean;
  dwell_seconds: number;
  payment_method: PaymentMethod;
  amount: number;
}

interface CustomerProfile {
  visitor_id: string;
  visits: number;
  last_seen: string;
  avg_dwell: number;
  momo_count: number;
  cash_count: number;
  total_spent: number;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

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

const INITIAL_EVENTS: CameraEvent[] = [
  {
    id: "ev-1",
    visitor_id: "KH_001",
    timestamp: "2026-12-02 08:15",
    is_returning: true,
    dwell_seconds: 22,
    payment_method: "momo",
    amount: 45000,
  },
  {
    id: "ev-2",
    visitor_id: "KH_004",
    timestamp: "2026-12-02 09:30",
    is_returning: false,
    dwell_seconds: 35,
    payment_method: "cash",
    amount: 60000,
  },
  {
    id: "ev-3",
    visitor_id: "KH_002",
    timestamp: "2026-12-02 11:20",
    is_returning: true,
    dwell_seconds: 19,
    payment_method: "cash",
    amount: 55000,
  },
  {
    id: "ev-4",
    visitor_id: "KH_005",
    timestamp: "2026-12-02 11:45",
    is_returning: false,
    dwell_seconds: 28,
    payment_method: "cash",
    amount: 40000,
  },
  {
    id: "ev-5",
    visitor_id: "KH_001",
    timestamp: "2026-12-02 12:10",
    is_returning: true,
    dwell_seconds: 16,
    payment_method: "momo",
    amount: 75000,
  },
  {
    id: "ev-6",
    visitor_id: "KH_003",
    timestamp: "2026-12-02 14:05",
    is_returning: true,
    dwell_seconds: 24,
    payment_method: "cash",
    amount: 50000,
  },
  {
    id: "ev-7",
    visitor_id: "KH_006",
    timestamp: "2026-12-02 15:30",
    is_returning: false,
    dwell_seconds: 31,
    payment_method: "momo",
    amount: 35000,
  },
  {
    id: "ev-8",
    visitor_id: "KH_002",
    timestamp: "2026-12-02 19:10",
    is_returning: true,
    dwell_seconds: 20,
    payment_method: "cash",
    amount: 65000,
  },
];

const QUICK_PROMPTS = [
  "Tóm tắt tình hình bán hàng hôm nay",
  "Đề xuất cách kéo khách tiền mặt sang MoMo",
  "Gợi ý ưu đãi giữ chân khách quen VIP",
  "Phân tích khung giờ cao điểm hôm nay",
];

function formatVND(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}

function getCurrentTimestamp() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function getHourFromTimestamp(ts: string): number {
  const match = ts.match(/\b(\d{1,2}):\d{2}/);
  if (!match) return 12;
  return parseInt(match[1], 10);
}

function playTingTingSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(
        0.22,
        ctx.currentTime + startOffset + 0.02
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration);
    };

    playTone(1046.5, 0, 0.28);
    playTone(1318.5, 0.14, 0.42);
  } catch {
    // Bỏ qua nếu trình duyệt chặn audio tự động
  }
}

function speakMoMo(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();

    const naturalText = text
      .replace(/momo/gi, "Mô Mô")
      .replace(/KH_(\d+)/gi, "khách hàng $1")
      .replace(/\bQR\b/gi, "quy rờ")
      .replace(/\bVIP\b/gi, "víp");

    const utterance = new SpeechSynthesisUtterance(naturalText);
    utterance.lang = "vi-VN";
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const viVoices = voices.filter((v) => v.lang.toLowerCase().includes("vi"));
    const bestVoice =
      viVoices.find(
        (v) =>
          v.name.includes("Google") ||
          v.name.includes("Natural") ||
          v.name.includes("HoaiMy")
      ) || viVoices[0];

    if (bestVoice) utterance.voice = bestVoice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Bỏ qua nếu thiết bị không hỗ trợ đọc giọng nói
  }
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ text, isUser }: { text: string; isUser: boolean }) {
  if (isUser) {
    return <span className="whitespace-pre-line">{text}</span>;
  }

  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        if (/^(\*{3,}|-{3,})$/.test(trimmed)) {
          return <hr key={i} className="my-2 border-slate-200" />;
        }

        if (/^#{1,3}\s+/.test(trimmed)) {
          const heading = trimmed.replace(/^#{1,3}\s+/, "");
          return (
            <p key={i} className="pt-1 font-bold text-[#A50064]">
              {renderInlineMarkdown(heading)}
            </p>
          );
        }

        if (/^[\*\-•]\s+/.test(trimmed)) {
          const content = trimmed.replace(/^[\*\-•]\s+/, "");
          return (
            <div key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D82D8B]" />
              <span className="flex-1">{renderInlineMarkdown(content)}</span>
            </div>
          );
        }

        const numbered = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numbered) {
          return (
            <div key={i} className="flex items-start gap-1.5">
              <span className="shrink-0 font-semibold text-[#A50064]">
                {numbered[1]}
              </span>
              <span className="flex-1">{renderInlineMarkdown(numbered[2])}</span>
            </div>
          );
        }

        return <p key={i}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

function SmartCamLogo() {
  return (
    <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A50064] via-[#C81D77] to-[#E6399B] text-white shadow-md shadow-pink-200">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className="h-7 w-7"
        aria-hidden="true"
      >
        <rect
          x="5"
          y="9"
          width="20"
          height="18"
          rx="5"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <circle cx="15" cy="18" r="4.2" fill="currentColor" />
        <circle cx="15" cy="18" r="1.8" fill="#A50064" />
        <path
          d="M27.5 13.5C29.3 15.2 29.3 20.8 27.5 22.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M30.5 10.5C33.3 13.5 33.3 22.5 30.5 25.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
      </svg>
    </div>
  );
}

export default function HomePage() {
  const [events, setEvents] = useState<CameraEvent[]>(INITIAL_EVENTS);
  const [lastNotification, setLastNotification] = useState<string | null>(null);
  const [showJsonLog, setShowJsonLog] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [apiConnectedCount, setApiConnectedCount] = useState(0);

  const [campaign, setCampaign] = useState<AiCampaign | null>(null);
  const [isGeneratingCampaign, setIsGeneratingCampaign] = useState(false);
  const [campaignActivated, setCampaignActivated] = useState(false);
  const [campaignError, setCampaignError] = useState<string | null>(null);

  const [webcamOn, setWebcamOn] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Chào chủ quán! Tôi là **Trợ lý AI** tích hợp trên **Camera & Loa MoMo**. Tôi đang theo dõi trực tiếp lượt khách, tỷ lệ **Tiền mặt / MoMo** và nhóm khách quen. Bạn muốn tôi phân tích điều gì?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const seenApiEventIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const announceEvent = useCallback(
    (ev: CameraEvent) => {
      if (!soundEnabled) return;
      playTingTingSound();
      if (ev.payment_method === "momo") {
        const text = `Đã nhận ${ev.amount.toLocaleString(
          "vi-VN"
        )} đồng qua MoMo. ${
          ev.is_returning
            ? `Chào mừng khách quen ${ev.visitor_id.replace("_", " ")} quay lại.`
            : "Cảm ơn quý khách."
        }`;
        setTimeout(() => speakMoMo(text), 420);
      } else {
        const text = `Camera phát hiện ${
          ev.is_returning ? "khách quen" : "khách mới"
        } thanh toán tiền mặt ${ev.amount.toLocaleString("vi-VN")} đồng.`;
        setTimeout(() => speakMoMo(text), 420);
      }
    },
    [soundEnabled]
  );

  useEffect(() => {
    let mounted = true;
    const pollCameraApi = async () => {
      try {
        const res = await fetch("/api/camera", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const incoming: CameraEvent[] = data.events || [];
        if (!mounted || incoming.length === 0) return;

        const brandNew = incoming.filter(
          (ev) => !seenApiEventIds.current.has(ev.id)
        );

        if (brandNew.length > 0) {
          brandNew.forEach((ev) => seenApiEventIds.current.add(ev.id));
          setEvents((prev) => [...brandNew, ...prev]);
          setApiConnectedCount((c) => c + brandNew.length);

          const latest = brandNew[0];
          setLastNotification(
            `[API Camera Python] Nhận dữ liệu thật từ ${latest.visitor_id} (${
              latest.is_returning ? "Khách quen" : "Khách mới"
            }, đứng quầy ${latest.dwell_seconds}s)`
          );
          announceEvent(latest);
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời
      }
    };

    const timer = setInterval(pollCameraApi, 2500);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [announceEvent]);

  const toggleWebcam = async () => {
    if (webcamOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setWebcamOn(false);
      setWebcamError(null);
      return;
    }

    try {
      setWebcamError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 360 },
        audio: false,
      });
      streamRef.current = stream;
      setWebcamOn(true);
    } catch {
      setWebcamError(
        "Không thể mở webcam. Hãy cấp quyền Camera cho trình duyệt hoặc kiểm tra thiết bị."
      );
    }
  };

  useEffect(() => {
    if (webcamOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [webcamOn]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const totalVisitors = events.length;
  const momoCount = events.filter((e) => e.payment_method === "momo").length;
  const cashCount = events.filter((e) => e.payment_method === "cash").length;
  const momoRate = totalVisitors
    ? Math.round((momoCount / totalVisitors) * 100)
    : 0;
  const cashRate = totalVisitors ? 100 - momoRate : 0;
  const returningCount = events.filter((e) => e.is_returning).length;
  const totalRevenue = events.reduce((sum, e) => sum + e.amount, 0);
  const avgDwell = totalVisitors
    ? Math.round(
        events.reduce((sum, e) => sum + e.dwell_seconds, 0) / totalVisitors
      )
    : 0;

  const timeBuckets = [
    { label: "Sáng (8h–10h)", momo: 0, cash: 0 },
    { label: "Trưa (11h–13h)", momo: 0, cash: 0 },
    { label: "Chiều (14h–17h)", momo: 0, cash: 0 },
    { label: "Tối (18h–22h)", momo: 0, cash: 0 },
  ];

  events.forEach((ev) => {
    const h = getHourFromTimestamp(ev.timestamp);
    const idx = h < 11 ? 0 : h < 14 ? 1 : h < 18 ? 2 : 3;
    if (ev.payment_method === "momo") timeBuckets[idx].momo += 1;
    else timeBuckets[idx].cash += 1;
  });

  const maxBucketTotal = Math.max(
    1,
    ...timeBuckets.map((b) => b.momo + b.cash)
  );

  const customerMap = new Map<string, CustomerProfile>();
  events.forEach((ev) => {
    const existing = customerMap.get(ev.visitor_id);
    if (!existing) {
      customerMap.set(ev.visitor_id, {
        visitor_id: ev.visitor_id,
        visits: ev.is_returning ? 2 : 1,
        last_seen: ev.timestamp,
        avg_dwell: ev.dwell_seconds,
        momo_count: ev.payment_method === "momo" ? 1 : 0,
        cash_count: ev.payment_method === "cash" ? 1 : 0,
        total_spent: ev.amount,
      });
    } else {
      customerMap.set(ev.visitor_id, {
        ...existing,
        visits: existing.visits + 1,
        last_seen: ev.timestamp,
        avg_dwell: Math.round((existing.avg_dwell + ev.dwell_seconds) / 2),
        momo_count:
          existing.momo_count + (ev.payment_method === "momo" ? 1 : 0),
        cash_count: existing.cash_count + (ev.payment_method === "cash" ? 1 : 0),
        total_spent: existing.total_spent + ev.amount,
      });
    }
  });
  const customers = Array.from(customerMap.values()).sort(
    (a, b) => b.visits - a.visits
  );

  const buildStoreContext = () => ({
    tong_luot_khach_camera: totalVisitors,
    so_giao_dich_momo_loa: momoCount,
    ty_le_momo_phan_tram: momoRate,
    so_giao_dich_tien_mat_doi_soat: cashCount,
    ty_le_tien_mat_phan_tram: cashRate,
    luot_khach_quen_quay_lai: returningCount,
    tong_doanh_thu_vnd: totalRevenue,
    thoi_gian_dung_quay_trung_binh_giay: avgDwell,
    phan_bo_khung_gio: timeBuckets,
    top_khach_hang_an_danh: customers.slice(0, 6),
    giao_dich_gan_nhat: events.slice(0, 5),
  });

  const handleResetCustomers = async () => {
    try {
      await fetch("/api/camera", { method: "DELETE" });
    } catch {
      // Bỏ qua nếu server bận
    }
    seenApiEventIds.current.clear();
    setEvents([]);
    setApiConnectedCount(0);
    setLastNotification("Đã xóa dữ liệu cũ và làm mới danh sách khách hàng.");
  };

  const simulateEvent = (
    type: "returning_momo" | "new_cash" | "returning_cash"
  ) => {
    const timestamp = getCurrentTimestamp();
const r = Math.random();
 const amount =
   r < 0.5
     ? (Math.floor(Math.random() * 100) + 1) * 1000
     : r < 0.85
     ? (Math.floor(Math.random() * 900) + 101) * 1000
     : (Math.floor(Math.random() * 9000) + 1001) * 1000;    const dwell = Math.floor(Math.random() * 20) + 15;

    let visitor_id = "KH_001";
    let is_returning = true;
    let payment_method: PaymentMethod = "momo";

    if (type === "new_cash") {
      const nextNum = customerMap.size + 1;
      visitor_id = `KH_${String(nextNum).padStart(3, "0")}`;
      is_returning = false;
      payment_method = "cash";
    } else if (type === "returning_cash") {
      const pool = ["KH_002", "KH_003"];
      visitor_id = pool[Math.floor(Math.random() * pool.length)];
      is_returning = true;
      payment_method = "cash";
    } else {
      const pool = ["KH_001", "KH_002", "KH_006"];
      visitor_id = pool[Math.floor(Math.random() * pool.length)];
      is_returning = true;
      payment_method = "momo";
    }

    const newEvent: CameraEvent = {
      id: `ev-${Date.now()}`,
      visitor_id,
      timestamp,
      is_returning,
      dwell_seconds: dwell,
      payment_method,
      amount,
    };

    setEvents((prev) => [newEvent, ...prev]);
    announceEvent(newEvent);

    if (payment_method === "momo") {
      setLastNotification(
        `Loa MoMo Ting Ting: Đã nhận ${formatVND(amount)} từ ${visitor_id} (${
          is_returning ? "Khách quen" : "Khách mới"
        })`
      );
    } else {
      setLastNotification(
        `Camera AI: Phát hiện ${visitor_id} đứng quầy ${dwell}s (không có tín hiệu Loa -> Đối soát Tiền mặt ${formatVND(
          amount
        )})`
      );
    }
  };

  const generateAiCampaign = async () => {
    if (isGeneratingCampaign) return;
    setIsGeneratingCampaign(true);
    setCampaignError(null);
    setCampaignActivated(false);

    try {
      const res = await fetch("/api/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeContext: buildStoreContext(),
          goal: "Chuyển đổi khách trả tiền mặt ở khung giờ cao điểm sang quét mã MoMo và giữ chân khách quen",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tạo được chiến dịch");
      setCampaign(data.campaign);
    } catch (err) {
      setCampaignError(
        err instanceof Error ? err.message : "Lỗi gọi AI Campaign Agent"
      );
    } finally {
      setIsGeneratingCampaign(false);
    }
  };

  const activateCampaignOnSpeaker = () => {
    if (!campaign) return;
    setCampaignActivated(true);
    setLastNotification(
      `Đã kích hoạt chiến dịch ${campaign.code} lên Loa MoMo tại quầy!`
    );
    if (soundEnabled) {
      playTingTingSound();
      setTimeout(() => speakMoMo(campaign.speaker_announcement), 420);
    }
  };

  const sendMessage = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || isLoading) return;

    const updatedMessages: ChatMessage[] = [
      ...messages,
      { role: "user", text: textToSend },
    ];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          storeContext: buildStoreContext(),
          history: messages,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Lỗi không xác định từ máy chủ");
      }

      setMessages((prev) => [...prev, { role: "assistant", text: data.reply }]);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Không thể gọi AI";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Lỗi kết nối Trợ lý AI: ${errMsg}.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8FB] text-slate-900">
      {/* Hộp thông báo nổi Realtime */}
      {lastNotification && (
        <div className="fixed right-5 top-20 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-pink-300 bg-white p-4 shadow-xl shadow-pink-200/60">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A50064] text-white">
            <Volume2 className="h-5 w-5 animate-bounce" />
          </div>
          <div className="flex-1 text-xs">
            <p className="font-bold text-[#A50064]">Thông báo Realtime</p>
            <p className="mt-0.5 text-slate-700">{lastNotification}</p>
          </div>
          <button
            onClick={() => setLastNotification(null)}
            className="text-xs font-bold text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-pink-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <SmartCamLogo />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                  MoMo <span className="text-[#A50064]">SmartCam</span>
                </h1>
                <span className="rounded-md bg-pink-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A50064]">
                  Agentic AI
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Loa MoMo tích hợp Camera AI • Quản lý Khách quen & Đối soát Tiền mặt
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                soundEnabled
                  ? "bg-pink-50 text-[#A50064] ring-pink-200 hover:bg-pink-100"
                  : "bg-slate-100 text-slate-500 ring-slate-200 hover:bg-slate-200"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {soundEnabled ? "Loa MoMo: Bật" : "Loa MoMo: Tắt"}
            </button>

            <button
              onClick={toggleWebcam}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                webcamOn
                  ? "bg-emerald-600 text-white ring-emerald-600 hover:bg-emerald-700"
                  : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {webcamOn ? (
                <CameraOff className="h-3.5 w-3.5" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              {webcamOn ? "Tắt Camera Live" : "Bật Camera Live"}
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Ẩn danh Vector ID
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              <Radio className="h-3.5 w-3.5 animate-pulse text-[#D82D8B]" />
              API Camera: {apiConnectedCount > 0 ? `${apiConnectedCount} gói` : "Đang nghe"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Khung Camera Live dự phòng */}
        {(webcamOn || webcamError) && (
          <section className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-white shadow-md">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-black md:w-80">
                {webcamOn ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="relative h-32 w-32 rounded-xl border-2 border-[#FF4DB8] shadow-[0_0_20px_rgba(255,77,184,0.45)]">
                        <span className="absolute -top-6 left-0 rounded bg-[#A50064] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          KH_LIVE • 98% • Tracking
                        </span>
                      </div>
                    </div>
                    <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-red-600/90 px-2 py-0.5 text-[10px] font-bold">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                      LIVE CAM
                    </span>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-red-300">
                    {webcamError}
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-pink-500/20 px-2 py-0.5 text-[11px] font-semibold text-pink-300">
                    Chế độ Camera Tại Quầy
                  </span>
                  <span className="text-xs text-slate-400">
                    Không lưu ảnh gốc • Chỉ trích xuất mã định danh ẩn danh
                  </span>
                </div>
                <h2 className="text-base font-bold">
                  Giám sát luồng khách trực tiếp gắn trên Loa MoMo
                </h2>
                <p className="text-xs leading-relaxed text-slate-300">
                  Khi khách đứng trước quầy trên 3 giây, hệ thống ghi nhận 1 lượt giao dịch. Bạn có thể bấm nút bên dưới để chốt ngay lượt khách đang đứng trước ống kính vào bảng đối soát.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => simulateEvent("returning_momo")}
                    className="rounded-xl bg-[#D82D8B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#b81f74]"
                  >
                    Chốt khách này thanh toán MoMo
                  </button>
                  <button
                    onClick={() => simulateEvent("new_cash")}
                    className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
                  >
                    Chốt khách này trả Tiền mặt
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Thanh giả lập chế độ Demo */}
        <section className="rounded-2xl bg-gradient-to-r from-[#8E0056] via-[#A50064] to-[#D82D8B] p-4 text-white shadow-md shadow-pink-100">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <Volume2 className="h-4 w-4" />
                Chế độ Demo Tương tác (Giả lập Camera AI + Loa MoMo phát tiếng thật)
              </div>
              <p className="mt-0.5 text-xs text-pink-100">
                Bấm mô phỏng khách đứng trước quầy để nghe Loa MoMo đọc và xem số liệu tự động cập nhật.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => simulateEvent("returning_momo")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#A50064] shadow-sm transition hover:bg-pink-50 active:scale-95"
              >
                <UserCheck className="h-4 w-4" />
                + Khách quen & Loa MoMo
              </button>
              <button
                onClick={() => simulateEvent("new_cash")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/25 active:scale-95"
              >
                <UserPlus className="h-4 w-4" />
                + Khách mới (Tiền mặt)
              </button>
              <button
                onClick={() => simulateEvent("returning_cash")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/25 active:scale-95"
              >
                <Banknote className="h-4 w-4" />
                + Khách quen (Tiền mặt)
              </button>
            </div>
          </div>

          {lastNotification && (
            <div className="mt-3 rounded-xl bg-black/20 px-3 py-2 text-xs text-pink-50">
              {lastNotification}
            </div>
          )}
        </section>

        {/* 4 thẻ KPI */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Tổng lượt khách (Camera)</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {totalVisitors} lượt
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Doanh thu ước tính:{" "}
              <span className="font-semibold text-slate-700">
                {formatVND(totalRevenue)}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-pink-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-[#A50064]">
              <span className="text-xs font-medium">Thanh toán MoMo (Loa)</span>
              <Wallet className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[#A50064]">
              {momoCount} lượt{" "}
              <span className="text-sm font-semibold">({momoRate}%)</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Khớp tín hiệu Loa Ting Ting
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-amber-700">
              <span className="text-xs font-medium">Tiền mặt (Đối soát AI)</span>
              <Banknote className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-amber-700">
              {cashCount} lượt{" "}
              <span className="text-sm font-semibold">({cashRate}%)</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Công thức: Camera - Loa MoMo
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Khách quen quay lại</span>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">
              {returningCount}/{totalVisitors} lượt
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Đứng quầy trung bình:{" "}
              <span className="font-semibold text-slate-700">
                {avgDwell} giây
              </span>
            </p>
          </div>
        </section>

        {/* Bố cục 2 cột */}
        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Cột trái */}
          <div className="space-y-6 lg:col-span-7">
            {/* AI Agent tự tạo chiến dịch Voucher */}
            <div className="rounded-2xl border border-pink-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-50 text-[#A50064]">
                    <Ticket className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      AI Agent Hành động: Tự thiết kế Chiến dịch Voucher
                    </h2>
                    <p className="text-xs text-slate-500">
                      Tự động đọc tỷ lệ Tiền mặt & khung giờ để tạo ưu đãi phát ngay trên Loa MoMo
                    </p>
                  </div>
                </div>

                <button
                  onClick={generateAiCampaign}
                  disabled={isGeneratingCampaign}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#A50064] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#8c0055] disabled:opacity-60"
                >
                  {isGeneratingCampaign ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {isGeneratingCampaign
                    ? "AI đang thiết kế..."
                    : campaign
                    ? "Tạo chiến dịch khác"
                    : "AI Tạo Chiến Dịch"}
                </button>
              </div>

              {campaignError && (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {campaignError}
                </p>
              )}

              {campaign && (
                <div className="mt-4 rounded-2xl border border-dashed border-pink-300 bg-gradient-to-br from-pink-50/70 to-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-[#A50064] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                        MÃ: {campaign.code}
                      </span>
                      <h3 className="mt-1.5 text-sm font-extrabold text-slate-900">
                        {campaign.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#A50064]">
                        {campaign.discount} • Khung giờ: {campaign.time_window}
                      </p>
                    </div>

                    <button
                      onClick={activateCampaignOnSpeaker}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                        campaignActivated
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-900 text-white hover:bg-slate-800"
                      }`}
                    >
                      {campaignActivated ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Megaphone className="h-4 w-4" />
                      )}
                      {campaignActivated
                        ? "Đã phát Loa tại quầy"
                        : "Kích hoạt & Phát Loa MoMo"}
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-pink-100">
                      <span className="font-semibold text-slate-900">
                        Đối tượng mục tiêu:
                      </span>{" "}
                      {campaign.target_segment}
                    </div>
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-pink-100">
                      <span className="font-semibold text-slate-900">
                        Tác động dự kiến:
                      </span>{" "}
                      {campaign.expected_impact}
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Phân tích từ AI:
                    </span>{" "}
                    {campaign.reason}
                  </p>

                  <div className="mt-2.5 rounded-xl bg-pink-100/60 px-3 py-2 text-xs text-[#8E0056]">
                    <span className="font-semibold">Câu phát trên Loa MoMo:</span>{" "}
                    &ldquo;{campaign.speaker_announcement}&rdquo;
                  </div>
                </div>
              )}
            </div>

            {/* Biểu đồ khung giờ cao điểm */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#A50064]" />
                  <h2 className="text-sm font-bold text-slate-800">
                    Phân bố Thanh toán theo Khung giờ (MoMo vs Tiền mặt)
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-medium">
                  <span className="flex items-center gap-1 text-[#A50064]">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#D82D8B]" />
                    MoMo
                  </span>
                  <span className="flex items-center gap-1 text-amber-700">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                    Tiền mặt
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 pt-2">
                {timeBuckets.map((bucket) => {
                  const total = bucket.momo + bucket.cash;
                  const momoHeight = Math.round(
                    (bucket.momo / maxBucketTotal) * 100
                  );
                  const cashHeight = Math.round(
                    (bucket.cash / maxBucketTotal) * 100
                  );

                  return (
                    <div
                      key={bucket.label}
                      className="flex flex-col items-center"
                    >
                      <span className="mb-1.5 text-[11px] font-bold text-slate-700">
                        {total} đơn
                      </span>
                      <div className="flex h-28 w-full max-w-[68px] items-end justify-center gap-1.5 rounded-xl bg-slate-50 px-2 pb-2 pt-3">
                        <div
                          title={`MoMo: ${bucket.momo} đơn`}
                          className="w-4 rounded-t-md bg-gradient-to-t from-[#A50064] to-[#E6399B] transition-all duration-500"
                          style={{
                            height: `${
                              bucket.momo > 0 ? Math.max(18, momoHeight) : 4
                            }%`,
                            opacity: bucket.momo > 0 ? 1 : 0.2,
                          }}
                        />
                        <div
                          title={`Tiền mặt: ${bucket.cash} đơn`}
                          className="w-4 rounded-t-md bg-amber-400 transition-all duration-500"
                          style={{
                            height: `${
                              bucket.cash > 0 ? Math.max(18, cashHeight) : 4
                            }%`,
                            opacity: bucket.cash > 0 ? 1 : 0.2,
                          }}
                        />
                      </div>
                      <span className="mt-2 text-center text-[11px] font-medium text-slate-600">
                        {bucket.label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {bucket.momo}M / {bucket.cash}TM
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="bg-gradient-to-r from-[#A50064] to-[#D82D8B] transition-all duration-500"
                    style={{ width: `${momoRate}%` }}
                  />
                  <div
                    className="bg-amber-400 transition-all duration-500"
                    style={{ width: `${cashRate}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs font-semibold">
                  <span className="text-[#A50064]">
                    Tổng MoMo: {momoRate}% ({momoCount} đơn)
                  </span>
                  <span className="text-amber-700">
                    Tổng Tiền mặt: {cashRate}% ({cashCount} đơn)
                  </span>
                </div>
              </div>
            </div>

            {/* Bảng Khách hàng thân thiết */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    Quản lý Khách hàng Thân thiết (Ẩn danh)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Theo dõi hành vi mua hàng qua mã nhận diện từ Camera AI
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={handleResetCustomers}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset bảng
                  </button>
                  <button
                    onClick={() => setShowJsonLog((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    {showJsonLog ? "Ẩn JSON" : "Xem JSON Camera"}
                  </button>
                </div>
              </div>

              {showJsonLog && events[0] && (
                <pre className="mb-4 overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-emerald-400">
                  {JSON.stringify(
                    {
                      visitor_id: events[0].visitor_id,
                      timestamp: events[0].timestamp,
                      is_returning: events[0].is_returning,
                      dwell_seconds: events[0].dwell_seconds,
                    },
                    null,
                    2
                  )}
                </pre>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="pb-2.5 font-semibold">Mã khách</th>
                      <th className="pb-2.5 font-semibold">Số lần ghé</th>
                      <th className="pb-2.5 font-semibold">Đứng quầy TB</th>
                      <th className="pb-2.5 font-semibold">Tổng thanh toán</th>
                      <th className="pb-2.5 font-semibold">Thói quen trả</th>
                      <th className="pb-2.5 font-semibold">Phân loại AI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-8 text-center text-xs text-slate-400"
                        >
                          Danh sách đang trống. Đang chờ Camera AI gửi dữ liệu hoặc bấm nút giả lập phía trên.
                        </td>
                      </tr>
                    ) : (
                      customers.map((c) => {
                        const prefersCash = c.cash_count > c.momo_count;
                        const isVip = c.visits >= 3;
                        return (
                          <tr key={c.visitor_id} className="hover:bg-pink-50/30">
                            <td className="py-3 font-mono font-semibold text-slate-800">
                              {c.visitor_id}
                            </td>
                            <td className="py-3 font-semibold">{c.visits} lần</td>
                            <td className="py-3 text-slate-600">{c.avg_dwell}s</td>
                            <td className="py-3 font-semibold text-slate-900">
                              {formatVND(c.total_spent)}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 font-medium ${
                                  prefersCash
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-pink-50 text-[#A50064]"
                                }`}
                              >
                                {prefersCash ? "Hay trả tiền mặt" : "Ưa chuộng MoMo"}
                              </span>
                            </td>
                            <td className="py-3">
                              {isVip ? (
                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                                  Khách VIP
                                </span>
                              ) : c.visits === 2 ? (
                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700">
                                  Tiềm năng
                                </span>
                              ) : (
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                                  Khách mới
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Cột phải: Khung Chat Trợ lý AI */}
          <div className="flex h-[640px] flex-col rounded-2xl border border-pink-200 bg-white shadow-sm lg:sticky lg:top-20 lg:col-span-5">
            <div className="flex items-center gap-2.5 rounded-t-2xl border-b border-pink-100 bg-gradient-to-r from-pink-50 to-white px-4 py-3.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#A50064] to-[#D82D8B] text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Trợ lý Kinh doanh AI
                </h2>
                <p className="text-xs text-slate-500">
                  Phân tích số liệu Realtime & gợi ý hành động cho chủ quán
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#A50064] text-white shadow-sm"
                        : "border border-slate-100 bg-slate-50 text-slate-700"
                    }`}
                  >
                    <FormattedMessage
                      text={msg.text}
                      isUser={msg.role === "user"}
                    />
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#A50064]" />
                  Trợ lý AI đang phân tích dữ liệu quán...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="border-t border-slate-100 bg-slate-50/50 px-3 pt-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    disabled={isLoading}
                    onClick={() => sendMessage(q)}
                    className="rounded-full border border-pink-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#A50064] transition hover:bg-pink-50 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2 rounded-b-2xl bg-slate-50/50 p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Hỏi Trợ lý AI về doanh thu, khách quen..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#A50064]"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A50064] text-white transition hover:bg-[#8c0055] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}