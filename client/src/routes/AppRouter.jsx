import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../hooks/useAuth';

import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';

import { StudentOverview } from '../pages/student/StudentOverview';
import {
  AllCampaignsPage,
  CampaignGroupsPage,
  AdGroupsPage,
  AssetsPage,
  ExperimentsPage,
} from '../pages/student/CampaignsSectionPages';
import { AdStudioPage } from '../pages/student/AdStudioPage';
import { AdDetailsPage } from '../pages/student/AdDetailsPage';
import {
  ConversionActionsPage,
  ConversionReportsPage,
} from '../pages/student/GoalsMeasurementPage';
import {
  KeywordPlannerPage,
  AudiencePlannerPage,
  BidSimulatorPage,
  ForecastingPage,
  AdPreviewPage,
} from '../pages/student/ToolsPlanningPage';
import {
  KeywordsPage,
  NegativeKeywordsPage,
  SearchTermsPage,
  AudiencesPage,
  DemographicsPage,
  LocationsPage,
  DevicesPage,
} from '../pages/student/AudiencesKeywordsPage';
import { AnalyticsReportsPage } from '../pages/student/AnalyticsReportsPage';
import { BillingWalletPage } from '../pages/student/BillingWalletPage';
import { LearningCenterPage } from '../pages/student/LearningCenterPage';
import {
  SimulationHistoryPage,
  ChangeHistoryPage,
  AccountSettingsPage,
  NotificationsPage,
} from '../pages/student/HistorySettingsPage';

import {
  TeacherOverview,
  TeacherStudentsPage,
  TeacherLearningProgressPage,
  TeacherCampaignMonitoringPage,
  TeacherSimulationPerformancePage,
  TeacherWalletActivityPage,
  TeacherExerciseResultsPage,
  TeacherStudentComparisonPage,
  TeacherProgressReportsPage,
} from '../pages/teacher/TeacherPages';

import {
  AdminOverview,
  AdminTeachersPage,
  AdminStudentsPage,
  AdminWalletConfigPage,
  AdminSimulationConfigPage,
  AdminSystemMonitoringPage,
  AdminAuditLogsPage,
  AdminPlatformSettingsPage,
} from '../pages/admin/AdminPages';

function RootRedirect() {
  const { user, authLoading } = useAuth();
  if (authLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Student Workspace */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentOverview />} />
        <Route path="campaigns" element={<AllCampaignsPage />} />
        <Route path="campaigns/groups" element={<CampaignGroupsPage />} />
        <Route path="campaigns/ad-groups" element={<AdGroupsPage />} />
        <Route path="campaigns/ads/:adId" element={<AdDetailsPage />} />
        <Route path="campaigns/ads" element={<AdStudioPage />} />
        <Route path="campaigns/assets" element={<AssetsPage />} />
        <Route path="campaigns/experiments" element={<ExperimentsPage />} />
        <Route path="campaigns/drafts" element={<AllCampaignsPage draftsOnly />} />

        <Route path="goals/conversions" element={<ConversionActionsPage />} />
        <Route path="goals/reports" element={<ConversionReportsPage />} />

        <Route path="tools/keyword-planner" element={<KeywordPlannerPage />} />
        <Route path="tools/audience-planner" element={<AudiencePlannerPage />} />
        <Route path="tools/bid-simulator" element={<BidSimulatorPage />} />
        <Route path="tools/forecasting" element={<ForecastingPage />} />
        <Route path="tools/ad-preview" element={<AdPreviewPage />} />

        <Route path="targeting/keywords" element={<KeywordsPage />} />
        <Route path="targeting/negative-keywords" element={<NegativeKeywordsPage />} />
        <Route path="targeting/search-terms" element={<SearchTermsPage />} />
        <Route path="targeting/audiences" element={<AudiencesPage />} />
        <Route path="targeting/demographics" element={<DemographicsPage />} />
        <Route path="targeting/locations" element={<LocationsPage />} />
        <Route path="targeting/devices" element={<DevicesPage />} />

        <Route path="analytics/campaigns" element={<AnalyticsReportsPage mode="campaigns" />} />
        <Route path="analytics/ads" element={<AnalyticsReportsPage mode="ads" />} />
        <Route path="analytics/keywords" element={<AnalyticsReportsPage mode="keywords" />} />
        <Route path="analytics/audiences" element={<AnalyticsReportsPage mode="audiences" />} />
        <Route path="analytics/geographic" element={<AnalyticsReportsPage mode="geographic" />} />
        <Route path="analytics/custom" element={<AnalyticsReportsPage mode="custom" />} />

        <Route path="billing/wallet" element={<BillingWalletPage section="wallet" />} />
        <Route path="billing/budget" element={<BillingWalletPage section="budget" />} />
        <Route path="billing/transactions" element={<BillingWalletPage section="transactions" />} />
        <Route path="billing/spending" element={<BillingWalletPage section="spending" />} />

        <Route path="learning/fundamentals" element={<LearningCenterPage activeSlug="fundamentals" />} />
        <Route path="learning/search-ads" element={<LearningCenterPage activeSlug="search-ads" />} />
        <Route path="learning/display-ads" element={<LearningCenterPage activeSlug="display-ads" />} />
        <Route path="learning/video-ads" element={<LearningCenterPage activeSlug="video-ads" />} />
        <Route path="learning/keyword-research" element={<LearningCenterPage activeSlug="keyword-research" />} />
        <Route path="learning/audience-targeting" element={<LearningCenterPage activeSlug="audience-targeting" />} />
        <Route path="learning/bidding" element={<LearningCenterPage activeSlug="bidding" />} />
        <Route path="learning/optimisation" element={<LearningCenterPage activeSlug="optimisation" />} />
        <Route path="learning/exercises" element={<LearningCenterPage activeSlug="exercises" />} />

        <Route path="history/simulations" element={<SimulationHistoryPage />} />
        <Route path="history/changes" element={<ChangeHistoryPage />} />
        <Route path="settings/account" element={<AccountSettingsPage />} />
        <Route path="settings/notifications" element={<NotificationsPage />} />
      </Route>

      {/* Teacher Workspace */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['teacher']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<TeacherOverview />} />
        <Route path="students" element={<TeacherStudentsPage mode="management" />} />
        <Route path="profiles" element={<TeacherStudentsPage mode="profiles" />} />
        <Route path="learning" element={<TeacherLearningProgressPage />} />
        <Route path="campaigns" element={<TeacherCampaignMonitoringPage />} />
        <Route path="simulation" element={<TeacherSimulationPerformancePage />} />
        <Route path="wallet" element={<TeacherWalletActivityPage />} />
        <Route path="exercises" element={<TeacherExerciseResultsPage />} />
        <Route path="comparison" element={<TeacherStudentComparisonPage />} />
        <Route path="reports" element={<TeacherProgressReportsPage />} />
      </Route>

      {/* Super Admin Workspace */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="teachers" element={<AdminTeachersPage />} />
        <Route path="students" element={<AdminStudentsPage />} />
        <Route path="wallet-config" element={<AdminWalletConfigPage />} />
        <Route path="simulation-config" element={<AdminSimulationConfigPage />} />
        <Route path="monitoring" element={<AdminSystemMonitoringPage />} />
        <Route path="audit-logs" element={<AdminAuditLogsPage />} />
        <Route path="settings" element={<AdminPlatformSettingsPage />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
