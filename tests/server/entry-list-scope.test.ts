import { entryListScope } from '../../server/src/controllers/api/entryListScope';
import constants from '../../server/src/models/constants';

describe('entry list parent filters', () => {
  const types = constants.OBJECT_TYPES;

  it('finds answers stored under either question reference', () => {
    expect(entryListScope('answer', { question: 'q' })).toEqual({
      $or: [{ questionId: 'q' }, { ownerType: types.question, ownerId: 'q' }],
    });
  });

  it('selects the correct parent relation for nested entries', () => {
    for (const kind of ['artifact', 'argument', 'opinion'] as const) {
      expect(entryListScope(kind, { [kind]: 'parent' })).toEqual({ parentId: 'parent' });
    }
  });

  it('keeps top-level discussion separate from nested replies', () => {
    expect(entryListScope('opinion', { issue: 'i' })).toEqual({
      ownerType: types.issue, ownerId: 'i', parentId: null,
    });
    expect(entryListScope('issue', { answer: 'a' })).toEqual({ ownerType: types.answer, ownerId: 'a' });
    expect(entryListScope('question', { argument: 'f' })).toEqual({ ownerType: types.argument, ownerId: 'f' });
    expect(entryListScope('argument', { artifact: 's' })).toEqual({ ownerType: types.artifact, ownerId: 's' });
    expect(entryListScope('artifact', { topic: 't' })).toEqual({ ownerType: types.topic, ownerId: 't' });
  });
});
