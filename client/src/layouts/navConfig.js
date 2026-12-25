import {
  LayoutDashboard,
  Megaphone,
  Target,
  Wrench,
  Users,
  BarChart3,
  Wallet,
  GraduationCap,
  History,
  Eye,
  TrendingUp,
  Award,
  GitCompare,
  FileText,
  ShieldCheck,
  Sliders,
  Server,
  ClipboardList,
  Settings,
} from 'lucide-react';

export const STUDENT_NAV = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    path: '/student',
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    icon: Megaphone,
    children: [
      { label: 'All Campaigns', path: '/student/campaigns' },
      { label: 'Campaign Groups', path: '/student/campaigns/groups' },
      { label: 'Ad Groups', path: '/student/campaigns/ad-groups' },
      { label: 'Ads', path: '/student/campaigns/ads' },
      { label: 'Assets', path: '/student/campaigns/assets' },
      { label: 'Experiments', path: '/student/campaigns/experiments' },
      { label: 'Drafts', path: '/student/campaigns/drafts' },
    ],
  },
  {
    id: 'goals',
    label: 'Goals & Measurement',
    icon: Target,
    children: [
      { label: 'Conversion Actions', path: '/student/goals/conversions' },
      { label: 'Conversion Reports', path: '/student/goals/reports' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools & Planning',
    icon: Wrench,
    children: [
      { label: 'Keyword Planner', path: '/student/tools/keyword-planner' },
      { label: 'Audience Planner', path: '/student/tools/audience-planner' },
      { label: 'Bid Simulator', path: '/student/tools/bid-simulator' },
      { label: 'Performance Forecasting', path: '/student/tools/forecasting' },
      { label: 'Ad Preview', path: '/student/tools/ad-preview' },
    ],
  },
  {
    id: 'targeting',
    label: 'Audiences, Keywords & Content',
    icon: Users,
    children: [
      { label: 'Keywords', path: '/student/targeting/keywords' },
      { label: 'Negative Keywords', path: '/student/targeting/negative-keywords' },
      { label: 'Search Terms', path: '/student/targeting/search-terms' },
      { label: 'Audiences', path: '/student/targeting/audiences' },
      { label: 'Demographics', path: '/student/targeting/demographics' },
      { label: 'Locations', path: '/student/targeting/locations' },
      { label: 'Devices', path: '/student/targeting/devices' },
    ],
  },
  {
    id: 'analytics',
    label: 'Analytics & Reports',
    icon: BarChart3,
    children: [
      { label: 'Campaign Performance', path: '/student/analytics/campaigns' },
      { label: 'Ad Performance', path: '/student/analytics/ads' },
      { label: 'Keyword Performance', path: '/student/analytics/keywords' },
      { label: 'Audience Performance', path: '/student/analytics/audiences' },
      { label: 'Geographic Performance', path: '/student/analytics/geographic' },
      { label: 'Custom Reports', path: '/student/analytics/custom' },
    ],
  },
  {
    id: 'billing',
    label: 'Billing & Virtual Budget',
    icon: Wallet,
    children: [
      { label: 'Virtual Wallet', path: '/student/billing/wallet' },
      { label: 'Budget Allocation', path: '/student/billing/budget' },
      { label: 'Transaction History', path: '/student/billing/transactions' },
      { label: 'Spending History', path: '/student/billing/spending' },
    ],
  },
  {
    id: 'learning',
    label: 'Learning Center',
    icon: GraduationCap,
    children: [
      { label: 'Digital Marketing Fundamentals', path: '/student/learning/fundamentals' },
      { label: 'Search Advertising', path: '/student/learning/search-ads' },
      { label: 'Display Advertising', path: '/student/learning/display-ads' },
      { label: 'Video Advertising', path: '/student/learning/video-ads' },
      { label: 'Keyword Research', path: '/student/learning/keyword-research' },
      { label: 'Audience Targeting', path: '/student/learning/audience-targeting' },
      { label: 'Bidding Strategies', path: '/student/learning/bidding' },
      { label: 'Campaign Optimisation', path: '/student/learning/optimisation' },
      { label: 'Practical Exercises', path: '/student/learning/exercises' },
    ],
  },
  {
    id: 'history',
    label: 'History & Settings',
    icon: History,
    children: [
      { label: 'Simulation History', path: '/student/history/simulations' },
      { label: 'Campaign Change History', path: '/student/history/changes' },
      { label: 'Account Settings', path: '/student/settings/account' },
      { label: 'Notifications', path: '/student/settings/notifications' },
    ],
  },
];

export const TEACHER_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/teacher' },
  { id: 'students', label: 'Student Management', icon: Users, path: '/teacher/students' },
  { id: 'profiles', label: 'Student Profiles', icon: Eye, path: '/teacher/profiles' },
  { id: 'learning', label: 'Learning Progress', icon: GraduationCap, path: '/teacher/learning' },
  { id: 'campaigns', label: 'Campaign Monitoring', icon: Megaphone, path: '/teacher/campaigns' },
  { id: 'simulation', label: 'Simulation Performance', icon: TrendingUp, path: '/teacher/simulation' },
  { id: 'wallet', label: 'Wallet Activity', icon: Wallet, path: '/teacher/wallet' },
  { id: 'exercises', label: 'Exercise Results', icon: Award, path: '/teacher/exercises' },
  { id: 'comparison', label: 'Student Comparison', icon: GitCompare, path: '/teacher/comparison' },
  { id: 'reports', label: 'Progress Reports', icon: FileText, path: '/teacher/reports' },
];

export const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/admin' },
  { id: 'teachers', label: 'Teacher Management', icon: ShieldCheck, path: '/admin/teachers' },
  { id: 'students', label: 'Student Management', icon: Users, path: '/admin/students' },
  { id: 'wallet-cfg', label: 'Wallet Configuration', icon: Wallet, path: '/admin/wallet-config' },
  { id: 'sim-cfg', label: 'Simulation Configuration', icon: Sliders, path: '/admin/simulation-config' },
  { id: 'monitoring', label: 'System Monitoring', icon: Server, path: '/admin/monitoring' },
  { id: 'audit', label: 'Audit Logs', icon: ClipboardList, path: '/admin/audit-logs' },
  { id: 'settings', label: 'Platform Settings', icon: Settings, path: '/admin/settings' },
];

export function getNavForRole(role) {
  if (role === 'teacher') return TEACHER_NAV;
  if (role === 'admin') return ADMIN_NAV;
  return STUDENT_NAV;
}
