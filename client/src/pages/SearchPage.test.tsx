import React from 'react';
import SearchPage from './SearchPage';
import { act, fireEvent, render, screen, waitFor } from '../test-utils/render';
import { AuthPromptProvider } from '../context/AuthPromptContext';

const mockSearch = jest.fn();
const mockUseAuth = jest.fn();
const mockUseNotification = jest.fn();

jest.mock('../services/api', () => ({
  __esModule: true,
  default: {
    search: (...args: unknown[]) => mockSearch(...args),
  },
}));

jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

jest.mock('../context/NotificationContext', () => ({
  useNotification: () => mockUseNotification(),
}));

describe('SearchPage', () => {
  beforeEach(() => {
    mockSearch.mockReset();
    mockUseAuth.mockReset();
    mockUseNotification.mockReset();
    mockUseAuth.mockReturnValue({ user: null });
    mockUseNotification.mockReturnValue({
      toasts: [],
      addToast: jest.fn(),
      removeToast: jest.fn(),
    });
  });

  it('ignores late results after changing the search and clears the results on Escape', async () => {
    let completeFirst!: () => void;
    mockSearch.mockImplementationOnce(() => new Promise(resolve => {
      completeFirst = () => resolve({ topics: [{ _id: 'old', title: 'Stale result' }] });
    })).mockResolvedValue({ topics: [{ _id: 'new', title: 'Fresh result', friendlyUrl: 'fresh' }] });
    render(<AuthPromptProvider><SearchPage /></AuthPromptProvider>, { route: '/search?q=old' });
    const field = screen.getByRole('searchbox');
    fireEvent.change(field, { target: { value: 'new' } });
    fireEvent.submit(field.closest('form')!);
    await screen.findByText('Fresh result');
    await act(async () => { completeFirst(); });
    expect(screen.queryByText('Stale result')).not.toBeInTheDocument();
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(screen.getByRole('status')).toHaveTextContent('Fresh result');
    fireEvent.keyDown(field, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Search results' })).not.toBeInTheDocument());
  });

  it('requests all-tab search and renders bucket sections with view-more links', async () => {
    mockSearch.mockResolvedValue({
      tab: 'all',
      content: 'all',
      results: true,
      topics: [{ _id: 't1', title: 'Topic One', friendlyUrl: 'topic-one' }],
      arguments: [{ _id: 'a1', title: 'Argument One', friendlyUrl: 'argument-one' }],
      questions: [],
      answers: [],
      artifacts: [],
      issues: [],
      opinions: [],
      topicsMore: true,
      argumentsMore: true,
    });

    render(<AuthPromptProvider><SearchPage /></AuthPromptProvider>, { route: '/search?q=truth' });

    await waitFor(() => {
      expect(mockSearch).toHaveBeenCalledWith('truth', {
        tab: 'all', content: 'all', relationship: 'any', evidence: 'all', view: 'wiki',
      });
    });

    expect(screen.getByRole('tab', { name: /all/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /topics/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^facts \(1\)$/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /^comments \(0\)$/i })).toBeInTheDocument();
    expect(screen.getByText(/topic one/i)).toBeInTheDocument();
    expect(screen.getByText(/argument one/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /view more/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('passes tab/content from query params and renders scoped radios for authenticated users', async () => {
    mockUseAuth.mockReturnValue({ user: { _id: 'u1', username: 'demo' } });
    mockSearch.mockResolvedValue({
      tab: 'topics',
      content: 'journal',
      results: true,
      topics: [{ _id: 't2', title: 'Journal Topic', friendlyUrl: 'journal-topic' }],
      arguments: [],
      questions: [],
      answers: [],
      artifacts: [],
      issues: [],
      opinions: [],
    });

    render(<AuthPromptProvider><SearchPage /></AuthPromptProvider>, { route: '/search?q=journal&tab=topics&content=diary' });

    await waitFor(() => {
      expect(mockSearch).toHaveBeenCalledWith('journal', {
        tab: 'topics', content: 'journal', relationship: 'any', evidence: 'all', view: 'wiki',
      });
    });

    expect(screen.getByLabelText(/all content/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/public wiki/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/my journal/i)).toBeInTheDocument();
    expect(screen.getByText(/journal topic/i)).toBeInTheDocument();
  });

  it('restores graph filters from the URL and keeps them shareable', async () => {
    mockSearch.mockResolvedValue({ ...emptySearchResponse(), tab: 'topics', results: false });

    render(<AuthPromptProvider><SearchPage /></AuthPromptProvider>, { route: '/search?q=records&tab=topics&relationship=refutes&evidence=linked' });

    await waitFor(() => expect(mockSearch).toHaveBeenCalledWith('records', {
      tab: 'topics', content: 'all', relationship: 'refutes', evidence: 'linked', view: 'wiki',
    }));
    expect(screen.getByLabelText(/evidence relationship/i)).toHaveValue('refutes');
    expect(screen.getByLabelText(/evidence state/i)).toHaveValue('linked');
    expect(screen.getByText(/graph filter active/i)).toBeInTheDocument();
  });
});

function emptySearchResponse() {
  return {
    tab: 'all', content: 'all', results: false, topics: [], arguments: [], questions: [],
    answers: [], artifacts: [], issues: [], opinions: [],
  };
}
