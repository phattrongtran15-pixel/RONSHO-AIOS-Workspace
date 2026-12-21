import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Columns2,
  Cpu,
  FileText,
  Layers,
  Search,
  X,
} from 'lucide-react';
import { RSIcon } from '../icons/RSIcon';
import { useControlCenter } from '../../state/ControlCenterContext';
import { useUnifiedSplit } from '../../state/UnifiedSplitContext';
import {
  buildUnifiedPaletteItems,
  filterUnifiedPaletteItems,
  type PaletteCategory,
  type UnifiedPaletteItem,
} from '../../utils/unifiedShellLogic';

const CATEGORY_TABS: Array<{ id: PaletteCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'modules', label: '3 Miền & Mô-đun' },
  { id: 'waves', label: 'Wave 4 & 5' },
  { id: 'models', label: '43 Models' },
  { id: 'docs', label: 'Tài liệu & P0' },
];

export const CommandPaletteModal: React.FC = () => {
  const { snapshot, commandPaletteOpen, setCommandPaletteOpen, navigate } = useControlCenter();
  const { openWithContext, toggleOpen } = useUnifiedSplit();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PaletteCategory>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setCategory('all');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandPaletteOpen]);

  const allItems = useMemo(() => buildUnifiedPaletteItems(snapshot), [snapshot]);

  const results = useMemo(
    () => filterUnifiedPaletteItems(allItems, query, category).slice(0, 32),
    [allItems, query, category]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  const handleSelectItem = (item: UnifiedPaletteItem) => {
    if (item.category === 'models' && item.modelId) {
      navigate('WS_ROUTING_43');
      openWithContext({
        tab: 'chat',
        title: `Kiểm thử ${item.title}`,
        modelId: item.modelId,
        prompt: `Kiểm tra tuyến và hiệu suất của ${item.title} (${item.subtitle}).`,
      });
    } else if (item.entityRef && item.targetModule) {
      navigate(item.targetModule, item.entityRef, true);
    } else if (item.targetModule) {
      navigate(item.targetModule);
    }
    setCommandPaletteOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelectItem(results[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setCommandPaletteOpen(false);
    }
  };

  if (!commandPaletteOpen) return null;

  const renderCategoryIcon = (cat: UnifiedPaletteItem['category']) => {
    switch (cat) {
      case 'modules':
        return <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />;
      case 'waves':
        return <RSIcon name="orchestration/smart-route" size={14} state="idle" className="shrink-0" />;
      case 'models':
        return <Cpu className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
      case 'docs':
        return <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette · Tìm nhanh 3 Miền, Wave, Model và Tài liệu"
      data-testid="command-palette-modal"
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-[8vh] px-4"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={() => setCommandPaletteOpen(false)}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-2xl rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden flex flex-col max-h-[78vh]">
        {/* Search Bar */}
        <div className="flex items-center gap-3 px-4 h-13 border-b border-[var(--border-hairline)] shrink-0">
          <Search className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
          <label htmlFor="global-command-search" className="sr-only">
            Tìm nhanh Miền, Wave 4/5, 43 Models và Tài liệu
          </label>
          <input
            ref={inputRef}
            id="global-command-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Nhảy tức thì tới 3 Miền, Wave 4/5, 43 Models, BlockNote hoặc Tài liệu..."
            className="flex-1 bg-transparent text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Đóng Command Palette"
            className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs + Quick Split-View Action */}
        <div className="px-3 py-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Nhóm kết quả">
            {CATEGORY_TABS.map((t) => {
              const active = category === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(t.id)}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              toggleOpen();
              setCommandPaletteOpen(false);
            }}
            className="h-7 px-2.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Columns2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Bật/Tắt Chia đôi Workspace</span>
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--text-muted)]">
              Không tìm thấy mục nào khớp với “{query}”.
            </div>
          ) : (
            results.map((item, idx) => {
              const highlighted = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelectItem(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                    highlighted
                      ? 'bg-[var(--bg-elevated)] border border-[var(--accent-primary)]/40'
                      : 'border border-transparent hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="mt-0.5">{renderCategoryIcon(item.category)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-tech text-[11px] text-[var(--accent-kicker)] tabular-nums">
                      {item.badge}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Keyboard Hint Footer */}
        <div className="px-4 py-2 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)] shrink-0">
          <span>↑↓ Di chuyển · Enter Mở nhanh · Esc Đóng</span>
          <span>{results.length} kết quả</span>
        </div>
      </div>
    </div>
  );
};
