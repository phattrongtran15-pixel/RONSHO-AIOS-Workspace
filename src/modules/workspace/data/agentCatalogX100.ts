import type { DiscScores } from "../utils/disc16Engine";

export type SpeciesFamilyId = "human" | "ai_tech" | "flora" | "chibi" | "zodiac" | "zoo";

export interface SpeciesOption {
  id: string;
  label: string;
  family: SpeciesFamilyId;
  hasHair: boolean;
  crownMode: "hair" | "mane" | "horns" | "flora" | "tech";
  earShape: "human" | "fox" | "cat" | "rabbit" | "bear" | "dragon" | "antler" | "leaf" | "antenna" | "none";
  defaultSkin: string;
  accent: string;
}

export const SPECIES_FAMILIES: Array<{ id: SpeciesFamilyId; label: string }> = [
  { id: "human", label: "Con người" },
  { id: "ai_tech", label: "AI · Cyber" },
  { id: "flora", label: "Thực vật" },
  { id: "chibi", label: "Chibi 3D" },
  { id: "zodiac", label: "12 Con Giáp" },
  { id: "zoo", label: "Sở thú +" },
];

export const SPECIES_CATALOG: SpeciesOption[] = [
  // Con người
  { id: "human_modern", label: "Hiện đại", family: "human", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#F1C7A8", accent: "#FF790F" },
  { id: "human_exec", label: "Doanh nhân", family: "human", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#E8BC9B", accent: "#38BDF8" },
  { id: "human_artist", label: "Nghệ sĩ", family: "human", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#F5D0B5", accent: "#EC4899" },
  { id: "human_futuristic", label: "Chiến binh Tương lai", family: "human", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#E3B594", accent: "#06B6D4" },
  { id: "human_anime", label: "Anime Stylized", family: "human", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#FFE2CE", accent: "#A855F7" },
  { id: "human_scholar", label: "Học giả", family: "human", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#D9A886", accent: "#10B981" },

  // AI & Công nghệ
  { id: "ai_cyber_holo", label: "Cyber Holo", family: "ai_tech", hasHair: false, crownMode: "tech", earShape: "antenna", defaultSkin: "#7DD3FC", accent: "#00D4FF" },
  { id: "ai_cyber_robot", label: "Cyber Robot", family: "ai_tech", hasHair: false, crownMode: "tech", earShape: "antenna", defaultSkin: "#CBD5E1", accent: "#FF790F" },
  { id: "ai_mecha", label: "Mecha Prime", family: "ai_tech", hasHair: false, crownMode: "tech", earShape: "antenna", defaultSkin: "#94A3B8", accent: "#EF4444" },
  { id: "ai_android", label: "Android Sinh học", family: "ai_tech", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#E2E8F0", accent: "#38BDF8" },
  { id: "ai_vtuber", label: "Virtual Idol (VTuber)", family: "ai_tech", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#FFE4D6", accent: "#F472B6" },
  { id: "ai_ethereal", label: "Thực thể Năng lượng", family: "ai_tech", hasHair: false, crownMode: "tech", earShape: "none", defaultSkin: "#A78BFA", accent: "#22D3EE" },

  // Thực vật có nhân dạng
  { id: "flora_ancient_tree", label: "Tinh linh Cây Cổ thụ", family: "flora", hasHair: false, crownMode: "flora", earShape: "leaf", defaultSkin: "#8B6B4A", accent: "#22C55E" },
  { id: "flora_sakura", label: "Tinh linh Hoa Anh Đào", family: "flora", hasHair: true, crownMode: "flora", earShape: "leaf", defaultSkin: "#FCE7F3", accent: "#F472B6" },
  { id: "flora_cactus", label: "Xương rồng Sa mạc", family: "flora", hasHair: false, crownMode: "flora", earShape: "leaf", defaultSkin: "#4ADE80", accent: "#FACC15" },
  { id: "flora_mushroom", label: "Nấm Phát sáng", family: "flora", hasHair: false, crownMode: "flora", earShape: "leaf", defaultSkin: "#E0E7FF", accent: "#818CF8" },
  { id: "flora_moss", label: "Linh hồn Rừng Rêu", family: "flora", hasHair: false, crownMode: "flora", earShape: "leaf", defaultSkin: "#6EE7B7", accent: "#10B981" },
  { id: "flora_lotus", label: "Sen Ngọc Nhân dạng", family: "flora", hasHair: true, crownMode: "flora", earShape: "leaf", defaultSkin: "#FDF2F8", accent: "#FB7185" },

  // Chibi 3D
  { id: "chibi_classic", label: "Chibi 3D Chuẩn", family: "chibi", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#FFE0CC", accent: "#FF790F" },
  { id: "chibi_astro", label: "Chibi Phi hành gia", family: "chibi", hasHair: true, crownMode: "tech", earShape: "antenna", defaultSkin: "#F8FAFC", accent: "#38BDF8" },
  { id: "chibi_mage", label: "Chibi Pháp sư", family: "chibi", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#FCE2CE", accent: "#C084FC" },
  { id: "chibi_exec", label: "Chibi CEO Mini", family: "chibi", hasHair: true, crownMode: "hair", earShape: "human", defaultSkin: "#F3CBB0", accent: "#F59E0B" },

  // 12 Con Giáp có nhân dạng
  { id: "zodiac_rat", label: "Tý · Chuột Trí tuệ", family: "zodiac", hasHair: false, crownMode: "mane", earShape: "bear", defaultSkin: "#D6D3D1", accent: "#F59E0B" },
  { id: "zodiac_ox", label: "Sửu · Trâu Bền bỉ", family: "zodiac", hasHair: false, crownMode: "horns", earShape: "dragon", defaultSkin: "#78716C", accent: "#D97706" },
  { id: "zodiac_tiger", label: "Dần · Hổ Uy phong", family: "zodiac", hasHair: false, crownMode: "mane", earShape: "cat", defaultSkin: "#FB923C", accent: "#EA580C" },
  { id: "zodiac_cat", label: "Mão · Mèo Tinh anh", family: "zodiac", hasHair: false, crownMode: "mane", earShape: "cat", defaultSkin: "#FDE68A", accent: "#F59E0B" },
  { id: "zodiac_dragon", label: "Thìn · Rồng Huyền thoại", family: "zodiac", hasHair: false, crownMode: "horns", earShape: "dragon", defaultSkin: "#34D399", accent: "#FBBF24" },
  { id: "zodiac_snake", label: "Tỵ · Rắn Chiến lược", family: "zodiac", hasHair: false, crownMode: "horns", earShape: "none", defaultSkin: "#4ADE80", accent: "#10B981" },
  { id: "zodiac_horse", label: "Ngọ · Ngựa Bứt tốc", family: "zodiac", hasHair: true, crownMode: "mane", earShape: "fox", defaultSkin: "#C28B5B", accent: "#F97316" },
  { id: "zodiac_goat", label: "Mùi · Dê Nghệ thuật", family: "zodiac", hasHair: false, crownMode: "horns", earShape: "antler", defaultSkin: "#F5F5F4", accent: "#A855F7" },
  { id: "zodiac_monkey", label: "Thân · Khỉ Lanh lợi", family: "zodiac", hasHair: false, crownMode: "mane", earShape: "bear", defaultSkin: "#D99B66", accent: "#F59E0B" },
  { id: "zodiac_rooster", label: "Dậu · Gà Kỷ luật", family: "zodiac", hasHair: false, crownMode: "flora", earShape: "none", defaultSkin: "#FEF3C7", accent: "#EF4444" },
  { id: "zodiac_dog", label: "Tuất · Chó Trung thành", family: "zodiac", hasHair: false, crownMode: "mane", earShape: "fox", defaultSkin: "#E6B88A", accent: "#3B82F6" },
  { id: "zodiac_pig", label: "Hợi · Heo Phú quý", family: "zodiac", hasHair: false, crownMode: "mane", earShape: "bear", defaultSkin: "#FBCFE8", accent: "#EC4899" },

  // Sở thú mở rộng
  { id: "zoo_fox", label: "Hồ ly (Cáo 9 đuôi)", family: "zoo", hasHair: false, crownMode: "mane", earShape: "fox", defaultSkin: "#F1F5F9", accent: "#FF790F" },
  { id: "zoo_wolf", label: "Sói Tuyết Alpha", family: "zoo", hasHair: false, crownMode: "mane", earShape: "fox", defaultSkin: "#E2E8F0", accent: "#38BDF8" },
  { id: "zoo_panda", label: "Gấu Trúc Kungfu", family: "zoo", hasHair: false, crownMode: "mane", earShape: "bear", defaultSkin: "#F8FAFC", accent: "#22C55E" },
  { id: "zoo_owl", label: "Cú Mèo Thông thái", family: "zoo", hasHair: false, crownMode: "mane", earShape: "cat", defaultSkin: "#D6C5B3", accent: "#F59E0B" },
  { id: "zoo_lion", label: "Sư Tử Hoàng gia", family: "zoo", hasHair: true, crownMode: "mane", earShape: "bear", defaultSkin: "#FBBF24", accent: "#EA580C" },
  { id: "zoo_panther", label: "Báo Đen Tốc độ", family: "zoo", hasHair: false, crownMode: "mane", earShape: "cat", defaultSkin: "#334155", accent: "#A855F7" },
  { id: "zoo_deer", label: "Hươu Sao Rừng sâu", family: "zoo", hasHair: false, crownMode: "horns", earShape: "antler", defaultSkin: "#D9A97C", accent: "#10B981" },
  { id: "zoo_eagle", label: "Đại Bàng Tầm nhìn", family: "zoo", hasHair: false, crownMode: "mane", earShape: "none", defaultSkin: "#F1F5F9", accent: "#F59E0B" },
  { id: "zoo_rabbit", label: "Thỏ Ngọc Năng động", family: "zoo", hasHair: false, crownMode: "mane", earShape: "rabbit", defaultSkin: "#FFF1F2", accent: "#F472B6" },
  { id: "zoo_penguin", label: "Chim Cánh Cụt", family: "zoo", hasHair: false, crownMode: "mane", earShape: "none", defaultSkin: "#E2E8F0", accent: "#06B6D4" },
  { id: "zoo_unicorn", label: "Kỳ Lân Ánh sáng", family: "zoo", hasHair: true, crownMode: "horns", earShape: "fox", defaultSkin: "#FAF5FF", accent: "#E879F9" },
  { id: "zoo_phoenix", label: "Phượng Hoàng Lửa", family: "zoo", hasHair: false, crownMode: "flora", earShape: "none", defaultSkin: "#FED7AA", accent: "#EF4444" },
  { id: "zoo_dolphin", label: "Cá Heo Đại dương", family: "zoo", hasHair: false, crownMode: "tech", earShape: "none", defaultSkin: "#BAE6FD", accent: "#0284C7" },
  { id: "zoo_polar_bear", label: "Gấu Bắc Cực", family: "zoo", hasHair: false, crownMode: "mane", earShape: "bear", defaultSkin: "#F8FAFC", accent: "#38BDF8" },
];

export interface SkinMaterialOption {
  id: string;
  label: string;
  hex: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  emissive?: string;
}

export const SKIN_MATERIALS: SkinMaterialOption[] = [
  { id: "skin_fair", label: "Da sáng tự nhiên", hex: "#FCE1CE", roughness: 0.55, metalness: 0.02, clearcoat: 0.1 },
  { id: "skin_warm", label: "Da ấm Á Đông", hex: "#EFC1A0", roughness: 0.55, metalness: 0.02, clearcoat: 0.1 },
  { id: "skin_honey", label: "Da mật ong", hex: "#D69A6E", roughness: 0.52, metalness: 0.03, clearcoat: 0.12 },
  { id: "skin_deep", label: "Da nâu khỏe khoắn", hex: "#8D5A3C", roughness: 0.5, metalness: 0.04, clearcoat: 0.15 },
  { id: "fur_snow", label: "Lông tuyết trắng", hex: "#F1F5F9", roughness: 0.85, metalness: 0.0, clearcoat: 0.05 },
  { id: "fur_amber", label: "Lông hổ phách", hex: "#F59E0B", roughness: 0.82, metalness: 0.02, clearcoat: 0.05 },
  { id: "metal_titan", label: "Kim loại Titan", hex: "#CBD5E1", roughness: 0.22, metalness: 0.88, clearcoat: 0.8 },
  { id: "ceramic_pearl", label: "Gốm sứ Ngọc trai", hex: "#F8FAFC", roughness: 0.18, metalness: 0.1, clearcoat: 1.0 },
  { id: "glass_holo", label: "Kính Hologram", hex: "#38BDF8", roughness: 0.12, metalness: 0.3, clearcoat: 1.0, emissive: "#0284C7" },
  { id: "bark_wood", label: "Vỏ cây Cổ thụ", hex: "#8B6B4A", roughness: 0.92, metalness: 0.0, clearcoat: 0.0 },
  { id: "obsidian_matte", label: "Đá Obsidian", hex: "#1E293B", roughness: 0.28, metalness: 0.65, clearcoat: 0.6, emissive: "#0F172A" },
];

export const HAIR_STYLES_X100 = [
  { id: "short_clean", label: "Ngắn gọn" },
  { id: "long_silk", label: "Dài suôn mượt" },
  { id: "wavy_vol", label: "Xoăn bồng bềnh" },
  { id: "high_bun", label: "Búi cao thanh lịch" },
  { id: "ponytail", label: "Đuôi ngựa năng động" },
  { id: "spiky_cyber", label: "Vuốt cá tính" },
  { id: "undercut", label: "Undercut hiện đại" },
  { id: "wolf_cut", label: "Wolf Cut Layer" },
  { id: "braid_crown", label: "Tết vương miện" },
  { id: "bob_studio", label: "Bob ngang vai" },
  { id: "twin_tails", label: "Hai chùm Anime" },
  { id: "none_bald", label: "Không tóc / Tối giản" },
];

export const EYE_STYLES_X100 = [
  { id: "round_bright", label: "To tròn long lanh" },
  { id: "sharp_exec", label: "Sắc sảo quyết đoán" },
  { id: "cat_almond", label: "Mắt mèo quyến rũ" },
  { id: "cyber_hud", label: "Mắt HUD Công nghệ" },
  { id: "smiling_crescent", label: "Mắt cười trăng khuyết" },
  { id: "deep_calm", label: "Trầm lắng sâu sắc" },
  { id: "dragon_slit", label: "Mắt rồng hổ phách" },
];

export const BROW_STYLES_X100 = [
  { id: "natural", label: "Tự nhiên cân đối" },
  { id: "thick_bold", label: "Rậm nam tính" },
  { id: "slim_arch", label: "Thanh mảnh cong nhẹ" },
  { id: "sword_sharp", label: "Lưỡi kiếm sắc bén" },
  { id: "gentle_soft", label: "Cong hiền hòa" },
  { id: "stern_focus", label: "Nghiêm nghị tập trung" },
];

export const NOSE_STYLES_X100 = [
  { id: "high_straight", label: "Sống mũi cao thẳng" },
  { id: "delicate_small", label: "Nhỏ thanh tú" },
  { id: "sculpted_bold", label: "Gãy cá tính" },
  { id: "cute_snout", label: "Mũi thú dễ thương" },
  { id: "minimal_dot", label: "Tối giản nhẹ" },
];

export type EmotionGroupId = "hi" | "no" | "ai" | "o" | "bi_ai" | "lac_quan";

export interface EmotionOption {
  id: string;
  label: string;
  group: EmotionGroupId;
  mouthCurve: number; // -1 sad .. 0 neutral .. +1 big smile
  browTilt: number; // -1 angry .. 0 neutral .. +1 worried/raised
  eyeOpen: number; // 0.35 squint .. 1.0 normal .. 1.25 wide
  winkRight?: boolean;
  blush?: boolean;
}

export const EMOTION_GROUPS: Array<{ id: EmotionGroupId; label: string }> = [
  { id: "hi", label: "Hỉ · Vui" },
  { id: "no", label: "Nộ · Quyết liệt" },
  { id: "ai", label: "Ái · Gắn kết" },
  { id: "o", label: "Ố · Nghi ngại" },
  { id: "bi_ai", label: "Bi · Sâu lắng" },
  { id: "lac_quan", label: "Lạc quan · Sống" },
];

export const LIFE_EMOTIONS_X100: EmotionOption[] = [
  // Hỉ
  { id: "radiant", label: "Rạng rỡ", group: "hi", mouthCurve: 0.95, browTilt: 0.25, eyeOpen: 1.05, blush: true },
  { id: "warm_smile", label: "Cười mỉm ấm áp", group: "hi", mouthCurve: 0.55, browTilt: 0.1, eyeOpen: 0.92, blush: true },
  { id: "excited", label: "Phấn khích", group: "hi", mouthCurve: 1.0, browTilt: 0.45, eyeOpen: 1.2, blush: true },
  { id: "proud", label: "Tự hào", group: "hi", mouthCurve: 0.65, browTilt: -0.1, eyeOpen: 0.85 },
  { id: "playful_wink", label: "Hài hước · Nháy mắt", group: "hi", mouthCurve: 0.75, browTilt: 0.15, eyeOpen: 1.0, winkRight: true, blush: true },
  { id: "content", label: "Mãn nguyện", group: "hi", mouthCurve: 0.45, browTilt: 0.05, eyeOpen: 0.65 },
  // Nộ
  { id: "serious", label: "Nghiêm nghị", group: "no", mouthCurve: -0.1, browTilt: -0.45, eyeOpen: 0.9 },
  { id: "determined", label: "Kiên quyết", group: "no", mouthCurve: 0.05, browTilt: -0.65, eyeOpen: 0.95 },
  { id: "analytical_frown", label: "Cau mày phân tích", group: "no", mouthCurve: -0.2, browTilt: -0.55, eyeOpen: 0.78 },
  { id: "sharp_critique", label: "Phản biện sắc lạnh", group: "no", mouthCurve: -0.25, browTilt: -0.75, eyeOpen: 0.82 },
  { id: "intense_burst", label: "Bùng nổ quyết liệt", group: "no", mouthCurve: -0.5, browTilt: -0.95, eyeOpen: 1.15 },
  // Ái
  { id: "gentle", label: "Dịu dàng", group: "ai", mouthCurve: 0.5, browTilt: 0.2, eyeOpen: 0.88, blush: true },
  { id: "deep_listen", label: "Lắng nghe sâu", group: "ai", mouthCurve: 0.25, browTilt: 0.15, eyeOpen: 1.0 },
  { id: "romantic", label: "Lãng mạn", group: "ai", mouthCurve: 0.6, browTilt: 0.25, eyeOpen: 0.8, blush: true },
  { id: "adorable", label: "Đáng yêu", group: "ai", mouthCurve: 0.8, browTilt: 0.35, eyeOpen: 1.18, blush: true },
  { id: "grateful", label: "Biết ơn", group: "ai", mouthCurve: 0.65, browTilt: 0.3, eyeOpen: 0.85, blush: true },
  { id: "protective", label: "Che chở vững chãi", group: "ai", mouthCurve: 0.2, browTilt: -0.2, eyeOpen: 0.95 },
  // Ố / Nghi ngại
  { id: "skeptical", label: "Hoài nghi", group: "o", mouthCurve: -0.25, browTilt: -0.35, eyeOpen: 0.72 },
  { id: "cool_stoic", label: "Lạnh lùng (Cool)", group: "o", mouthCurve: 0.0, browTilt: -0.15, eyeOpen: 0.75 },
  { id: "surprised", label: "Bất ngờ", group: "o", mouthCurve: -0.1, browTilt: 0.85, eyeOpen: 1.28 },
  { id: "amazed", label: "Ngạc nhiên thích thú", group: "o", mouthCurve: 0.55, browTilt: 0.75, eyeOpen: 1.25 },
  { id: "picky", label: "Khó tính soi kỹ", group: "o", mouthCurve: -0.35, browTilt: -0.45, eyeOpen: 0.7 },
  // Bi / Ai
  { id: "pensive", label: "Trầm tư", group: "bi_ai", mouthCurve: -0.15, browTilt: 0.3, eyeOpen: 0.8 },
  { id: "nostalgic", label: "Hoài niệm", group: "bi_ai", mouthCurve: 0.1, browTilt: 0.45, eyeOpen: 0.75 },
  { id: "empathetic_sad", label: "Đồng cảm buồn", group: "bi_ai", mouthCurve: -0.55, browTilt: 0.75, eyeOpen: 0.88 },
  { id: "tired_rest", label: "Mệt mỏi cần nghỉ", group: "bi_ai", mouthCurve: -0.3, browTilt: 0.4, eyeOpen: 0.5 },
  { id: "quiet_solitude", label: "Tĩnh lặng một mình", group: "bi_ai", mouthCurve: -0.05, browTilt: 0.2, eyeOpen: 0.72 },
  // Lạc quan & Trạng thái sống
  { id: "optimistic", label: "Lạc quan bứt phá", group: "lac_quan", mouthCurve: 0.82, browTilt: 0.3, eyeOpen: 1.08, blush: true },
  { id: "zen_peace", label: "Thiền định · Bình an", group: "lac_quan", mouthCurve: 0.35, browTilt: 0.1, eyeOpen: 0.4 },
  { id: "curious", label: "Tò mò khám phá", group: "lac_quan", mouthCurve: 0.3, browTilt: 0.55, eyeOpen: 1.18 },
  { id: "dreamy", label: "Mơ mộng sáng tạo", group: "lac_quan", mouthCurve: 0.4, browTilt: 0.35, eyeOpen: 0.85, blush: true },
  { id: "deep_focus", label: "Tập trung sâu (Flow)", group: "lac_quan", mouthCurve: 0.0, browTilt: -0.25, eyeOpen: 0.92 },
];

export type WardrobeCollectionId = "all" | "executive" | "streetwear" | "techwear" | "traditional" | "cozy" | "sport" | "luxury";

export const WARDROBE_COLLECTIONS: Array<{ id: WardrobeCollectionId; label: string }> = [
  { id: "all", label: "Tất cả Mall" },
  { id: "executive", label: "Executive" },
  { id: "streetwear", label: "Streetwear" },
  { id: "techwear", label: "Tech · Sci-Fi" },
  { id: "traditional", label: "Truyền thống" },
  { id: "cozy", label: "Cozy · Ở nhà" },
  { id: "sport", label: "Thể thao" },
  { id: "luxury", label: "Dạ hội · VIP" },
];

export interface WardrobeItem {
  id: string;
  label: string;
  collection: Exclude<WardrobeCollectionId, "all">;
  slot: "top" | "outer" | "bottom" | "shoes";
}

export const WARDROBE_MALL_ITEMS: WardrobeItem[] = [
  // Tops
  { id: "top_silk_shirt", label: "Sơ mi lụa Ý", collection: "executive", slot: "top" },
  { id: "top_turtleneck", label: "Áo cổ lọ tối giản", collection: "executive", slot: "top" },
  { id: "top_hoodie_heavy", label: "Hoodie Oversized", collection: "streetwear", slot: "top" },
  { id: "top_graphic_tee", label: "Áo thun Graphic", collection: "streetwear", slot: "top" },
  { id: "top_cyber_mesh", label: "Áo giáp lưới Cyber", collection: "techwear", slot: "top" },
  { id: "top_astro_suit", label: "Bộ liền Phi hành gia", collection: "techwear", slot: "top" },
  { id: "top_aodai_vn", label: "Áo dài Cách tân", collection: "traditional", slot: "top" },
  { id: "top_kimono_silk", label: "Kimono Lụa Kyoto", collection: "traditional", slot: "top" },
  { id: "top_hanbok_modern", label: "Hanbok Hiện đại", collection: "traditional", slot: "top" },
  { id: "top_knit_sweater", label: "Áo len vặn thừng", collection: "cozy", slot: "top" },
  { id: "top_lounge_pajama", label: "Pijama lụa cao cấp", collection: "cozy", slot: "top" },
  { id: "top_jersey_pro", label: "Áo đấu Pro Sport", collection: "sport", slot: "top" },
  { id: "top_compression", label: "Áo nén thể lực", collection: "sport", slot: "top" },
  { id: "top_tuxedo_shirt", label: "Sơ mi Tuxedo nơ", collection: "luxury", slot: "top" },
  { id: "top_gala_velvet", label: "Áo nhung Dạ tiệc", collection: "luxury", slot: "top" },
  { id: "top_polo_knit", label: "Polo dệt kim", collection: "executive", slot: "top" },

  // Outers
  { id: "outer_none", label: "Không áo khoác", collection: "cozy", slot: "outer" },
  { id: "outer_blazer", label: "Blazer Bespoke", collection: "executive", slot: "outer" },
  { id: "outer_trench", label: "Trench Coat dài", collection: "executive", slot: "outer" },
  { id: "outer_bomber", label: "Bomber Pilot", collection: "streetwear", slot: "outer" },
  { id: "outer_denim", label: "Áo khoác Denim", collection: "streetwear", slot: "outer" },
  { id: "outer_tech_shell", label: "Áo khoác Techwear Shell", collection: "techwear", slot: "outer" },
  { id: "outer_holo_cape", label: "Áo choàng Hologram", collection: "techwear", slot: "outer" },
  { id: "outer_haori", label: "Áo khoác Haori Nhật", collection: "traditional", slot: "outer" },
  { id: "outer_cardigan", label: "Cardigan len mềm", collection: "cozy", slot: "outer" },
  { id: "outer_windbreaker", label: "Áo khoác gió Alpine", collection: "sport", slot: "outer" },
  { id: "outer_royal_cape", label: "Áo choàng Hoàng gia", collection: "luxury", slot: "outer" },
  { id: "outer_fur_coat", label: "Áo khoác dạ Luxury", collection: "luxury", slot: "outer" },

  // Bottoms
  { id: "bot_tailored", label: "Quần tây cắt may", collection: "executive", slot: "bottom" },
  { id: "bot_cargo_tech", label: "Quần Cargo đa túi", collection: "techwear", slot: "bottom" },
  { id: "bot_wide_jeans", label: "Jeans ống rộng", collection: "streetwear", slot: "bottom" },
  { id: "bot_pleated_skirt", label: "Chân váy xếp ly", collection: "streetwear", slot: "bottom" },
  { id: "bot_silk_pants", label: "Quần lụa ống suông", collection: "traditional", slot: "bottom" },
  { id: "bot_joggers", label: "Jogger thể thao", collection: "sport", slot: "bottom" },
  { id: "bot_cozy_shorts", label: "Quần nỉ ở nhà", collection: "cozy", slot: "bottom" },
  { id: "bot_gala_trousers", label: "Quần Âu Dạ hội", collection: "luxury", slot: "bottom" },

  // Shoes
  { id: "shoe_oxford", label: "Giày da Oxford", collection: "executive", slot: "shoes" },
  { id: "shoe_sneaker_high", label: "Sneaker Cổ cao", collection: "streetwear", slot: "shoes" },
  { id: "shoe_cyber_boots", label: "Bốt Cyber Đế sáng", collection: "techwear", slot: "shoes" },
  { id: "shoe_loafers", label: "Loafer Da lộn", collection: "cozy", slot: "shoes" },
  { id: "shoe_running", label: "Giày chạy Carbon", collection: "sport", slot: "shoes" },
  { id: "shoe_geta", label: "Guốc mộc truyền thống", collection: "traditional", slot: "shoes" },
  { id: "shoe_heels_vip", label: "Giày Dạ tiệc VIP", collection: "luxury", slot: "shoes" },
];

export const FABRIC_MATERIALS = [
  { id: "cotton", label: "Vải Cotton / Lanh", roughness: 0.85, metalness: 0.02 },
  { id: "silk", label: "Lụa tơ tằm", roughness: 0.35, metalness: 0.12 },
  { id: "leather", label: "Da thuộc cao cấp", roughness: 0.42, metalness: 0.08 },
  { id: "denim", label: "Denim dệt chéo", roughness: 0.9, metalness: 0.0 },
  { id: "carbon", label: "Sợi Carbon Tech", roughness: 0.28, metalness: 0.65 },
  { id: "neon_holo", label: "Phát sáng Neon Holo", roughness: 0.18, metalness: 0.45 },
  { id: "wool", label: "Len dệt ấm", roughness: 0.95, metalness: 0.0 },
];

export type AccessorySlotId = "head" | "face" | "neck_shoulder" | "hand_prop" | "back_aura";

export const ACCESSORY_SLOTS: Array<{ id: AccessorySlotId; label: string }> = [
  { id: "head", label: "Đầu" },
  { id: "face", label: "Mắt & Mặt" },
  { id: "neck_shoulder", label: "Cổ & Vai" },
  { id: "hand_prop", label: "Tay & Đạo cụ" },
  { id: "back_aura", label: "Lưng & Hào quang" },
];

export interface AccessoryItem {
  id: string;
  label: string;
  slot: AccessorySlotId;
}

export const ACCESSORY_STATION_ITEMS: AccessoryItem[] = [
  // Head
  { id: "acc_headphones", label: "Tai nghe Studio Pro", slot: "head" },
  { id: "acc_halo", label: "Vòng Hào quang (Halo)", slot: "head" },
  { id: "acc_crown", label: "Vương miện Hoàng kim", slot: "head" },
  { id: "acc_cap", label: "Mũ lưỡi trai Street", slot: "head" },
  { id: "acc_beanie", label: "Mũ len Beanie", slot: "head" },
  { id: "acc_nonla", label: "Nón lá Việt Nam", slot: "head" },
  { id: "acc_star_pin", label: "Kẹp sao phát sáng", slot: "head" },
  { id: "acc_cyber_horns", label: "Sừng Công nghệ Neon", slot: "head" },
  { id: "acc_flower_crown", label: "Vòng hoa Anh đào", slot: "head" },
  { id: "acc_wizard_hat", label: "Mũ Pháp sư", slot: "head" },

  // Face
  { id: "acc_glasses_slim", label: "Kính cận gọng mảnh", slot: "face" },
  { id: "acc_sunglasses", label: "Kính râm Phi công", slot: "face" },
  { id: "acc_ar_visor", label: "Kính AR/VR Thông minh", slot: "face" },
  { id: "acc_cyber_mask", label: "Mặt nạ Cyber nửa mặt", slot: "face" },
  { id: "acc_earrings", label: "Khuyên tai Titan", slot: "face" },
  { id: "acc_glow_tattoo", label: "Hình xăm phát sáng", slot: "face" },
  { id: "acc_monocle", label: "Kính một mắt Quý tộc", slot: "face" },
  { id: "acc_mic_boom", label: "Mic đàm thoại Streamer", slot: "face" },

  // Neck & Shoulder
  { id: "acc_scarf", label: "Khăn choàng len ấm", slot: "neck_shoulder" },
  { id: "acc_tie", label: "Cà vạt Executive", slot: "neck_shoulder" },
  { id: "acc_pendant", label: "Dây chuyền Năng lượng", slot: "neck_shoulder" },
  { id: "acc_pet_drone", label: "Drone AI bay cạnh vai", slot: "neck_shoulder" },
  { id: "acc_pet_dragon", label: "Rồng Mini đậu vai", slot: "neck_shoulder" },
  { id: "acc_pet_cat", label: "Mèo Hologram bay", slot: "neck_shoulder" },
  { id: "acc_camera_strap", label: "Máy ảnh đeo cổ", slot: "neck_shoulder" },
  { id: "acc_choker_tech", label: "Vòng cổ Cyber Pulse", slot: "neck_shoulder" },

  // Hand & Props
  { id: "acc_coffee", label: "Ly Cà phê Sáng", slot: "hand_prop" },
  { id: "acc_holo_tablet", label: "Tablet Hologram", slot: "hand_prop" },
  { id: "acc_smartwatch", label: "Đồng hồ Thông minh", slot: "hand_prop" },
  { id: "acc_notebook", label: "Sổ tay Chiến lược", slot: "hand_prop" },
  { id: "acc_energy_blade", label: "Kiếm Ánh sáng", slot: "hand_prop" },
  { id: "acc_guitar", label: "Đàn Guitar Acoustic", slot: "hand_prop" },
  { id: "acc_magic_wand", label: "Quyền trượng Tinh thể", slot: "hand_prop" },
  { id: "acc_briefcase", label: "Cặp da Doanh nhân", slot: "hand_prop" },
  { id: "acc_camera_hand", label: "Máy ảnh Leica", slot: "hand_prop" },

  // Back & Aura
  { id: "acc_wings_angel", label: "Cánh Thiên thần Ánh sáng", slot: "back_aura" },
  { id: "acc_wings_mecha", label: "Cánh Cơ khí Cyber", slot: "back_aura" },
  { id: "acc_data_rings", label: "Vòng Dữ liệu quay 3D", slot: "back_aura" },
  { id: "acc_backpack_tech", label: "Balo Techwear Pro", slot: "back_aura" },
  { id: "acc_aura_ember", label: "Hào quang Lửa đồng", slot: "back_aura" },
  { id: "acc_floating_orbs", label: "Quả cầu Năng lượng bay", slot: "back_aura" },
  { id: "acc_cloak_shadow", label: "Áo choàng Bóng đêm", slot: "back_aura" },
  { id: "acc_sakura_aura", label: "Vòng Hoa Anh đào bay", slot: "back_aura" },
];

export type HexagonKey =
  | "strategy"
  | "execution"
  | "critique"
  | "creativity"
  | "empathy"
  | "discipline";

export type HexagonScores = Record<HexagonKey, number>;

export const HEXAGON_AXES: Array<{ key: HexagonKey; label: string; short: string; color: string }> = [
  { key: "strategy", label: "Tư duy Chiến lược", short: "Chiến lược", color: "#F59E0B" },
  { key: "execution", label: "Tốc độ Thực thi", short: "Thực thi", color: "#EF4444" },
  { key: "critique", label: "Phản biện & Logic", short: "Phản biện", color: "#3B82F6" },
  { key: "creativity", label: "Sáng tạo & Đột phá", short: "Sáng tạo", color: "#EC4899" },
  { key: "empathy", label: "Thấu cảm & Kết nối", short: "Thấu cảm", color: "#10B981" },
  { key: "discipline", label: "Kỷ luật & Kiểm soát", short: "Kỷ luật", color: "#A855F7" },
];

const clampHex = (n: number) => Math.max(15, Math.min(100, Math.round(n)));

export function deriveHexagonFromDisc(disc: DiscScores): HexagonScores {
  return {
    strategy: clampHex(disc.D * 0.65 + disc.C * 0.65),
    execution: clampHex(disc.D * 0.95 + disc.I * 0.25),
    critique: clampHex(disc.C * 0.95 + disc.D * 0.3),
    creativity: clampHex(disc.I * 0.9 + disc.D * 0.25),
    empathy: clampHex(disc.S * 0.85 + disc.I * 0.4),
    discipline: clampHex(disc.C * 0.75 + disc.S * 0.55),
  };
}
