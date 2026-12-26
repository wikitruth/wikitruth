import React from 'react';
import type { useReplyList } from '../../hooks/useReplyList';

export default function ReplyListMore({ list, label }: { list: ReturnType<typeof useReplyList>; label: string }) {
  if (!list.hasMore && !list.failed) return null;
  return (
    <div className="text-center">
      {list.failed && <p className="text-danger" role="alert">Unable to load {label}.</p>}
      <button type="button" className="btn btn-default" disabled={list.loading && !list.failed} onClick={list.loadMore}>
        {list.failed ? 'Try again' : list.loading ? 'Loading...' : `Load more ${label}`}
      </button>
    </div>
  );
}
