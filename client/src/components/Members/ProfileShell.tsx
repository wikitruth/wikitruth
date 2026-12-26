import React from 'react';
import { Link } from 'react-router';
import DeterministicAvatar from '../common/DeterministicAvatar';
import './profileShell.css';

type ProfileTab = 'overview' | 'contributions' | 'topics' | 'journal' | 'following' | 'pages' | 'settings';

interface ProfileShellProps {
  username: string;
  activeTab: ProfileTab;
  isOwnProfile: boolean;
  roles?: {
    screener?: boolean;
    reviewer?: boolean;
    admin?: string | boolean;
  };
  children: React.ReactNode;
}

const ProfileShell: React.FC<ProfileShellProps> = ({ username, activeTab, isOwnProfile, roles, children }) => {
  const baseProfilePath = isOwnProfile ? '/members/profile' : `/members/${encodeURIComponent(username)}`;
  const tabs: Array<{ id: ProfileTab; label: string; icon: string; ownOnly?: boolean }> = [
    { id: 'overview', label: 'About', icon: 'user-circle' },
    { id: 'contributions', label: 'Contributions', icon: 'folder-open' },
    { id: 'topics', label: 'Topics', icon: 'folder' },
    { id: 'journal', label: 'My Journal', icon: 'book', ownOnly: true },
    { id: 'following', label: 'Following', icon: 'rss' },
    { id: 'pages', label: 'My Pages', icon: 'file-text-o', ownOnly: true },
    { id: 'settings', label: 'Settings', icon: 'cog', ownOnly: true },
  ];

  return (
    <div>
      <h1 className="page-header wt-header wt-profile-header" title={username}>
        <DeterministicAvatar seed={username} label={username} size={72} className="wt-profile-avatar" />
        <br />
        <span className="wt-profile-name">{username}</span>
        {roles ? <div>
          Contributor
          {roles?.screener ? ' • Screener' : ''}
          {roles?.admin ? ' • Administrator' : ''}
          {roles?.reviewer ? ' • Reviewer' : ''}
        </div> : <div>{activeTab === 'journal' && !isOwnProfile ? 'Journal' : tabs.find(tab => tab.id === activeTab)?.label}</div>}
      </h1>

      <ul className="nav nav-tabs wt-tabs wt-profile-tabs" role="tablist" aria-label="Profile sections">
        {tabs.filter(tab => !tab.ownOnly || isOwnProfile).map(tab => (
          <li key={tab.id} role="presentation" className={activeTab === tab.id ? 'active' : ''}>
            <Link
              to={tab.id === 'overview' ? baseProfilePath : `${baseProfilePath}/${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <i className={`fa fa-${tab.icon}`} aria-hidden="true" /> {tab.label}
            </Link>
          </li>
        ))}
      </ul>

      {children}
    </div>
  );
};

export default ProfileShell;
