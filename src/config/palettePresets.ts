export type ColorPaletteId =
  | 'obsidian-signal'
  | 'openbot-obsidian'
  | 'openbot-glass'
  | 'openbot-midnight'
  | 'sakura-rose'
  | 'royal-violet'
  | 'cyber-mint'
  | 'sunset-coral'
  | 'arctic-cobalt'
  | 'emerald-terminal'
  | 'warm-editorial'
  | 'swiss-monochrome';

export type FontSizeScaleId = 'small' | 'default' | 'large' | 'xl';

export interface PalettePresetMeta {
  id: ColorPaletteId;
  name: string;
  family?: 'openbot' | 'studio';
  moodVi: string;
  moodEn: string;
  descriptionVi: string;
  descriptionEn: string;
  swatches: [string, string, string];
}

export const PALETTE_PRESETS: PalettePresetMeta[] = [
  {
    id: 'obsidian-signal',
    name: 'Obsidian Signal',
    family: 'studio',
    moodVi: 'Kỹ thuật chuẩn mực',
    moodEn: 'Signature Tech',
    descriptionVi: 'Đen Obsidian sâu + Cam tín hiệu sắc nét',
    descriptionEn: 'Deep Obsidian + Signal Orange + Warm Ivory',
    swatches: ['#08080A', '#F97316', '#F4F4EF'],
  },
  {
    id: 'openbot-obsidian',
    name: 'OpenBot Obsidian',
    family: 'openbot',
    moodVi: 'Chuẩn 6-Tầng',
    moodEn: 'OpenBot 6-Tier',
    descriptionVi: 'Than Obsidian + Viền mảnh + Cam neo',
    descriptionEn: '6-tier Obsidian + Hairline + Signal Orange',
    swatches: ['#101010', '#FF790F', '#1E1E1E'],
  },
  {
    id: 'openbot-glass',
    name: 'OpenBot Glass',
    family: 'openbot',
    moodVi: 'Kính mờ',
    moodEn: 'Frosted Glass',
    descriptionVi: 'Nền Slate kính mờ + Xanh băng sắc lạnh',
    descriptionEn: 'Frosted Obsidian Slate + Ice Cyan',
    swatches: ['#0B0E14', '#38BDF8', '#191F2C'],
  },
  {
    id: 'openbot-midnight',
    name: 'OpenBot Midnight',
    family: 'openbot',
    moodVi: 'Đêm tĩnh',
    moodEn: 'Midnight Velvet',
    descriptionVi: 'Indigo sâu + Tím dịu ít mỏi mắt',
    descriptionEn: 'Deep Indigo + Soft Violet',
    swatches: ['#09090D', '#A78BFA', '#171923'],
  },
  {
    id: 'sakura-rose',
    name: 'Sakura Rose',
    family: 'studio',
    moodVi: 'Thanh lịch',
    moodEn: 'Vibrant Rose',
    descriptionVi: 'Tím than nhung + Hồng Sakura',
    descriptionEn: 'Velvet Plum + Sakura Rose',
    swatches: ['#120B12', '#F43F5E', '#FFF1F2'],
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    family: 'studio',
    moodVi: 'Cá tính',
    moodEn: 'Royal Amethyst',
    descriptionVi: 'Xanh đêm Indigo + Tím thạch anh',
    descriptionEn: 'Midnight Indigo + Amethyst Violet',
    swatches: ['#0B0A16', '#A855F7', '#F5F3FF'],
  },
  {
    id: 'cyber-mint',
    name: 'Cyber Mint',
    family: 'studio',
    moodVi: 'Tươi mát',
    moodEn: 'Fresh Aurora',
    descriptionVi: 'Ngọc lam sâu + Bạc hà hiện đại',
    descriptionEn: 'Deep Teal Slate + Aurora Mint',
    swatches: ['#071214', '#2DD4BF', '#F0FDFA'],
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Coral',
    family: 'studio',
    moodVi: 'Ấm áp',
    moodEn: 'Warm Coral',
    descriptionVi: 'Than hoàng hôn + San hô đào',
    descriptionEn: 'Dusk Charcoal + Coral Peach',
    swatches: ['#140E0D', '#FB7185', '#FFF7ED'],
  },
  {
    id: 'arctic-cobalt',
    name: 'Arctic Cobalt',
    family: 'studio',
    moodVi: 'Tinh gọn',
    moodEn: 'Arctic Sky',
    descriptionVi: 'Xanh Navy sâu + Ice Cyan sắc nét',
    descriptionEn: 'Deep Navy + Crisp Ice Cyan',
    swatches: ['#060912', '#38BDF8', '#F0F9FF'],
  },
  {
    id: 'emerald-terminal',
    name: 'Emerald Terminal',
    family: 'studio',
    moodVi: 'Chính xác',
    moodEn: 'Matrix Ops',
    descriptionVi: 'Obsidian + Xanh ngọc lục bảo',
    descriptionEn: 'Obsidian + Matrix Emerald',
    swatches: ['#080B0A', '#10B981', '#ECFDF5'],
  },
  {
    id: 'warm-editorial',
    name: 'Warm Editorial',
    family: 'studio',
    moodVi: 'Tạp chí',
    moodEn: 'Amber Press',
    descriptionVi: 'Charcoal Espresso + Hổ phách',
    descriptionEn: 'Charcoal Espresso + Amber Gold',
    swatches: ['#0C0A08', '#F59E0B', '#FEFCE8'],
  },
  {
    id: 'swiss-monochrome',
    name: 'Swiss Monochrome',
    family: 'studio',
    moodVi: 'Tối giản',
    moodEn: 'Pure Swiss',
    descriptionVi: 'Đen/Trắng thuần túy + Đỏ Crimson',
    descriptionEn: 'Pure Black/White + Minimal Crimson',
    swatches: ['#08080A', '#DC2626', '#FAFAF8'],
  },
];

export const FONT_SIZE_PX: Record<FontSizeScaleId, string> = {
  small: '13px',
  default: '14.5px',
  large: '16px',
  xl: '17.5px',
};
