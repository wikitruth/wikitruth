import { act, renderHook, waitFor } from '@testing-library/react';
import apiService from '../services/api';
import type { LegacyEntity } from '../types/legacy';
import { useReplyList } from './useReplyList';

jest.mock('../services/api', () => ({
  getAnswers: jest.fn(),
  getOpinions: jest.fn(),
}));

const answers = jest.mocked(apiService.getAnswers);
const opinions = jest.mocked(apiService.getOpinions);
const row = (_id: string) => ({ _id } as LegacyEntity);

describe('reply lists', () => {
  beforeEach(() => jest.resetAllMocks());

  it('preserves existing answers on error and retries the same page without duplicates', async () => {
    answers.mockResolvedValueOnce({ answers: [row('one')], hasMore: true })
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce({ answers: [row('one'), row('two')], hasMore: false });
    const { result } = renderHook(() => useReplyList({ kind: 'answers', parent: 'question', id: 'q', view: 'wiki' }));
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.rows).toEqual([row('one')]);
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.hasMore).toBe(false));
    expect(result.current.rows).toEqual([row('one'), row('two')]);
    expect(answers.mock.calls.map(call => call[2])).toEqual([1, 2, 2]);
  });

  it('discards late replies after navigating away and restarts each thread on page one', async () => {
    let resolve!: (data: { opinions: LegacyEntity[] }) => void;
    opinions.mockResolvedValueOnce({ opinions: [row('a')], hasMore: true })
      .mockReturnValueOnce(new Promise(done => { resolve = done; }))
      .mockResolvedValueOnce({ opinions: [row('b')] })
      .mockResolvedValueOnce({ opinions: [row('a')] });
    const { result, rerender } = renderHook((id: string) =>
      useReplyList({ kind: 'opinions', parent: 'artifact', id, view: 'wiki' }), { initialProps: 'first' });
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    act(() => result.current.loadMore());
    rerender('second');
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => resolve({ opinions: [row('late')] }));
    expect(result.current.rows).toEqual([row('b')]);
    rerender('first');
    await waitFor(() => expect(result.current.rows).toEqual([row('a')]));
    expect(opinions).toHaveBeenLastCalledWith('first', 'wiki', undefined, 'artifact', 1);
  });
});
