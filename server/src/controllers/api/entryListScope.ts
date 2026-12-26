import constants from '../../models/constants';

const owners = ['topic', 'argument', 'question', 'answer', 'issue', 'opinion', 'artifact'] as const;
type EntryType = typeof owners[number];

/** Match the parent relationship used by the corresponding entry's preview. */
export function entryListScope(kind: EntryType, params: Record<string, unknown>): Record<string, unknown> {
  const types = constants.OBJECT_TYPES;
  if (kind === 'answer') {
    // Modern answers store questionId. Older imports used the owner pair.
    const id = typeof params.question === 'string' ? params.question.trim() : '';
    return {
      $or: [
        { questionId: id || { $ne: null } },
        { ownerType: types.question, ...(id ? { ownerId: id } : {}) },
      ],
    };
  }
  const parent = owners.find(key => typeof params[key] === 'string' && String(params[key]).trim());
  if (!parent) {
    return kind === 'issue' || kind === 'opinion' || kind === 'question' || kind === 'argument'
      ? { ownerType: { $in: owners.map(key => types[key]) } }
      : { ownerType: types.topic };
  }
  const id = String(params[parent]).trim();
  if (kind === parent && (kind === 'opinion' || kind === 'artifact' || kind === 'argument')) {
    return { parentId: id };
  }
  return { ownerType: types[parent], ownerId: id, ...(kind === 'opinion' ? { parentId: null } : {}) };
}
