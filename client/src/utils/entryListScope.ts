const parents = ['topic', 'argument', 'question', 'answer', 'issue', 'opinion', 'artifact'] as const;
export type EntryParent = typeof parents[number];

export function listPath(collection: string, parent: EntryParent, id?: string, view?: string, classification?: string, page = 1) {
  const query = new URLSearchParams();
  if (id) query.set(parent, id);
  if (view) query.set('view', view);
  if (classification && classification !== 'all') query.set('classification', classification);
  if (page > 1) query.set('page', String(page));
  return query.size ? `/${collection}?${query.toString()}` : `/${collection}`;
}

export function listContext(params: URLSearchParams) {
  const parent = parents.find(key => params.get(key)?.trim()) || 'topic';
  const id = params.get(parent)?.trim() || undefined;
  return { parent, id };
}

export function scopedCreatePath(path: string, parent: EntryParent, id?: string): string {
  if (!id) return path;
  const query = new URLSearchParams();
  if (path === '/opinions/create') {
    query.set('parentId', id);
    query.set('parentType', parent);
  } else if (parent === 'argument' && path === '/arguments/create') {
    query.set('parentId', id);
  } else {
    query.set(parent, id);
  }
  return `${path}?${query.toString()}`;
}
