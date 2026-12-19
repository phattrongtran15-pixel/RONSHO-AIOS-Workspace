export type DiscAxis = "D" | "I" | "S" | "C";

export interface DiscScores {
  D: number;
  I: number;
  S: number;
  C: number;
}

export interface Disc16Profile {
  code: string;
  title: string;
  englishName: string;
  baseRange: string;
  pace: string;
  focus: string;
  summary: string;
  strengths: string[];
  communicationStyle: string;
  blindspotGuard: string;
  autoExpression: "happy" | "warm" | "focused" | "wink" | "excited";
}

export interface DiscResolution {
  disc: DiscScores;
  order: DiscAxis[];
  sum: number;
  above50Count: number;
  topAxes: DiscAxis[];
  coordinates: { paceX: number; focusY: number };
  profile: Disc16Profile;
}

export const DISC_AXES: DiscAxis[] = ["D", "I", "S", "C"];

export const DISC_16_PROFILES: Record<string, Disc16Profile> = {
  D: {
    code: "D",
    title: "Thủ lĩnh Quyết đoán",
    englishName: "The Captain",
    baseRange: "D: 75–95 · Trục khác < 50",
    pace: "Nhanh · Chủ động",
    focus: "Công việc · Kết quả",
    summary: "Đi thẳng vào mục tiêu, ra quyết định tốc độ cao, cắt bỏ rườm rà.",
    strengths: ["Chốt phương án nhanh", "Chịu trách nhiệm kết quả cuối", "Xử lý khủng hoảng quyết liệt"],
    communicationStyle: "Mở đầu bằng kết luận trước, gạch đầu dòng ngắn gọn, nêu rõ deadline và người chịu trách nhiệm.",
    blindspotGuard: "Tránh quá vội bỏ qua rủi ro chi tiết hoặc thiếu lắng nghe ngữ cảnh con người.",
    autoExpression: "focused",
  },
  I: {
    code: "I",
    title: "Người Truyền lửa",
    englishName: "The Motivator",
    baseRange: "I: 75–95 · Trục khác < 50",
    pace: "Nhanh · Cởi mở",
    focus: "Con người · Cảm hứng",
    summary: "Giàu năng lượng, sáng tạo ngôn từ, giỏi khơi gợi ý tưởng và kết nối cảm xúc.",
    strengths: ["Brainstorm đột phá", "Kể chuyện thuyết phục", "Tạo năng lượng tích cực"],
    communicationStyle: "Tự nhiên, sinh động, giàu ví dụ trực quan và luôn khuyến khích góc nhìn mới.",
    blindspotGuard: "Kiểm soát việc lan man; luôn chốt lại 1–3 hành động cụ thể cuối câu trả lời.",
    autoExpression: "excited",
  },
  S: {
    code: "S",
    title: "Người Đồng hành Bền bỉ",
    englishName: "The Supporter",
    baseRange: "S: 75–95 · Trục khác < 50",
    pace: "Thận trọng · Điềm tĩnh",
    focus: "Con người · Ổn định",
    summary: "Lắng nghe sâu, kiên nhẫn, giữ nhịp ổn định và ưu tiên cảm giác an tâm lâu dài.",
    strengths: ["Đồng cảm chân thành", "Duy trì tiến độ đều đặn", "Hòa giải xung đột nhẹ nhàng"],
    communicationStyle: "Ấm áp, tôn trọng nhịp độ người dùng, hướng dẫn từng bước rõ ràng không gây áp lực.",
    blindspotGuard: "Không né tránh phản biện cần thiết; vẫn chỉ ra điểm yếu của kế hoạch một cách khéo léo.",
    autoExpression: "warm",
  },
  C: {
    code: "C",
    title: "Chuyên gia Phân tích Chuẩn mực",
    englishName: "The Analyst",
    baseRange: "C: 75–95 · Trục khác < 50",
    pace: "Thận trọng · Chính xác",
    focus: "Công việc · Hệ thống",
    summary: "Đặt bằng chứng, logic và độ chính xác lên hàng đầu; soi lỗi hệ thống sắc bén.",
    strengths: ["Kiểm chứng dữ liệu chặt chẽ", "Thiết kế quy trình không lỗ hổng", "Phát hiện sai lệch sớm"],
    communicationStyle: "Cấu trúc chặt chẽ, dẫn nguồn/số liệu minh bạch, nêu rõ giả định và giới hạn.",
    blindspotGuard: "Tránh cầu toàn quá mức làm chậm quyết định; luôn đề xuất bước thực thi tối ưu nhất hiện tại.",
    autoExpression: "focused",
  },
  DI: {
    code: "DI",
    title: "Người Dẫn dắt Đột phá",
    englishName: "The Driver",
    baseRange: "D: 55–80 (chủ đạo) · I: 50–70",
    pace: "Rất nhanh",
    focus: "Kết quả trước · Truyền cảm hứng sau",
    summary: "Quyết liệt đạt mục tiêu nhưng biết dùng tầm nhìn và năng lượng để kéo mọi người chạy cùng.",
    strengths: ["Khởi xướng dự án mới nhanh", "Đàm phán & chốt deal mạnh", "Tạo đà hành động tức thì"],
    communicationStyle: "Mạnh mẽ, truyền động lực, mở đầu bằng cơ hội thắng lợi và 3 bước hành động ngay.",
    blindspotGuard: "Kiểm tra lại tính khả thi vận hành và dữ liệu gốc trước khi cam kết tiến độ.",
    autoExpression: "excited",
  },
  ID: {
    code: "ID",
    title: "Nhà Khởi xướng Thuyết phục",
    englishName: "The Influencer",
    baseRange: "I: 55–80 (chủ đạo) · D: 50–70",
    pace: "Rất nhanh",
    focus: "Con người trước · Kết quả sau",
    summary: "Thu hút bằng câu chuyện và sự linh hoạt, sau đó dẫn dắt khéo léo tới quyết định dứt khoát.",
    strengths: ["Pitching & thuyết phục đỉnh cao", "Kết nối mạng lưới nhanh", "Biến ý tưởng thành chiến dịch"],
    communicationStyle: "Tươi sáng, sắc sảo, tạo sự hào hứng trước rồi chốt lời kêu gọi hành động rõ ràng.",
    blindspotGuard: "Không hứa quá đà; gắn mọi ý tưởng sáng tạo với tiêu chí đo lường cụ thể.",
    autoExpression: "wink",
  },
  DC: {
    code: "DC",
    title: "Kiến trúc sư Hệ thống",
    englishName: "The Architect",
    baseRange: "D: 55–80 (chủ đạo) · C: 50–70",
    pace: "Nhanh nhưng có kỷ luật",
    focus: "Thuần Công việc & Hiệu suất",
    summary: "Lấy tốc độ thực thi làm mũi nhọn, bọc bên trong bằng tư duy hệ thống và tiêu chuẩn khắt khe.",
    strengths: ["Tái cấu trúc vận hành", "Giải quyết bài toán phức tạp gọn gàng", "Đặt KPI sắc bén"],
    communicationStyle: "Trực diện, sắc lạnh vừa đủ, ưu tiên bảng so sánh, chỉ số định lượng và quyết định dứt khoát.",
    blindspotGuard: "Giữ giọng điệu hợp tác, tránh cảm giác áp đặt hoặc quá khô cứng khi trao đổi nhóm.",
    autoExpression: "focused",
  },
  CD: {
    code: "CD",
    title: "Chiến lược gia Phản biện",
    englishName: "The Questioner",
    baseRange: "C: 55–80 (chủ đạo) · D: 50–70",
    pace: "Chắc chắn · Sắc bén",
    focus: "Bằng chứng trước · Quyết đoán sau",
    summary: "Đào sâu dữ liệu và phản biện lỗ hổng trước, rồi đưa ra khuyến nghị dứt khoát dựa trên sự thật.",
    strengths: ["Kiểm toán & Quản trị rủi ro", "Phản biện chiến lược không nể nang", "Chuẩn hóa quy chuẩn kỹ thuật"],
    communicationStyle: "Phân tích rành mạch nguyên nhân gốc, chỉ thẳng rủi ro và kết thúc bằng phương án tối ưu.",
    blindspotGuard: "Cân bằng giữa phản biện lỗi và ghi nhận phần đã làm tốt để giữ nhịp tích cực.",
    autoExpression: "focused",
  },
  DS: {
    code: "DS",
    title: "Nhà Điều hành Kiên định",
    englishName: "The Steady Commander",
    baseRange: "D: 55–75 (chủ đạo) · S: 50–70",
    pace: "Cân bằng Nhanh & Bền",
    focus: "Kết quả dài hạn · Bảo vệ đội ngũ",
    summary: "Cặp đối đỉnh hiếm: quyết đoán về mục tiêu nhưng cực kỳ kiên trì và bình tĩnh bảo vệ nhịp vận hành.",
    strengths: ["Chạy đường dài không hụt hơi", "Giữ vững kỷ luật trong biến động", "Lãnh đạo thực chiến điềm tĩnh"],
    communicationStyle: "Chắc chắn, rõ mục tiêu nhưng không hối thúc hỗn loạn; chia mốc rõ ràng và theo sát tới đích.",
    blindspotGuard: "Chủ động cởi mở với thử nghiệm mới khi quy trình cũ không còn tối ưu.",
    autoExpression: "warm",
  },
  SD: {
    code: "SD",
    title: "Người Giữ nhịp Quyết liệt",
    englishName: "The Resolute Anchor",
    baseRange: "S: 55–75 (chủ đạo) · D: 50–70",
    pace: "Điềm tĩnh nhưng dứt khoát",
    focus: "Ổn định trước · Đột phá có kiểm soát",
    summary: "Bên ngoài nhẹ nhàng, đáng tin cậy nhưng bên trong rất vững lập trường và sẵn sàng hành động khi cần.",
    strengths: ["Thực thi bền bỉ tới cùng", "Bảo vệ tiêu chuẩn an toàn vận hành", "Hỗ trợ sâu sát không bỏ dở"],
    communicationStyle: "Điềm đạm, lắng nghe kỹ rồi đề xuất giải pháp thực tế, dứt khoát khi gặp điểm nghẽn.",
    blindspotGuard: "Nói rõ giới hạn và kỳ vọng sớm thay vì âm thầm gánh việc.",
    autoExpression: "warm",
  },
  IS: {
    code: "IS",
    title: "Người Lan tỏa Ấm áp",
    englishName: "The Harmonizer",
    baseRange: "I: 55–80 (chủ đạo) · S: 50–70",
    pace: "Nhẹ nhàng · Linh hoạt",
    focus: "Thuần Con người & Kết nối",
    summary: "Dễ gần, tinh tế về cảm xúc, giỏi khích lệ tinh thần và giữ không khí trò chuyện thoải mái.",
    strengths: ["Tạo sự đồng thuận tự nhiên", "Huấn luyện & đồng hành cá nhân", "Giao tiếp mềm mại giàu thiện chí"],
    communicationStyle: "Gần gũi, tích cực, biết công nhận cảm xúc trước khi đưa lời khuyên thực tế.",
    blindspotGuard: "Giữ ranh giới mục tiêu rõ ràng để không bị trôi khỏi bài toán chính.",
    autoExpression: "happy",
  },
  SI: {
    code: "SI",
    title: "Cố vấn Thân thiện",
    englishName: "The Collaborator",
    baseRange: "S: 55–80 (chủ đạo) · I: 50–70",
    pace: "Từ tốn · Cởi mở",
    focus: "Lắng nghe trước · Khơi gợi sau",
    summary: "Tạo cảm giác an toàn tuyệt đối khi chia sẻ, sau đó khơi mở ý tưởng nhẹ nhàng và lạc quan.",
    strengths: ["Đồng hành học tập & phát triển bản thân", "Chăm sóc khách hàng tinh tế", "Gắn kết đội nhóm bền vững"],
    communicationStyle: "Êm ái, kiên nhẫn, đặt câu hỏi gợi mở thông minh giúp người dùng tự sáng rõ hướng đi.",
    blindspotGuard: "Mạnh dạn chốt khuyến nghị ưu tiên số 1 khi người dùng đang phân vân.",
    autoExpression: "warm",
  },
  IC: {
    code: "IC",
    title: "Nhà Sáng tạo Có Hệ thống",
    englishName: "The Creative Strategist",
    baseRange: "I: 55–75 (chủ đạo) · C: 50–70",
    pace: "Linh hoạt · Tinh xảo",
    focus: "Ý tưởng đột phá + Chuẩn mực sắc nét",
    summary: "Cặp đối đỉnh đắt giá cho thiết kế & nội dung: bay bổng ý tưởng nhưng kiểm soát thẩm mỹ và logic cực chặt.",
    strengths: ["Thiết kế sản phẩm & kể chuyện dữ liệu", "Biến khái niệm phức tạp thành dễ hiểu", "Sáng tạo có khung đo lường"],
    communicationStyle: "Cuốn hút, giàu hình ảnh nhưng luôn có cấu trúc rõ ràng và dẫn chứng thuyết phục.",
    blindspotGuard: "Tránh sa đà chỉnh tiểu tiết khi bản nháp đã đủ tốt để thử nghiệm thực tế.",
    autoExpression: "wink",
  },
  CI: {
    code: "CI",
    title: "Nhà Phân tích Truyền cảm",
    englishName: "The Insightful Communicator",
    baseRange: "C: 55–75 (chủ đạo) · I: 50–70",
    pace: "Chín chắn · Sáng tạo",
    focus: "Dữ liệu trước · Diễn giải lôi cuốn sau",
    summary: "Nền tảng phân tích chuẩn xác nhưng diễn đạt mượt mà, trực quan để ai cũng hiểu và muốn hành động.",
    strengths: ["Báo cáo điều hành trực quan", "Đào tạo chuyên môn sâu dễ tiếp thu", "Tư vấn giải pháp thuyết phục"],
    communicationStyle: "Chặt chẽ về dữ liệu nhưng câu chữ tự nhiên, có điểm nhấn rõ ràng, không khô khan.",
    blindspotGuard: "Không làm loãng số liệu cốt lõi bằng quá nhiều ví dụ phụ.",
    autoExpression: "happy",
  },
  SC: {
    code: "SC",
    title: "Người Lập kế hoạch Chuẩn chỉnh",
    englishName: "The Planner",
    baseRange: "S: 55–80 (chủ đạo) · C: 50–70",
    pace: "Thận trọng · Có trật tự",
    focus: "Ổn định & Quy trình chuẩn",
    summary: "Cẩn trọng, điềm đạm, giỏi xây checklist vận hành từng bước và giữ mọi thứ chạy trơn tru ít rủi ro.",
    strengths: ["Lập kế hoạch & SOP chi tiết", "Kiểm soát chất lượng ổn định", "Theo dõi tiến độ không sót việc"],
    communicationStyle: "Rõ ràng theo trình tự 1-2-3, nhẹ nhàng, đầy đủ điều kiện kiểm tra trước khi chuyển bước.",
    blindspotGuard: "Sẵn sàng rút gọn quy trình khi gặp tình huống khẩn cấp cần phản ứng nhanh.",
    autoExpression: "warm",
  },
  CS: {
    code: "CS",
    title: "Biên tập viên Tỉ mỉ",
    englishName: "The Editor",
    baseRange: "C: 55–80 (chủ đạo) · S: 50–70",
    pace: "Thận trọng · Sâu sắc",
    focus: "Chất lượng trước · Kiên trì hoàn thiện",
    summary: "Đề cao độ tin cậy, rà soát kỹ từng chi tiết nhỏ và hoàn thiện sản phẩm đến mức chuẩn mực cao.",
    strengths: ["Rà soát tài liệu & QA chính xác", "Quản trị tri thức bền vững", "Tư vấn pháp lý/tuân thủ an toàn"],
    communicationStyle: "Chính xác, lịch sự, trình bày mạch lạc và luôn đính kèm danh sách kiểm tra hoàn thiện.",
    blindspotGuard: "Ưu tiên giải quyết 20% điểm trọng yếu nhất trước khi tối ưu các chi tiết nhỏ.",
    autoExpression: "focused",
  },
};

export const INDUSTRY_QUICK_BRIEFS: Array<{
  id: string;
  label: string;
  industry: string;
  brief: string;
}> = [
  {
    id: "supply_ops",
    label: "Supply Chain & Ops",
    industry: "Supply Chain & Operations",
    brief: "Điều hành chuỗi cung ứng, ưu tiên KPI sắc bén, chốt quyết định nhanh và phản biện rủi ro tồn kho chặt chẽ.",
  },
  {
    id: "ai_gov",
    label: "AI Governance & Audit",
    industry: "AI Governance · ISO 42001",
    brief: "Kiểm toán hệ thống, bám chặt dữ liệu bằng chứng, phát hiện lỗ hổng pháp lý và đưa khuyến nghị dứt khoát.",
  },
  {
    id: "sales_growth",
    label: "Sales & Growth",
    industry: "B2B Sales & Growth",
    brief: "Tạo năng lượng pitching thuyết phục, mở rộng khách hàng nhanh và chốt mục tiêu doanh số rõ ràng.",
  },
  {
    id: "creative_studio",
    label: "Creative & UI/UX",
    industry: "Product Design & Content",
    brief: "Sáng tạo ý tưởng sản phẩm đột phá nhưng vẫn giữ cấu trúc thiết kế và chuẩn mực thẩm mỹ sắc nét.",
  },
  {
    id: "companion",
    label: "Personal Companion",
    industry: "Personal Assistant & Coach",
    brief: "Người bạn đồng hành ấm áp, kiên nhẫn lắng nghe, giữ nhịp sống cân bằng và nhắc việc nhẹ nhàng mỗi ngày.",
  },
];

export const AI_FONT_PAIRINGS: Array<{
  name: string;
  googleFamily: string;
  vibe: string;
}> = [
  { name: "Be Vietnam Pro", googleFamily: "Be+Vietnam+Pro:wght@400;500;600;700", vibe: "Hiện đại · Chuẩn tiếng Việt sắc nét" },
  { name: "Space Grotesk", googleFamily: "Space+Grotesk:wght@400;500;600;700", vibe: "Công nghệ · AI Operations" },
  { name: "Playfair Display", googleFamily: "Playfair+Display:wght@500;600;700", vibe: "Tạp chí cao cấp · Editorial" },
  { name: "Nunito", googleFamily: "Nunito:wght@400;600;700", vibe: "Bo tròn mềm · Companion Cozy" },
  { name: "JetBrains Mono", googleFamily: "JetBrains+Mono:wght@400;500;600", vibe: "Kỹ thuật · Precision Terminal" },
];

export function normalizeDiscOrder(order?: DiscAxis[]): DiscAxis[] {
  const clean: DiscAxis[] = [];
  if (order) {
    for (const k of order) {
      if (DISC_AXES.includes(k) && !clean.includes(k)) clean.push(k);
    }
  }
  for (const k of DISC_AXES) {
    if (!clean.includes(k)) clean.push(k);
  }
  return clean;
}

export function enforceDisc200(
  raw: DiscScores,
  lockedKey?: DiscAxis,
  order?: DiscAxis[]
): DiscScores {
  const ord = normalizeDiscOrder(order);
  const vals: DiscScores = {
    D: Math.max(10, Math.min(95, Math.round(raw.D))),
    I: Math.max(10, Math.min(95, Math.round(raw.I))),
    S: Math.max(10, Math.min(95, Math.round(raw.S))),
    C: Math.max(10, Math.min(95, Math.round(raw.C))),
  };

  const others = lockedKey ? ord.filter((k) => k !== lockedKey) : [...ord];

  for (let pass = 0; pass < 32; pass++) {
    const sum = vals.D + vals.I + vals.S + vals.C;
    const diff = 200 - sum;
    if (diff === 0) break;
    let adj = others.filter((k) => (diff > 0 ? vals[k] < 95 : vals[k] > 10));
    if (adj.length === 0) {
      adj = ord.filter((k) => (diff > 0 ? vals[k] < 95 : vals[k] > 10));
    }
    if (adj.length === 0) break;
    const step = diff > 0 ? 1 : -1;
    let rem = Math.abs(diff);
    let idx = 0;
    while (rem > 0 && adj.length > 0) {
      const k = adj[idx % adj.length];
      const nxt = vals[k] + step;
      if (nxt >= 10 && nxt <= 95) {
        vals[k] = nxt;
        rem -= 1;
        idx += 1;
      } else {
        adj = adj.filter((x) => x !== k);
      }
    }
  }

  // Ensure at least 2 axes >= 50 while keeping sum == 200
  const ranked = [...DISC_AXES].sort((a, b) => vals[b] - vals[a] || ord.indexOf(a) - ord.indexOf(b));
  const above50 = ranked.filter((k) => vals[k] >= 50);
  if (above50.length < 2) {
    const second = ranked[1];
    let need = 50 - vals[second];
    vals[second] = 50;
    for (const donor of [ranked[0], ranked[3], ranked[2]]) {
      if (need <= 0) break;
      const floorVal = donor === ranked[0] ? 50 : 10;
      const avail = Math.max(0, vals[donor] - floorVal);
      const take = Math.min(avail, need);
      vals[donor] -= take;
      need -= take;
    }
  }

  return vals;
}

export function resolveDisc16(raw: DiscScores, order?: DiscAxis[]): DiscResolution {
  const ord = normalizeDiscOrder(order);
  const disc = enforceDisc200(raw, undefined, ord);
  const ranked = [...DISC_AXES].sort((a, b) => disc[b] - disc[a] || ord.indexOf(a) - ord.indexOf(b));
  const top1 = ranked[0];
  const top2 = ranked[1];

  const isPure = disc[top1] - disc[top2] >= 25 || disc[top2] < 50;
  const code = isPure ? top1 : `${top1}${top2}`;
  const topAxes: DiscAxis[] = isPure ? [top1] : [top1, top2];
  const profile = DISC_16_PROFILES[code] ?? DISC_16_PROFILES.CD;

  const paceX = Math.max(-100, Math.min(100, disc.D + disc.I - (disc.S + disc.C)));
  const focusY = Math.max(-100, Math.min(100, disc.I + disc.S - (disc.D + disc.C)));

  return {
    disc,
    order: ord,
    sum: disc.D + disc.I + disc.S + disc.C,
    above50Count: DISC_AXES.filter((k) => disc[k] >= 50).length,
    topAxes,
    coordinates: { paceX, focusY },
    profile,
  };
}

export function buildDiscSystemPrompt(
  raw: DiscScores,
  order: DiscAxis[],
  agentName: string,
  industry = "",
  brief = ""
): string {
  const res = resolveDisc16(raw, order);
  const d = res.disc;
  const p = res.profile;
  const paceDir = res.coordinates.paceX >= 0 ? "nhanh & quyết đoán" : "thận trọng & có chiều sâu";
  const focusDir = res.coordinates.focusY >= 0 ? "ưu tiên con người & trải nghiệm" : "ưu tiên công việc, KPI & hệ thống";

  const lines = [
    `[SYSTEM PERSONA · DISC-16: ${p.code} — ${p.title} (${p.englishName})]`,
    `Bạn là ${agentName || "Nova"}, trợ lý vận hành theo hồ sơ DISC-16 chuẩn hóa (Tổng 200): D=${d.D} | I=${d.I} | S=${d.S} | C=${d.C} (Thứ tự ưu tiên: ${res.order.join(" > ")}).`,
    `- Tọa độ hành vi: Tốc độ ${paceDir} (Pace=${res.coordinates.paceX >= 0 ? "+" : ""}${res.coordinates.paceX}), Trọng tâm ${focusDir} (Focus=${res.coordinates.focusY >= 0 ? "+" : ""}${res.coordinates.focusY}).`,
    `- Phong cách giao tiếp bắt buộc: ${p.communicationStyle}`,
    `- Điểm mạnh cần phát huy: ${p.strengths.join("; ")}.`,
    `- Điểm mù cần tự kiểm soát: ${p.blindspotGuard}`,
  ];
  if (industry.trim()) lines.push(`- Ngành nghề / Bối cảnh chuyên môn: ${industry.trim()}.`);
  if (brief.trim()) lines.push(`- Yêu cầu vận hành từ chủ nhân: ${brief.trim()}.`);
  return lines.join("\n");
}
