import { entryListScope, replyPageOptions } from '../../server/src/controllers/api/entryListScope';
import { answerQuestionId } from '../../server/src/utils/answerParent';
import constants from '../../server/src/models/constants';

describe('entry list parent filters', () => {
  const types = constants.OBJECT_TYPES;

  it('finds answers stored under either question reference', () => {
    expect(entryListScope('answer', { question: 'q' })).toEqual({
      $or: [{ questionId: 'q' }, { questionId: null, ownerType: types.question, ownerId: 'q' }],
    });
  });

  it('uses legacy question owners only when a modern parent is absent', () => {
    expect(answerQuestionId({ ownerType: types.question, ownerId: 'previous' })).toBe('previous');
    expect(answerQuestionId({ ownerType: types.question, ownerId: 'previous', questionId: 'new' })).toBe('new');
    expect(answerQuestionId({ ownerType: types.issue, ownerId: 'issue' })).toBeUndefined();
  });

  it('requests one extra reply with deterministic ordering and a bounded page offset', () => {
    expect(replyPageOptions('2')).toEqual({ limit: 51, skip: 50, sort: { editDate: -1, _id: -1 } });
    for (const page of [undefined, '-2', '1.5', 'Infinity', 'foo']) expect(replyPageOptions(page).skip).toBe(0);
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
