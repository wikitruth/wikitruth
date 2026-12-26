import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router';
import { scopedCreatePath } from '../utils/entryListScope';
import apiService from '../services/api';
import type { Topic } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import TopicEntryRow from '../components/EntryRow/TopicEntryRow';
import Breadcrumb from '../components/common/Breadcrumb';
import PageHeader from '../components/common/PageHeader';
import Pagination from '../components/common/Pagination';
import Input from '../components/Form/Input';
import PageMeta from '../components/common/PageMeta';
import ContentViewFilter, { type ViewMode } from '../components/common/ContentViewFilter';
import EmptyState from '../components/common/EmptyState';
import Select from '../components/Form/Select';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { ContentVisibilityScope } from '../context/ContentVisibilityContext';
import { usePageContentVisibility } from '../hooks/usePageContentVisibility';

interface TopicsApiResponse {
  topics?: Topic[];
  topic?: Topic | null;
}

const TopicsPage: React.FC = () => {
  const { id } = useParams();
  const { searchParams, override: viewMode, effectiveView, defaultLabel, setOverride } = usePageContentVisibility();
  const topicId = searchParams.get('topic') || id;
  
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('editDate');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  const { addToast } = useNotification();
  const { user, activeRole } = useAuth();

  const toTimestamp = (value?: Date) => (value ? new Date(value).getTime() : 0);

  const fetchTopics = useCallback(async () => {
    try {
      const result = (await apiService.getTopics(topicId, effectiveView)) as TopicsApiResponse;
      setTopics(result.topics || []);
      setTopic(result.topic || null);
      setLoading(false);
    } catch {
      addToast('danger', 'Failed to load topics');
      setLoading(false);
    }
  }, [addToast, effectiveView, topicId]);

  useEffect(() => {
    void fetchTopics();
  }, [fetchTopics]);

  // Filter and sort topics
  const filteredAndSortedTopics = React.useMemo(() => {
    let filtered = topics;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.title?.toLowerCase().includes(query) ||
          t.description?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        case 'editDate':
          return toTimestamp(b.editDate) - toTimestamp(a.editDate);
        case 'createDate':
          return toTimestamp(b.createDate) - toTimestamp(a.createDate);
        default:
          return 0;
      }
    });

    return sorted;
  }, [topics, searchQuery, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedTopics.length / itemsPerPage);
  const paginatedTopics = filteredAndSortedTopics.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return <LoadingSpinner message="Loading topics..." />;
  }

  // Build breadcrumb items
  const breadcrumbItems = [
    { title: 'Home', url: '/' },
    { title: 'Topics', active: true },
  ];

  if (topic) {
    breadcrumbItems[1].active = false;
    breadcrumbItems[1].url = '/topics';
    breadcrumbItems.push({ title: topic.title, active: true });
  }

  return (
    <ContentVisibilityScope view={effectiveView}><div>
      <PageMeta title="Topics" description="Browse and explore topics" />
      <Breadcrumb items={breadcrumbItems} />
      
      <PageHeader
        title={topic?.title || 'Topics'}
        subtitle={topic?.description}
        icon="folder-open"
        iconColor="text-success-x"
        actions={
          user && activeRole !== 'reader' ? (
            <Link to={scopedCreatePath('/topics/create', 'topic', topicId)} className="btn btn-success">
              <i className="fa fa-plus"></i> New Topic
            </Link>
          ) : undefined
        }
      />

      {/* Search and Filter */}
      <div className="panel panel-default" style={{ marginBottom: '20px' }}>
        <div className="panel-body">
          <div className="row">
            <div className="col-md-8">
              <Input
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1); // Reset to first page on search
                }}
                placeholder="Search topics..."
                className="input-lg"
              />
            </div>
            <div className="col-md-4">
              <Select
                name="sortBy"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                options={[
                  { value: 'editDate', label: 'Recently Updated' },
                  { value: 'createDate', label: 'Recently Created' },
                  { value: 'title', label: 'Title (A-Z)' },
                ]}
                label="Sort by"
              />
            </div>
          </div>
          <div className="row" style={{ marginTop: '10px' }}>
            <div className="col-md-12">
              <ContentViewFilter value={viewMode as ViewMode} onChange={setOverride} defaultLabel={defaultLabel} />
            </div>
          </div>
        </div>
      </div>

      {/* Results count */}
      {searchQuery && (
        <div style={{ marginBottom: '10px' }}>
          <span className="text-muted">
            Found {filteredAndSortedTopics.length} topic(s)
          </span>
        </div>
      )}

      {/* Topics list */}
      {paginatedTopics.length > 0 ? (
        <>
          <ul className="list-group wt-list">
            <li className="list-group-item highlight">
              <i className="fa fa-folder-open text-success-x" aria-hidden="true"></i>
              <div>
                Topics
                {filteredAndSortedTopics.length > 0 && (
                  <span className="wt-label label label-default">{filteredAndSortedTopics.length}</span>
                )}
              </div>
            </li>
            {paginatedTopics.map((t) => (
              <TopicEntryRow
                key={t._id}
                topic={t}
                subtitle={true}
                labels={true}
              />
            ))}
          </ul>

          {/* Pagination */}
          {totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          )}
        </>
      ) : (
        <EmptyState
          icon="folder-open"
          title={searchQuery ? `No topics found matching "${searchQuery}"` : 'No topics yet'}
          description={searchQuery ? 'Try adjusting your search terms.' : 'Be the first to create a topic.'}
          action={!searchQuery && user && activeRole !== 'reader' ? <Link to={scopedCreatePath('/topics/create', 'topic', topicId)} className="btn btn-primary"><i className="fa fa-plus"></i> Create Topic</Link> : undefined}
        />
      )}
    </div></ContentVisibilityScope>
  );
};

export default TopicsPage;
