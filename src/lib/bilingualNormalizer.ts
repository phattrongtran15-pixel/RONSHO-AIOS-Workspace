import { translateTextToEn } from '../i18n/bilingualCatalog';
import type { Locale } from '../i18n/translations';

const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

const STORAGE_NORM_KEY = 'ronsho_i18n_norm_cache_v1';

export interface NormalizedPair {
  source_text: string;
  detected_lang: 'vi' | 'en';
  vi: string;
  en: string;
  header_en: string;
  tier: string;
}

const memCache = new Map<string, NormalizedPair>();
const listeners = new Set<() => void>();

function loadCacheOnce(): void {
  if (memCache.size > 0 || typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_NORM_KEY);
    if (!raw) return;
    const arr = JSON.parse(raw) as NormalizedPair[];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item?.source_text) memCache.set(item.source_text, item);
      }
    }
  } catch {
    /* ignore storage errors */
  }
}

function persistCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const items = Array.from(memCache.values()).slice(-180);
    window.localStorage.setItem(STORAGE_NORM_KEY, JSON.stringify(items));
  } catch {
    /* ignore storage errors */
  }
}

export function subscribeNormalizedCache(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function hasVietnameseChars(text: string): boolean {
  return VI_DIACRITIC_RE.test(text || '');
}

export function detectLanguage(text: string): 'vi' | 'en' {
  return hasVietnameseChars(text) ? 'vi' : 'en';
}

export function normalizeSync(text: string, targetLocale: Locale, role: 'header' | 'body' = 'body'): string {
  const clean = text ?? '';
  if (!clean.trim()) return clean;
  loadCacheOnce();
  const cached = memCache.get(clean.trim());

  if (role === 'header') {
    if (cached?.header_en) return cached.header_en;
    return hasVietnameseChars(clean) ? translateTextToEn(clean) : clean;
  }

  if (targetLocale === 'en') {
    if (cached?.en && !hasVietnameseChars(cached.en)) return cached.en;
    return translateTextToEn(clean);
  }
  return clean;
}

export async function normalizeAsync(
  text: string,
  domain: 'header' | 'body' | 'automation' = 'body'
): Promise<NormalizedPair> {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  loadCacheOnce();
  const cached = memCache.get(clean);
  if (cached) return cached;

  try {
    const r = await fetch('/api/i18n/normalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, domain, use_llm: true }),
    });
    if (r.ok) {
      const data = (await r.json()) as NormalizedPair & { ok?: boolean };
      if (data?.ok) {
        memCache.set(clean, data);
        persistCache();
        listeners.forEach((fn) => fn());
        return data;
      }
    }
  } catch {
    /* fallback to local sync */
  }

  const detected = detectLanguage(clean);
  const en = detected === 'vi' ? translateTextToEn(clean) : clean;
  const fallback: NormalizedPair = {
    source_text: clean,
    detected_lang: detected,
    vi: clean,
    en,
    header_en: en.split(/\s+/).slice(0, 4).join(' '),
    tier: 'local',
  };
  return fallback;
}

export async function normalizeBatchAsync(texts: string[], domain = 'body'): Promise<void> {
  loadCacheOnce();
  const pending = Array.from(
    new Set(
      texts
        .map((t) => t.replace(/\s+/g, ' ').trim())
        .filter((t) => t.length >= 2 && t.length <= 220 && hasVietnameseChars(t) && !memCache.has(t))
    )
  ).slice(0, 20);
  if (pending.length === 0) return;

  try {
    const r = await fetch('/api/i18n/normalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: pending, domain, use_llm: true }),
    });
    if (!r.ok) return;
    const data = (await r.json()) as { items?: NormalizedPair[] };
    let changed = false;
    for (const item of data.items || []) {
      if (item?.source_text && item.en && !hasVietnameseChars(item.en)) {
        memCache.set(item.source_text, item);
        changed = true;
      }
    }
    if (changed) {
      persistCache();
      listeners.forEach((fn) => fn());
    }
  } catch {
    /* non-blocking */
  }
}
