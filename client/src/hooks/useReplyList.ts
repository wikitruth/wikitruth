import { useEffect, useState } from 'react';
import apiService from '../services/api';
import type { LegacyEntity } from '../types/legacy';
import type { EntryParent } from '../utils/entryListScope';

type ReplyScope = {
  kind: 'answers' | 'opinions';
  parent: EntryParent;
  id?: string;
  view: string;
  classification?: string;
};

export function useReplyList({ kind, parent, id, view, classification }: ReplyScope) {
  const scope = JSON.stringify([kind, parent, id, view, classification]);
  const [request, setRequest] = useState({ scope, page: 1, attempt: 0 });
  const [result, setResult] = useState({ rows: [] as LegacyEntity[], hasMore: false });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const { page, attempt } = request;
  if (request.scope !== scope) {
    setRequest({ scope, page: 1, attempt: 0 });
    setResult({ rows: [], hasMore: false });
    setFailed(false);
    setLoading(true);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    const response = kind === 'answers'
      ? apiService.getAnswers(id, view, page)
      : apiService.getOpinions(id, view, classification, parent, page);
    void response.then(data => {
      if (!active) return;
      setResult(previous => {
        const existing = page > 1 ? previous.rows : [];
        const rows = new Map(existing.map(row => [row._id, row]));
        for (const row of data[kind] || []) rows.set(row._id, row);
        return { rows: [...rows.values()], hasMore: !!data.hasMore };
      });
    }).catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt, classification, id, kind, page, parent, view]);

  return {
    ...result,
    loading,
    failed,
    loadMore: () => setRequest({ scope, page: failed ? page : page + 1, attempt: attempt + 1 }),
  };
}
