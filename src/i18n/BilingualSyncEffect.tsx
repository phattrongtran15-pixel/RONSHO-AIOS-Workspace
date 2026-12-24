import React, { useEffect, useRef } from 'react';
import {
  hasVietnameseChars,
  normalizeBatchAsync,
  normalizeSync,
  subscribeNormalizedCache,
} from '../lib/bilingualNormalizer';
import type { Locale } from './translations';

const TRANSLATED_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

function shouldSkipElement(el: Element | null): boolean {
  if (!el) return true;
  if (el.closest('[data-no-auto-i18n="true"], code, pre, script, style, .cm-editor, .bn-editor')) {
    return true;
  }
  const tag = el.tagName;
  return tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE';
}

function isTableHeaderNode(el: Element | null): boolean {
  return Boolean(el?.closest('thead th'));
}

export const BilingualSyncEffect: React.FC<{ locale: Locale }> = ({ locale }) => {
  const originalTextMap = useRef<WeakMap<Text, string>>(new WeakMap());
  const originalAttrMap = useRef<WeakMap<Element, Partial<Record<string, string>>>>(new WeakMap());
  const trackedNodes = useRef<Set<Text>>(new Set());
  const trackedElements = useRef<Set<Element>>(new Set());

  useEffect(() => {
    const restoreAll = () => {
      trackedNodes.current.forEach((node) => {
        if (!node.isConnected) return;
        const orig = originalTextMap.current.get(node);
        if (typeof orig === 'string' && node.nodeValue !== orig) {
          node.nodeValue = orig;
        }
      });
      trackedElements.current.forEach((el) => {
        if (!el.isConnected) return;
        const saved = originalAttrMap.current.get(el);
        if (!saved) return;
        for (const attr of TRANSLATED_ATTRS) {
          const origVal = saved[attr];
          if (typeof origVal === 'string' && el.getAttribute(attr) !== origVal) {
            el.setAttribute(attr, origVal);
          }
        }
      });
      trackedNodes.current.clear();
      trackedElements.current.clear();
      originalTextMap.current = new WeakMap();
      originalAttrMap.current = new WeakMap();
    };

    let applying = false;
    const unseenViStrings = new Set<string>();
    let fetchTimer: number | null = null;

    const flushRemoteNormalize = () => {
      if (locale !== 'en' || unseenViStrings.size === 0) return;
      const batch = Array.from(unseenViStrings).slice(0, 20);
      unseenViStrings.clear();
      void normalizeBatchAsync(batch, 'body');
    };

    const scheduleRemoteNormalize = () => {
      if (fetchTimer !== null) return;
      fetchTimer = window.setTimeout(() => {
        fetchTimer = null;
        flushRemoteNormalize();
      }, 280);
    };

    const processTextNode = (node: Text) => {
      if (!node.isConnected || shouldSkipElement(node.parentElement)) return;
      const current = node.nodeValue ?? '';
      if (!current.trim()) return;

      const isHeader = isTableHeaderNode(node.parentElement);
      // Corporate Standard: even in VI mode, keep <thead><th> headers in English; in EN mode translate everything
      if (locale === 'vi' && !isHeader) return;

      const next = normalizeSync(current, locale, isHeader ? 'header' : 'body');
      if (locale === 'en' && hasVietnameseChars(next)) {
        unseenViStrings.add(current.trim());
        scheduleRemoteNormalize();
      }
      if (next === current) return;
      if (!originalTextMap.current.has(node)) {
        originalTextMap.current.set(node, current);
        trackedNodes.current.add(node);
      }
      node.nodeValue = next;
    };

    const processElementAttrs = (el: Element) => {
      if (locale !== 'en' || !el.isConnected || shouldSkipElement(el)) return;
      let saved = originalAttrMap.current.get(el);
      for (const attr of TRANSLATED_ATTRS) {
        const val = el.getAttribute(attr);
        if (!val) continue;
        const next = normalizeSync(val, 'en', 'body');
        if (next === val) continue;
        if (!saved) {
          saved = {};
          originalAttrMap.current.set(el, saved);
          trackedElements.current.add(el);
        }
        if (!(attr in saved)) saved[attr] = val;
        el.setAttribute(attr, next);
      }
    };

    const walkSubtree = (root: Node) => {
      if (applying || !root) return;
      applying = true;
      try {
        if (root.nodeType === Node.TEXT_NODE) {
          processTextNode(root as Text);
          return;
        }
        if (root instanceof Element) processElementAttrs(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
        let cur: Node | null = walker.currentNode;
        while (cur) {
          if (cur.nodeType === Node.TEXT_NODE) processTextNode(cur as Text);
          else if (cur instanceof Element) processElementAttrs(cur);
          cur = walker.nextNode();
        }
      } finally {
        applying = false;
      }
    };

    if (locale === 'vi') restoreAll();
    walkSubtree(document.body);

    const unsubscribe = subscribeNormalizedCache(() => walkSubtree(document.body));
    let pendingTimer: number | null = null;
    const queuedRoots = new Set<Node>();
    const observer = new MutationObserver((mutations) => {
      if (applying) return;
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target) queuedRoots.add(m.target);
        else if (m.type === 'childList') m.addedNodes.forEach((n) => queuedRoots.add(n));
      }
      if (queuedRoots.size === 0 || pendingTimer !== null) return;
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        const batch = Array.from(queuedRoots);
        queuedRoots.clear();
        for (const node of batch) walkSubtree(node);
      }, 45);
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });

    return () => {
      unsubscribe();
      observer.disconnect();
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      if (fetchTimer !== null) window.clearTimeout(fetchTimer);
    };
  }, [locale]);

  return null;
};
