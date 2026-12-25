import React, { useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Megaphone,
  GraduationCap,
  Award,
  Search,
  Download,
  Eye,
  Shield,
} from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button, inputClassName } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { BarComparisonChart, PerformanceAreaChart } from '../../components/charts/Charts';
import {
  TEACHER_STUDENTS,
  TEACHER_EXERCISE_RESULTS,
  TEACHER_WALLET_ACTIVITY,
} from '../../data/mockTeacherAdmin';
import { TIME_SERIES_PERFORMANCE } from '../../data/mockAnalyticsWalletLearning';
import { useToast } from '../../hooks/useToast';
import { formatCompactNumber, formatCurrency, formatPercent, formatRoas } from '../../utils/formatters';

function ReadOnlyBanner() {
  return (
    <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-950">
      <Shield className="h-4 w-4 text-indigo-600 shrink-0" />
      <span>
        <strong>Educator Read-Only Mode:</strong> You can inspect all student campaigns, simulation
        metrics, learning progress, and virtual wallet logs. Direct editing of student campaigns or
        transactions is restricted.
      </span>
    </div>
  );
}

export function TeacherOverview() {
  const navigate = useNavigate();
  const totalStudents = TEACHER_STUDENTS.length;
  const totalCampaigns = TEACHER_STUDENTS.reduce((s, st) => s + st.campaignsCount, 0);
  const activeCampaigns = TEACHER_STUDENTS.reduce((s, st) => s + (st.activeCampaigns || 0), 0);
  const avgProgress = totalStudents
    ? Math.round(TEACHER_STUDENTS.reduce((s, st) => s + st.learningProgress, 0) / totalStudents)
    : 0;
  const avgScore = totalStudents
    ? (TEACHER_STUDENTS.reduce((s, st) => s + st.avgExerciseScore, 0) / totalStudents).toFixed(1)
    : '0.0';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Instructor Cohort Overview"
        description="Monitor student campaign outcomes, learning progression, and practical lab mastery."
      />
      <ReadOnlyBanner />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Enrolled Students"
          value={totalStudents > 0 ? totalStudents : '—'}
          subtext={totalStudents > 0 ? 'Active cohorts' : 'No students enrolled'}
          icon={Users}
          accent="blue"
          onClick={() => navigate('/teacher/students')}
        />
        <StatCard
          label="Student Campaigns"
          value={totalStudents > 0 ? totalCampaigns : '—'}
          subtext={totalStudents > 0 ? `${activeCampaigns} currently active` : 'No campaign data'}
          icon={Megaphone}
          accent="indigo"
          onClick={() => navigate('/teacher/campaigns')}
        />
        <StatCard
          label="Avg. Curriculum Progress"
          value={totalStudents > 0 ? `${avgProgress}%` : '—'}
          subtext={totalStudents > 0 ? 'Module completion' : 'No progress data'}
          icon={GraduationCap}
          accent="emerald"
          onClick={() => navigate('/teacher/learning')}
        />
        <StatCard
          label="Avg. Exercise Score"
          value={totalStudents > 0 ? `${avgScore}%` : '—'}
          subtext={totalStudents > 0 ? 'Graded simulation labs' : 'No exercise results'}
          icon={Award}
          accent="amber"
          onClick={() => navigate('/teacher/exercises')}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Student ROAS & Learning Progress Comparison">
          <BarComparisonChart
            data={TEACHER_STUDENTS.map((s) => ({
              name: s.name.split(' ')[0],
              learningProgress: s.learningProgress,
              avgScore: s.avgExerciseScore,
            }))}
            xKey="name"
            bars={[
              { key: 'learningProgress', label: 'Learning Progress (%)', color: '#2563eb' },
              { key: 'avgScore', label: 'Exercise Score (%)', color: '#10b981' },
            ]}
          />
        </Card>

        <Card title="Cohort Simulation Click & Conversion Velocity">
          <PerformanceAreaChart
            data={TIME_SERIES_PERFORMANCE}
            xKey="date"
            series={[
              { key: 'clicks', label: 'Cohort Clicks', color: '#2563eb' },
              { key: 'conversions', label: 'Cohort Conversions', color: '#6366f1' },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}

export function TeacherStudentsPage({ mode = 'management' }) {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [cohortFilter, setCohortFilter] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState(
    mode === 'profiles' ? TEACHER_STUDENTS[0] : null
  );

  const filtered = useMemo(() => {
    return TEACHER_STUDENTS.filter((s) => {
      if (cohortFilter !== 'All' && !s.cohort.includes(cohortFilter)) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
      }
      return true;
    });
  }, [query, cohortFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'profiles' ? 'Student Profiles' : 'Student Management'}
        description="Inspect student cohorts, simulation performance, and virtual wallet standing."
      />
      <ReadOnlyBanner />

      <Card noPadding>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search student name or email..."
              className={`${inputClassName} pl-9`}
            />
          </div>
          <select
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="All">All Cohorts</option>
            <option value="Cohort A">Cohort A</option>
            <option value="Cohort B">Cohort B</option>
          </select>
        </div>

        <DataTable
          rows={filtered}
          columns={[
            {
              key: 'name',
              label: 'Student',
              render: (r) => (
                <div>
                  <p className="font-semibold text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.email}</p>
                </div>
              ),
            },
            { key: 'cohort', label: 'Cohort' },
            { key: 'status', label: 'Standing', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'learningProgress', label: 'Learning', align: 'right', render: (r) => `${r.learningProgress}%` },
            { key: 'campaignsCount', label: 'Campaigns', align: 'right' },
            { key: 'roas', label: 'ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
            { key: 'walletBalance', label: 'Virtual Bal.', align: 'right', render: (r) => formatCurrency(r.walletBalance) },
            {
              key: 'inspect',
              label: 'Inspect',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="secondary" icon={Eye} onClick={() => setSelectedStudent(r)}>
                  View Profile
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        isOpen={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        title={`Student Profile — ${selectedStudent?.name || ''}`}
        subtitle={`${selectedStudent?.cohort || ''} • Read-Only Inspection`}
        size="lg"
      >
        {selectedStudent && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">Learning Progress</p>
                <p className="text-lg font-bold text-slate-900">{selectedStudent.learningProgress}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">Avg. Exercise Score</p>
                <p className="text-lg font-bold text-emerald-700">{selectedStudent.avgExerciseScore}%</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">Simulated ROAS</p>
                <p className="text-lg font-bold text-blue-700">{formatRoas(selectedStudent.roas)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[11px] text-slate-500">Virtual Wallet</p>
                <p className="text-lg font-bold text-slate-900">{formatCurrency(selectedStudent.walletBalance)}</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Student Campaigns (Read-Only)
              </h4>
              <DataTable
                rows={selectedStudent.campaigns}
                columns={[
                  { key: 'name', label: 'Campaign', render: (c) => <span className="font-medium text-slate-900">{c.name}</span> },
                  { key: 'type', label: 'Type' },
                  { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
                  { key: 'ctr', label: 'CTR', align: 'right', render: (c) => formatPercent(c.ctr) },
                  { key: 'roas', label: 'ROAS', align: 'right', render: (c) => formatRoas(c.roas) },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function TeacherLearningProgressPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Cohort Learning Progress"
        description="Track module completion rates and identify students who may need coaching."
      />
      <ReadOnlyBanner />
      <Card title="Module Completion by Student">
        <BarComparisonChart
          data={TEACHER_STUDENTS.map((s) => ({
            name: s.name,
            completed: s.completedModules,
            remaining: s.totalModules - s.completedModules,
          }))}
          xKey="name"
          bars={[
            { key: 'completed', label: 'Completed Modules', color: '#10b981' },
            { key: 'remaining', label: 'Pending Modules', color: '#cbd5e1' },
          ]}
        />
      </Card>
      <Card noPadding>
        <DataTable
          rows={TEACHER_STUDENTS}
          columns={[
            { key: 'name', label: 'Student', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'cohort', label: 'Cohort' },
            { key: 'completedModules', label: 'Modules Done', align: 'right', render: (r) => `${r.completedModules} / ${r.totalModules}` },
            { key: 'learningProgress', label: 'Completion', align: 'right', render: (r) => `${r.learningProgress}%` },
            { key: 'lastActive', label: 'Last Active' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}

export function TeacherCampaignMonitoringPage() {
  const allStudentCampaigns = TEACHER_STUDENTS.flatMap((s) =>
    s.campaigns.map((c) => ({ ...c, studentName: s.name, cohort: s.cohort }))
  );
  const [typeFilter, setTypeFilter] = useState('All');

  const rows = allStudentCampaigns.filter((c) => typeFilter === 'All' || c.type === typeFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaign Monitoring"
        description="Read-only inspection of all active and paused campaigns across student accounts."
        actions={
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="All">All Channel Types</option>
            <option value="Search">Search</option>
            <option value="Display">Display</option>
            <option value="Video">Video</option>
            <option value="Shopping">Shopping</option>
            <option value="App">App</option>
            <option value="Demand Gen">Demand Gen</option>
          </select>
        }
      />
      <ReadOnlyBanner />
      <Card noPadding>
        <DataTable
          rows={rows}
          columns={[
            { key: 'studentName', label: 'Student', render: (r) => <span className="font-semibold text-slate-900">{r.studentName}</span> },
            { key: 'name', label: 'Campaign Name' },
            { key: 'type', label: 'Type' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'spent', label: 'Virtual Spend', align: 'right', render: (r) => formatCurrency(r.spent) },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
            { key: 'conversions', label: 'Conv.', align: 'right' },
            { key: 'roas', label: 'ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
          ]}
        />
      </Card>
    </div>
  );
}

export function TeacherSimulationPerformancePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Simulation Performance"
        description="Aggregate impression, click, conversion, and ROAS benchmarks across the cohort."
      />
      <ReadOnlyBanner />
      <Card title="Student Impressions vs. Conversions">
        <BarComparisonChart
          data={TEACHER_STUDENTS.map((s) => ({
            name: s.name.split(' ')[0],
            clicks: s.clicks,
            conversions: s.conversions,
          }))}
          xKey="name"
          bars={[
            { key: 'clicks', label: 'Simulated Clicks', color: '#2563eb' },
            { key: 'conversions', label: 'Conversions', color: '#10b981' },
          ]}
        />
      </Card>
      <Card noPadding>
        <DataTable
          rows={TEACHER_STUDENTS}
          columns={[
            { key: 'name', label: 'Student', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'impressions', label: 'Impressions', align: 'right', render: (r) => formatCompactNumber(r.impressions) },
            { key: 'clicks', label: 'Clicks', align: 'right', render: (r) => formatCompactNumber(r.clicks) },
            { key: 'ctr', label: 'CTR', align: 'right', render: (r) => formatPercent(r.ctr) },
            { key: 'conversions', label: 'Conversions', align: 'right' },
            { key: 'roas', label: 'Avg. ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
          ]}
        />
      </Card>
    </div>
  );
}

export function TeacherWalletActivityPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Wallet Activity"
        description="Read-only ledger of student virtual budget grants and simulated auction deductions."
      />
      <ReadOnlyBanner />
      <Card noPadding>
        <DataTable
          rows={TEACHER_WALLET_ACTIVITY}
          columns={[
            { key: 'student', label: 'Student', render: (r) => <span className="font-semibold text-slate-900">{r.student}</span> },
            { key: 'type', label: 'Transaction Type' },
            { key: 'note', label: 'Note' },
            {
              key: 'amount',
              label: 'Amount (INR)',
              align: 'right',
              render: (r) => (
                <span className={`font-bold ${r.amount >= 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                  {r.amount >= 0 ? `+${formatCurrency(r.amount)}` : formatCurrency(r.amount)}
                </span>
              ),
            },
            { key: 'balanceAfter', label: 'Balance After', align: 'right', render: (r) => formatCurrency(r.balanceAfter) },
            { key: 'date', label: 'Timestamp' },
          ]}
        />
      </Card>
    </div>
  );
}

export function TeacherExerciseResultsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Exercise Results"
        description="Review student scores across practical digital marketing simulation labs."
      />
      <ReadOnlyBanner />
      <Card noPadding>
        <DataTable
          rows={TEACHER_EXERCISE_RESULTS}
          columns={[
            { key: 'student', label: 'Student', render: (r) => <span className="font-semibold text-slate-900">{r.student}</span> },
            { key: 'cohort', label: 'Cohort' },
            { key: 'exercise', label: 'Practical Lab' },
            { key: 'score', label: 'Score', align: 'right', render: (r) => <span className="font-bold">{r.score}%</span> },
            { key: 'submittedAt', label: 'Submitted' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}

export function TeacherStudentComparisonPage() {
  const [studentA, setStudentA] = useState(TEACHER_STUDENTS[0]?.id || '');
  const [studentB, setStudentB] = useState(TEACHER_STUDENTS[1]?.id || TEACHER_STUDENTS[0]?.id || '');

  if (TEACHER_STUDENTS.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Student Comparison"
          description="Benchmark two students side-by-side across simulation efficiency and curriculum mastery."
        />
        <ReadOnlyBanner />
        <Card>
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">No students available to compare</p>
            <p className="mt-1 text-xs text-slate-500">
              Student comparison metrics will appear once students enroll and run simulations.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const a = TEACHER_STUDENTS.find((s) => s.id === studentA) || TEACHER_STUDENTS[0];
  const b = TEACHER_STUDENTS.find((s) => s.id === studentB) || TEACHER_STUDENTS[1] || TEACHER_STUDENTS[0];

  const compareData = [
    { metric: 'CTR (%)', [a.name]: a.ctr, [b.name]: b.ctr },
    { metric: 'ROAS (x)', [a.name]: a.roas, [b.name]: b.roas },
    { metric: 'Learning %', [a.name]: a.learningProgress, [b.name]: b.learningProgress },
    { metric: 'Lab Score %', [a.name]: a.avgExerciseScore, [b.name]: b.avgExerciseScore },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Comparison"
        description="Benchmark two students side-by-side across simulation efficiency and curriculum mastery."
      />
      <ReadOnlyBanner />

      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Student A</label>
            <select value={studentA} onChange={(e) => setStudentA(e.target.value)} className={inputClassName}>
              {TEACHER_STUDENTS.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.cohort})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Student B</label>
            <select value={studentB} onChange={(e) => setStudentB(e.target.value)} className={inputClassName}>
              {TEACHER_STUDENTS.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.cohort})</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card title={`${a.name} vs. ${b.name}`}>
        <BarComparisonChart
          data={compareData}
          xKey="metric"
          bars={[
            { key: a.name, label: a.name, color: '#2563eb' },
            { key: b.name, label: b.name, color: '#10b981' },
          ]}
        />
      </Card>
    </div>
  );
}

export function TeacherProgressReportsPage() {
  const { addToast } = useToast();

  const handleExport = (cohortName) => {
    addToast(`Generated & downloaded ${cohortName} progress summary report (CSV).`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cohort Progress Reports"
        description="Generate read-only academic progress summaries for your cohorts."
        actions={
          <Button icon={Download} onClick={() => handleExport('All Cohorts')}>
            Export Full Cohort Report
          </Button>
        }
      />
      <ReadOnlyBanner />
      <Card noPadding>
        <DataTable
          rows={TEACHER_STUDENTS}
          columns={[
            { key: 'name', label: 'Student', render: (r) => <span className="font-semibold text-slate-900">{r.name}</span> },
            { key: 'cohort', label: 'Cohort' },
            { key: 'learningProgress', label: 'Curriculum', align: 'right', render: (r) => `${r.learningProgress}%` },
            { key: 'avgExerciseScore', label: 'Lab Avg.', align: 'right', render: (r) => `${r.avgExerciseScore}%` },
            { key: 'conversions', label: 'Sim Conv.', align: 'right' },
            { key: 'roas', label: 'Sim ROAS', align: 'right', render: (r) => formatRoas(r.roas) },
            {
              key: 'export',
              label: 'Report',
              align: 'right',
              render: (r) => (
                <Button size="sm" variant="secondary" icon={Download} onClick={() => handleExport(r.name)}>
                  Export
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
