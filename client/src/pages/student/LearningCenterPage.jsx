import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, BookOpen, Award, PlayCircle, Clock } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, StatCard } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/FormControls';
import { Modal } from '../../components/ui/Modal';
import { useSimState } from '../../hooks/useSimState';
import { useToast } from '../../hooks/useToast';

export function LearningCenterPage({ activeSlug = 'fundamentals' }) {
  const { learningModules, toggleLessonComplete, exercises, submitExercise } = useSimState();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [activeExercise, setActiveExercise] = useState(null);
  const [answers, setAnswers] = useState({});

  const allLessons = learningModules.flatMap((m) => m.lessons);
  const completedLessonsCount = allLessons.filter((l) => l.completed).length;
  const overallProgress = Math.round((completedLessonsCount / Math.max(1, allLessons.length)) * 100);

  const selectedModule =
    learningModules.find((m) => m.slug === activeSlug) || learningModules[0];

  const handleExerciseSubmit = async (e) => {
    e.preventDefault();
    if (!activeExercise) return;
    let correct = 0;
    activeExercise.questions.forEach((q, idx) => {
      if (answers[idx] === q.answer) correct += 1;
    });
    const submitted = await submitExercise(
      activeExercise.id,
      activeExercise.questions.map((_, index) => answers[index] ?? null),
    );
    if (!submitted) return;
    addToast(`Exercise graded: ${submitted.score}% (${correct}/${activeExercise.questions.length} correct).`);
    setActiveExercise(null);
    setAnswers({});
  };

  if (activeSlug === 'exercises') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Practical Exercises & Simulation Labs"
          description="Complete interactive marketing diagnostics and quizzes linked to your campaign simulations."
        />

        {exercises.length === 0 ? (
          <Card>
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-slate-800">No practical exercises available</p>
              <p className="mt-1 text-xs text-slate-500">
                Lab exercises will appear here once assigned by your instructor or loaded from the backend.
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {exercises.map((ex) => (
              <Card
                key={ex.id}
                title={ex.title}
                subtitle={`${ex.module} • ${ex.difficulty}`}
                action={<StatusBadge status={ex.status} />}
              >
                <p className="text-xs text-slate-600 leading-relaxed">{ex.objective}</p>
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs">
                    {ex.score !== null ? (
                      <span className="font-bold text-emerald-700">Score: {ex.score} / {ex.maxScore}</span>
                    ) : (
                      <span className="text-slate-500">Not yet submitted</span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    icon={PlayCircle}
                    onClick={() => {
                      setActiveExercise(ex);
                      setAnswers({});
                    }}
                  >
                    {ex.status === 'Completed' ? 'Retake Lab' : 'Start Exercise'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Modal
          isOpen={!!activeExercise}
          onClose={() => setActiveExercise(null)}
          title={activeExercise?.title || 'Lab Exercise'}
          subtitle={activeExercise?.module}
          size="md"
        >
          {activeExercise && (
            <form onSubmit={handleExerciseSubmit} className="space-y-5">
              <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3 text-xs text-blue-900">
                <strong>Lab Goal:</strong> {activeExercise.objective}
              </div>

              {activeExercise.questions.map((q, idx) => (
                <div key={idx} className="space-y-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {idx + 1}. {q.q}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-medium cursor-pointer ${
                          answers[idx] === oIdx
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q-${idx}`}
                          checked={answers[idx] === oIdx}
                          onChange={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setActiveExercise(null)}>
                  Cancel
                </Button>
                <Button type="submit">Submit Lab Answers</Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Center"
        description="Structured digital marketing curriculum paired with hands-on simulation exercises."
        actions={
          <Button variant="secondary" icon={Award} onClick={() => navigate('/student/learning/exercises')}>
            Open Practical Exercises
          </Button>
        }
      />

      {/* Overall Progress Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Curriculum Progress"
          value={allLessons.length > 0 ? `${overallProgress}%` : '—'}
          subtext={
            allLessons.length > 0
              ? `${completedLessonsCount} of ${allLessons.length} lessons completed`
              : 'No curriculum lessons loaded'
          }
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          label="Pending Lessons"
          value={allLessons.length > 0 ? allLessons.length - completedLessonsCount : '—'}
          subtext={allLessons.length > 0 ? `Available across ${learningModules.length} modules` : 'No pending lessons'}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Completed Exercises"
          value={exercises.length > 0 ? `${exercises.filter((e) => e.status === 'Completed').length} / ${exercises.length}` : '—'}
          subtext="Practical lab assessments"
          icon={Award}
          accent="emerald"
        />
      </div>

      {/* Selected Module Interactive Lesson List */}
      {!selectedModule ? (
        <Card>
          <div className="py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">No learning modules loaded</p>
            <p className="mt-1 text-xs text-slate-500">
              Curriculum modules and lessons will appear here once published.
            </p>
          </div>
        </Card>
      ) : (
        <>
          <Card
            title={selectedModule.title}
            subtitle={`${selectedModule.level} • ${selectedModule.duration} • ${selectedModule.description}`}
          >
            <div className="space-y-3">
              {selectedModule.lessons.map((lesson) => (
                <div
                  key={lesson.id}
                  onClick={async () => {
                    const updated = await toggleLessonComplete(selectedModule.id, lesson.id);
                    if (!updated) return;
                    addToast(
                      lesson.completed
                        ? `Marked "${lesson.title}" as pending.`
                        : `Completed "${lesson.title}"!`,
                      'info'
                    );
                  }}
                  className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors cursor-pointer ${
                    lesson.completed
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {lesson.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{lesson.title}</p>
                      <p className="text-xs text-slate-500">Estimated reading &amp; lab time: {lesson.duration}</p>
                    </div>
                  </div>
                  <StatusBadge status={lesson.completed ? 'Completed' : 'Pending'} />
                </div>
              ))}
            </div>
          </Card>

          {/* All Learning Modules Grid */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">All Learning Modules</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {learningModules.map((mod) => {
                const done = mod.lessons.filter((l) => l.completed).length;
                const pct = Math.round((done / Math.max(1, mod.lessons.length)) * 100);
                const isActive = mod.slug === selectedModule.slug;
                return (
                  <div
                    key={mod.id}
                    onClick={() => navigate(`/student/learning/${mod.slug}`)}
                    className={`rounded-xl border p-4 transition-all cursor-pointer ${
                      isActive
                        ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/15'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-blue-600">{mod.level}</span>
                      <span className="text-slate-400">{mod.duration}</span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-bold text-slate-900">{mod.title}</h4>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{mod.description}</p>
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1">
                        <span>{done}/{mod.lessons.length} lessons</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
