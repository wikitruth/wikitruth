import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useContentVisibility } from '../../context/ContentVisibilityContext';
import apiService from '../../services/api';
import type { Answer, Opinion } from '../../types';
import type { LegacyEntity } from '../../types/legacy';
import { scopedCreatePath, type EntryParent } from '../../utils/entryListScope';
import AnswerEntryRow from '../EntryRow/AnswerEntryRow';
import OpinionEntryRow from '../EntryRow/OpinionEntryRow';
import LoadingSpinner from '../LoadingSpinner';
import Alert from '../common/Alert';
import PageTabs from '../common/PageTabs';

interface EntrySectionsProps {
  kind: EntryParent;
  entry: LegacyEntity;
  tabs: React.ComponentProps<typeof PageTabs>['tabs'];
  children: React.ReactNode;
}

function Replies({ kind, id, answers }: { kind: EntryParent; id: string; answers: boolean }) {
  const { effectiveView } = useContentVisibility();
  const [rows, setRows] = useState<LegacyEntity[] | null>(null);
  const [error, setError] = useState(false);
  const label = answers ? 'answers' : 'comments';
  const create = scopedCreatePath(answers ? '/answers/create' : '/opinions/create', kind, id);

  useEffect(() => {
    let active = true;
    setRows(null);
    setError(false);
    const request = answers
      ? apiService.getAnswers(id, effectiveView)
      : apiService.getOpinions(id, effectiveView, undefined, kind);
    void request.then(data => {
      if (active) setRows((answers ? data.answers : data.opinions) || []);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [answers, effectiveView, id, kind]);

  if (error) return <Alert type="danger">Unable to load {label}. Please try again.</Alert>;
  if (!rows) return <LoadingSpinner message={`Loading ${label}...`} />;
  return (
    <section aria-label={answers ? 'Answers' : 'Comments'}>
      <p>
        {!rows.length ? `No ${label} yet. ` : null}
        <Link to={create}>{answers ? 'Add an answer' : rows.length ? 'Add a comment' : 'Start the discussion'}</Link>
      </p>
      {rows.length ? (
        <ul className="list-group wt-list">
          {rows.map(row => answers
            ? <AnswerEntryRow key={row._id} answer={row as unknown as Answer} />
            : <OpinionEntryRow key={row._id} opinion={row as unknown as Opinion} />)}
        </ul>
      ) : null}
    </section>
  );
}

export default function EntrySections({ kind, entry, tabs, children }: EntrySectionsProps) {
  const { pathname } = useLocation();
  const active = /\/discussion\/?$/.test(pathname) ? 'comments'
    : kind === 'question' && /\/answers\/?$/.test(pathname) ? 'answers' : 'details';
  const base = tabs.find(tab => tab.id === 'details')!.url;
  const sections = tabs.filter(tab => tab.id !== 'comments' && tab.id !== 'answers');
  if (kind === 'question') {
    sections.splice(1, 0, {
      id: 'answers', title: 'Answers', icon: 'check-circle-o', url: `${base}/answers`,
      count: entry.childrenCount?.answers?.accepted,
    });
  }
  sections.push({
    id: 'comments', title: 'Comments', icon: 'comments-o', url: `${base}/discussion`,
    count: entry.childrenCount?.opinions?.accepted,
  });

  return (
    <>
      <PageTabs tabs={sections} activeTab={active} variant="entry" />
      {active === 'details' ? children : (
        <Replies key={`${entry._id}-${active}`} kind={kind} id={entry._id} answers={active === 'answers'} />
      )}
    </>
  );
}
