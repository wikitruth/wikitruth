import React, { lazy } from 'react';
import { CivicTenantProvider } from '../context/CivicTenantContext';
import ProtectedRoute, { type ProtectedRole } from '../components/Auth/ProtectedRoute';

const HomePage = lazy(() => import('../pages/HomePage'));
const ExplorePage = lazy(() => import('../pages/ExplorePage'));
const LoginPage = lazy(() => import('../pages/Auth/LoginPage'));
const SignupPage = lazy(() => import('../pages/Auth/SignupPage'));
const ForgotPasswordPage = lazy(() => import('../pages/Auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/Auth/ResetPasswordPage'));
const LogoutPage = lazy(() => import('../pages/Auth/LogoutPage'));
const AuthContinuePage = lazy(() => import('../pages/Auth/AuthContinuePage'));
const AuthHandoffPage = lazy(() => import('../pages/Auth/AuthHandoffPage'));
const AccountPage = lazy(() => import('../pages/Account/AccountPage'));
const OnboardingPage = lazy(() => import('../pages/Account/OnboardingPage'));
const SettingsPage = lazy(() => import('../pages/Account/SettingsPage'));
const VerificationPage = lazy(() => import('../pages/Account/VerificationPage'));
const PrivacyPage = lazy(() => import('../pages/Account/PrivacyPage'));
const AdminDashboard = lazy(() => import('../pages/Admin/AdminDashboard'));
const PeopleOperationsPage = lazy(() => import('../pages/Admin/People/PeopleOperationsPage'));
const UsersList = lazy(() => import('../pages/Admin/Users/UsersList'));
const UserDetails = lazy(() => import('../pages/Admin/Users/UserDetails'));
const AccountsList = lazy(() => import('../pages/Admin/Accounts/AccountsList'));
const AccountDetails = lazy(() => import('../pages/Admin/Accounts/AccountDetails'));
const AdminsList = lazy(() => import('../pages/Admin/Administrators/AdminsList'));
const AdminDetails = lazy(() => import('../pages/Admin/Administrators/AdminDetails'));
const GroupsList = lazy(() => import('../pages/Admin/AdminGroups/GroupsList'));
const GroupDetails = lazy(() => import('../pages/Admin/AdminGroups/GroupDetails'));
const CategoriesList = lazy(() => import('../pages/Admin/Categories/CategoriesList'));
const CategoryDetails = lazy(() => import('../pages/Admin/Categories/CategoryDetails'));
const StatusesList = lazy(() => import('../pages/Admin/Statuses/StatusesList'));
const StatusDetails = lazy(() => import('../pages/Admin/Statuses/StatusDetails'));
const DBBackupPage = lazy(() => import('../pages/Admin/DBBackup/DBBackupPage'));
const AuditTimelinePage = lazy(() => import('../pages/Admin/Audit/AuditTimelinePage'));
const SignalsAppealsPage = lazy(() => import('../pages/Admin/ModerationSignals/SignalsAppealsPage'));
const TopicsPage = lazy(() => import('../pages/TopicsPage'));
const TopicCreatePage = lazy(() => import('../pages/TopicCreatePage'));
const TopicEntryPage = lazy(() => import('../pages/TopicEntryPage'));
const ArgumentsPage = lazy(() => import('../pages/ArgumentsPage'));
const ArgumentCreatePage = lazy(() => import('../pages/ArgumentCreatePage'));
const ArgumentEntryPage = lazy(() => import('../pages/ArgumentEntryPage'));
const QuestionsPage = lazy(() => import('../pages/QuestionsPage'));
const QuestionCreatePage = lazy(() => import('../pages/QuestionCreatePage'));
const QuestionEditPage = lazy(() => import('../pages/QuestionEditPage'));
const QuestionEntryPage = lazy(() => import('../pages/QuestionEntryPage'));
const IssuesPage = lazy(() => import('../pages/IssuesPage'));
const IssueCreatePage = lazy(() => import('../pages/IssueCreatePage'));
const IssueEditPage = lazy(() => import('../pages/IssueEditPage'));
const IssueEntryPage = lazy(() => import('../pages/IssueEntryPage'));
const OpinionsPage = lazy(() => import('../pages/OpinionsPage'));
const OpinionCreatePage = lazy(() => import('../pages/OpinionCreatePage'));
const OpinionEditPage = lazy(() => import('../pages/OpinionEditPage'));
const OpinionEntryPage = lazy(() => import('../pages/OpinionEntryPage'));
const AnswersPage = lazy(() => import('../pages/AnswersPage'));
const AnswerCreatePage = lazy(() => import('../pages/AnswerCreatePage'));
const AnswerEditPage = lazy(() => import('../pages/AnswerEditPage'));
const AnswerEntryPage = lazy(() => import('../pages/AnswerEntryPage'));
const ArtifactsPage = lazy(() => import('../pages/ArtifactsPage'));
const ArtifactCreatePage = lazy(() => import('../pages/ArtifactCreatePage'));
const ArtifactEditPage = lazy(() => import('../pages/ArtifactEditPage'));
const ArtifactEntryPage = lazy(() => import('../pages/ArtifactEntryPage'));
const GroupsPage = lazy(() => import('../pages/GroupsPage'));
const GroupsIndex = lazy(() => import('../pages/Groups/GroupsIndex'));
const GroupCreate = lazy(() => import('../pages/Groups/GroupCreate'));
const GroupPage = lazy(() => import('../pages/Groups/Group/GroupPage'));
const GroupPosts = lazy(() => import('../pages/Groups/Group/GroupPosts'));
const GroupMembers = lazy(() => import('../pages/Groups/Group/GroupMembers'));
const MembersPage = lazy(() => import('../pages/MembersPage'));
const ContributorsPage = lazy(() => import('../pages/Members/ContributorsPage'));
const ScreenersPage = lazy(() => import('../pages/Members/ScreenersPage'));
const ReviewersPage = lazy(() => import('../pages/Members/ReviewersPage'));
const AdministratorsPage = lazy(() => import('../pages/Members/AdministratorsPage'));
const ProfilePage = lazy(() => import('../pages/Members/Profile/ProfilePage'));
const ProfileSettings = lazy(() => import('../pages/Members/Profile/ProfileSettings'));
const ProfileTopics = lazy(() => import('../pages/Members/Profile/ProfileTopics'));
const ProfileJournal = lazy(() => import('../pages/Members/Profile/ProfileJournal'));
const ProfileContributions = lazy(() => import('../pages/Members/Profile/ProfileContributions'));
const ProfileFollowing = lazy(() => import('../pages/Members/Profile/ProfileFollowing'));
const PagesIndex = lazy(() => import('../pages/Members/Profile/Pages/PagesIndex'));
const PageCreate = lazy(() => import('../pages/Members/Profile/Pages/PageCreate'));
const PageView = lazy(() => import('../pages/Members/Profile/Pages/PageView'));
const ScreeningPage = lazy(() => import('../pages/Wiki/Screening/ScreeningPage'));
const ConvertPage = lazy(() => import('../pages/Wiki/Convert/ConvertPage'));
const SearchPage = lazy(() => import('../pages/SearchPage'));
const VisualizePage = lazy(() => import('../pages/VisualizePage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const AboutContentPage = lazy(() => import('../pages/AboutContentPage'));
const ContactPage = lazy(() => import('../pages/Contact/ContactPage'));
const HelpUsPage = lazy(() => import('../pages/HelpUs/HelpUsPage'));
const InstallPage = lazy(() => import('../pages/Install/InstallPage'));
const FastSwitchPage = lazy(() => import('../pages/FastSwitch/FastSwitchPage'));
const ClipboardPage = lazy(() => import('../pages/ClipboardPage'));
const CreateWizardPage = lazy(() => import('../pages/CreateWizardPage'));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'));
const EntryTimelinePage = lazy(() => import('../pages/EntryTimelinePage'));
const OutlineLinkPage = lazy(() => import('../pages/OutlineLinkPage'));
const VerdictsPage = lazy(() => import('../pages/Admin/Verdicts/VerdictsPage'));
const VerdictUpdatePage = lazy(() => import('../pages/Admin/Verdicts/VerdictUpdatePage'));
const ServerError500 = lazy(() => import('../pages/Errors/ServerError500'));
const ServiceUnavailable503 = lazy(() => import('../pages/Errors/ServiceUnavailable503'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const AnonymousContributionPage = lazy(() => import('../pages/AnonymousContributionPage'));
const AnonymousContributionsPage = lazy(() => import('../pages/Admin/AnonymousContributions/AnonymousContributionsPage'));
const CivicWorkspacePage = lazy(() => import('../pages/Civic/CivicWorkspacePage'));
const CivicRecordPage = lazy(() => import('../pages/Civic/CivicRecordPage'));
const CivicTenantsPage = lazy(() => import('../pages/Admin/CivicTenants/CivicTenantsPage'));
const CivicOperationsPage = lazy(() => import('../pages/Admin/CivicOperations/CivicOperationsPage'));
const PolicyCenterPage = lazy(() => import('../pages/PolicyCenterPage'));
const ApiClientsPage = lazy(() => import('../pages/Admin/ApiClients/ApiClientsPage'));
const KnowledgeHealthPage = lazy(() => import('../pages/Admin/KnowledgeHealth/KnowledgeHealthPage'));
const EmailOperationsPage = lazy(() => import('../pages/Admin/EmailOperations/EmailOperationsPage'));
const PrivacyRequestsPage = lazy(() => import('../pages/Admin/Privacy/PrivacyRequestsPage'));
const TransparencyPage = lazy(() => import('../pages/Transparency/TransparencyPage'));
const StructuredDebatePage = lazy(() => import('../pages/StructuredDebate/StructuredDebatePage'));

export interface AppRoute {
  path: string;
  element: React.ReactElement;
}

function protectedRoute(element: React.ReactElement, allowedRoles?: ProtectedRole[]): React.ReactElement {
  return <ProtectedRoute allowedRoles={allowedRoles}>{element}</ProtectedRoute>;
}

export const appRoutes: AppRoute[] = [
  { path: '/', element: <HomePage /> },
  { path: '/explore', element: <ExplorePage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/signup', element: <SignupPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/logout', element: <LogoutPage /> },
  { path: '/auth/continue', element: <AuthContinuePage /> },
  { path: '/auth/handoff', element: <AuthHandoffPage /> },
  { path: '/account', element: protectedRoute(<AccountPage />) },
  { path: '/account/onboarding', element: protectedRoute(<OnboardingPage />) },
  { path: '/account/settings', element: protectedRoute(<SettingsPage />) },
  { path: '/account/verification', element: protectedRoute(<VerificationPage />) },
  { path: '/account/privacy', element: protectedRoute(<PrivacyPage />) },
  { path: '/admin', element: protectedRoute(<AdminDashboard />, ['admin']) },
  { path: '/admin/people', element: protectedRoute(<PeopleOperationsPage />, ['admin']) },
  { path: '/admin/users', element: protectedRoute(<UsersList />, ['admin']) },
  { path: '/admin/users/:id', element: protectedRoute(<UserDetails />, ['admin']) },
  { path: '/admin/accounts', element: protectedRoute(<AccountsList />, ['admin']) },
  { path: '/admin/accounts/:id', element: protectedRoute(<AccountDetails />, ['admin']) },
  { path: '/admin/administrators', element: protectedRoute(<AdminsList />, ['admin']) },
  { path: '/admin/administrators/:id', element: protectedRoute(<AdminDetails />, ['admin']) },
  { path: '/admin/groups', element: protectedRoute(<GroupsList />, ['admin']) },
  { path: '/admin/groups/:id', element: protectedRoute(<GroupDetails />, ['admin']) },
  { path: '/admin/categories', element: protectedRoute(<CategoriesList />, ['admin']) },
  { path: '/admin/categories/:id', element: protectedRoute(<CategoryDetails />, ['admin']) },
  { path: '/admin/statuses', element: protectedRoute(<StatusesList />, ['admin']) },
  { path: '/admin/statuses/:id', element: protectedRoute(<StatusDetails />, ['admin']) },
  { path: '/admin/db-backup', element: protectedRoute(<DBBackupPage />, ['admin']) },
  { path: '/admin/system-operations', element: protectedRoute(<DBBackupPage />, ['admin']) },
  { path: '/admin/audit', element: protectedRoute(<AuditTimelinePage />, ['admin']) },
  { path: '/admin/moderation/signals', element: protectedRoute(<SignalsAppealsPage />, ['reviewer', 'admin']) },
  { path: '/admin/anonymous-contributions', element: protectedRoute(<AnonymousContributionsPage />, ['screener', 'reviewer', 'admin']) },
  { path: '/admin/civic-tenants', element: protectedRoute(<CivicTenantsPage />, ['admin']) },
  { path: '/admin/civic-operations', element: protectedRoute(<CivicTenantProvider><CivicOperationsPage /></CivicTenantProvider>) },
  { path: '/admin/api-clients', element: protectedRoute(<ApiClientsPage />, ['admin']) },
  { path: '/admin/knowledge-health', element: protectedRoute(<KnowledgeHealthPage />, ['reviewer', 'admin']) },
  { path: '/admin/email-operations', element: protectedRoute(<EmailOperationsPage />, ['admin']) },
  { path: '/admin/privacy-requests', element: protectedRoute(<PrivacyRequestsPage />, ['admin']) },
  { path: '/civic', element: <CivicTenantProvider><CivicWorkspacePage /></CivicTenantProvider> },
  { path: '/civic/:section', element: <CivicTenantProvider><CivicWorkspacePage /></CivicTenantProvider> },
  { path: '/civic/records/:id', element: <CivicTenantProvider><CivicRecordPage /></CivicTenantProvider> },
  { path: '/policies', element: <PolicyCenterPage /> },
  { path: '/transparency', element: <TransparencyPage /> },
  { path: '/structured-debates/new', element: protectedRoute(<StructuredDebatePage />, ['reviewer', 'admin']) },
  { path: '/structured-debates/:id', element: <StructuredDebatePage /> },
  { path: '/topics', element: <TopicsPage /> },
  { path: '/topics/create', element: protectedRoute(<TopicCreatePage />) },
  { path: '/topics/entry/:friendlyUrl/:id', element: <TopicEntryPage /> },
  { path: '/topics/entry/:id', element: <TopicEntryPage /> },
  { path: '/topics/entry/:friendlyUrl/:id/discussion', element: <TopicEntryPage /> },
  { path: '/topics/entry/:id/discussion', element: <TopicEntryPage /> },
  { path: '/topics/:friendlyUrl/:id', element: <TopicsPage /> },
  { path: '/arguments', element: <ArgumentsPage /> },
  { path: '/arguments/create', element: protectedRoute(<ArgumentCreatePage />) },
  { path: '/arguments/entry/:friendlyUrl/:id', element: <ArgumentEntryPage /> },
  { path: '/arguments/entry/:id', element: <ArgumentEntryPage /> },
  { path: '/arguments/entry/:friendlyUrl/:id/discussion', element: <ArgumentEntryPage /> },
  { path: '/arguments/entry/:id/discussion', element: <ArgumentEntryPage /> },
  { path: '/questions', element: <QuestionsPage /> },
  { path: '/questions/create', element: protectedRoute(<QuestionCreatePage />) },
  { path: '/questions/edit/:id', element: protectedRoute(<QuestionEditPage />) },
  { path: '/questions/entry/:friendlyUrl/:id', element: <QuestionEntryPage /> },
  { path: '/questions/entry/:friendlyUrl/:id/answers', element: <QuestionEntryPage /> },
  { path: '/questions/entry/:id/answers', element: <QuestionEntryPage /> },
  { path: '/questions/entry/:id/discussion', element: <QuestionEntryPage /> },
  { path: '/questions/entry/:friendlyUrl/:id/discussion', element: <QuestionEntryPage /> },
  { path: '/questions/entry/:id', element: <QuestionEntryPage /> },
  { path: '/issues', element: <IssuesPage /> },
  { path: '/issues/create', element: protectedRoute(<IssueCreatePage />) },
  { path: '/issues/edit/:id', element: protectedRoute(<IssueEditPage />) },
  { path: '/issues/entry/:friendlyUrl/:id', element: <IssueEntryPage /> },
  { path: '/issues/entry/:friendlyUrl/:id/discussion', element: <IssueEntryPage /> },
  { path: '/issues/entry/:id/discussion', element: <IssueEntryPage /> },
  { path: '/issues/entry/:id', element: <IssueEntryPage /> },
  { path: '/opinions', element: <OpinionsPage /> },
  { path: '/opinions/create', element: protectedRoute(<OpinionCreatePage />) },
  { path: '/opinions/edit/:id', element: protectedRoute(<OpinionEditPage />) },
  { path: '/opinions/entry/:friendlyUrl/:id', element: <OpinionEntryPage /> },
  { path: '/opinions/entry/:friendlyUrl/:id/discussion', element: <OpinionEntryPage /> },
  { path: '/opinions/entry/:id/discussion', element: <OpinionEntryPage /> },
  { path: '/opinions/entry/:id', element: <OpinionEntryPage /> },
  { path: '/comments', element: <OpinionsPage /> },
  { path: '/comments/create', element: protectedRoute(<OpinionCreatePage />) },
  { path: '/comments/entry/:friendlyUrl/:id', element: <OpinionEntryPage /> },
  { path: '/comments/entry/:id', element: <OpinionEntryPage /> },
  { path: '/comment/:friendlyUrl/:id', element: <OpinionEntryPage /> },
  { path: '/comment/:id', element: <OpinionEntryPage /> },
  { path: '/answers', element: <AnswersPage /> },
  { path: '/answers/create', element: protectedRoute(<AnswerCreatePage />) },
  { path: '/answers/edit/:id', element: protectedRoute(<AnswerEditPage />) },
  { path: '/answers/entry/:id', element: <AnswerEntryPage /> },
  { path: '/answers/entry/:id/discussion', element: <AnswerEntryPage /> },
  { path: '/artifacts', element: <ArtifactsPage /> },
  { path: '/artifacts/create', element: protectedRoute(<ArtifactCreatePage />) },
  { path: '/artifacts/edit/:id', element: protectedRoute(<ArtifactEditPage />) },
  { path: '/artifacts/entry/:friendlyUrl/:id', element: <ArtifactEntryPage /> },
  { path: '/artifacts/entry/:id', element: <ArtifactEntryPage /> },
  { path: '/artifacts/entry/:friendlyUrl/:id/discussion', element: <ArtifactEntryPage /> },
  { path: '/artifacts/entry/:id/discussion', element: <ArtifactEntryPage /> },
  { path: '/groups', element: <GroupsPage /> },
  { path: '/groups/index', element: <GroupsIndex /> },
  { path: '/groups/create', element: protectedRoute(<GroupCreate />) },
  { path: '/groups/:friendlyUrl/:id', element: <GroupPage /> },
  { path: '/groups/:friendlyUrl/:id/posts', element: <GroupPosts /> },
  { path: '/groups/:friendlyUrl/:id/members', element: <GroupMembers /> },
  { path: '/groups/:id', element: <GroupPage /> },
  { path: '/groups/:id/posts', element: <GroupPosts /> },
  { path: '/groups/:id/members', element: <GroupMembers /> },
  { path: '/members', element: <MembersPage /> },
  { path: '/members/contributors', element: <ContributorsPage /> },
  { path: '/members/screeners', element: <ScreenersPage /> },
  { path: '/members/reviewers', element: <ReviewersPage /> },
  { path: '/members/administrators', element: <AdministratorsPage /> },
  { path: '/members/:username', element: <ProfilePage /> },
  { path: '/members/profile', element: protectedRoute(<ProfilePage />) },
  { path: '/members/profile/settings', element: protectedRoute(<ProfileSettings />) },
  { path: '/members/:username/topics', element: <ProfileTopics /> },
  { path: '/members/profile/topics', element: protectedRoute(<ProfileTopics />) },
  { path: '/members/:username/journal', element: <ProfileJournal /> },
  { path: '/members/profile/journal', element: protectedRoute(<ProfileJournal />) },
  { path: '/members/:username/diary', element: <ProfileJournal /> },
  { path: '/members/profile/diary', element: protectedRoute(<ProfileJournal />) },
  { path: '/members/:username/contributions', element: <ProfileContributions /> },
  { path: '/members/profile/contributions', element: protectedRoute(<ProfileContributions />) },
  { path: '/members/:username/following', element: <ProfileFollowing /> },
  { path: '/members/profile/following', element: protectedRoute(<ProfileFollowing />) },
  { path: '/members/profile/pages', element: protectedRoute(<PagesIndex />) },
  { path: '/members/profile/pages/create', element: protectedRoute(<PageCreate />) },
  { path: '/members/:username/pages/:id', element: <PageView /> },
  { path: '/members/profile/pages/:id', element: protectedRoute(<PageView />) },
  { path: '/screening', element: protectedRoute(<ScreeningPage />, ['screener', 'reviewer', 'admin']) },
  { path: '/convert', element: protectedRoute(<ConvertPage />, ['admin']) },
  { path: '/search', element: <SearchPage /> },
  { path: '/visualize', element: <VisualizePage /> },
  { path: '/visualize/topic/:id', element: <VisualizePage /> },
  { path: '/visualize/topic/:friendlyUrl/:id', element: <VisualizePage /> },
  { path: '/about', element: <AboutPage /> },
  { path: '/about/:id', element: <AboutContentPage /> },
  { path: '/contact', element: <ContactPage /> },
  { path: '/help-us', element: <HelpUsPage /> },
  { path: '/install', element: <InstallPage /> },
  { path: '/fast-switch', element: <FastSwitchPage /> },
  { path: '/create', element: <CreateWizardPage /> },
  { path: '/contribute', element: <AnonymousContributionPage /> },
  { path: '/clipboard', element: <ClipboardPage /> },
  { path: '/notifications', element: protectedRoute(<NotificationsPage />) },
  { path: '/timeline', element: <EntryTimelinePage /> },
  { path: '/outline/link', element: protectedRoute(<OutlineLinkPage />) },
  { path: '/admin/verdicts', element: protectedRoute(<VerdictsPage />, ['reviewer', 'admin']) },
  { path: '/admin/verdicts/:id', element: protectedRoute(<VerdictUpdatePage />, ['reviewer', 'admin']) },
  { path: '/500', element: <ServerError500 /> },
  { path: '/503', element: <ServiceUnavailable503 /> },
  { path: '*', element: <NotFoundPage /> },
];
