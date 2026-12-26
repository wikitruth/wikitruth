import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';

export function useSearchNavigation(results: unknown, disabled: boolean, setSearchQuery: (query: string) => void) {
  const resultsRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [focusedTitle, setFocusedTitle] = useState('');

  // Reset focused index when results change
  useEffect(() => {
    setFocusedIndex(-1);
  }, [results]);

  const getResultLinks = useCallback((): HTMLAnchorElement[] => {
    if (!resultsRef.current) return [];
    return Array.from(resultsRef.current.querySelectorAll('.wt-entry-row-title > a:first-child'));
  }, []);

  // Highlight and scroll to focused result
  useEffect(() => {
    if (!resultsRef.current) return;
    const links = getResultLinks();
    setFocusedTitle(links[focusedIndex]?.textContent || '');
    links.forEach((link, i) => {
      const item = link.closest('.wt-entry-row');
      if (!item) return;
      if (i === focusedIndex) {
        item.classList.add('wt-result-focused');
        item.scrollIntoView?.({ block: 'nearest' });
      } else {
        item.classList.remove('wt-result-focused');
      }
    });
  }, [focusedIndex, results, getResultLinks]);

  const handleSearchKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchQuery('');
      setFocusedIndex(-1);
      return;
    }
    if (disabled) return;
    const links = getResultLinks();
    if (!links.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex((prev) => Math.min(prev + 1, links.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && focusedIndex >= 0 && links[focusedIndex]) {
      e.preventDefault();
      links[focusedIndex].click();
    }
  };

  return { resultsRef, focusedIndex, setFocusedIndex, focusedTitle, handleSearchKeyDown };
}
