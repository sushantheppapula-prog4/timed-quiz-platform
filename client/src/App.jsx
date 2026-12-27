import { useEffect, useRef, useState } from 'react';
import { apiFetch, clearAuth, getUser, setAuth } from './api';

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function App() {
  const [user, setUser] = useState(getUser());
  const [view, setView] = useState('dashboard');
  const [quizzes, setQuizzes] = useState([]);
  const [error, setError] = useState('');

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardTitle, setLeaderboardTitle] = useState('');

  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', role: 'student' });

  const [newQuiz, setNewQuiz] = useState({
    title: '',
    description: '',
    time_limit_seconds: 300,
    questions: [
      {
        type: 'single',
        prompt: '',
        points: 1,
        options: [
          { label: '', is_correct: true },
          { label: '', is_correct: false },
        ],
      },
    ],
  });

  async function loadQuizzes() {
    try {
      setError('');
      const data = await apiFetch('/quizzes');
      setQuizzes(data.quizzes || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (user) loadQuizzes();
  }, [user]);

  useEffect(() => {
    if (view !== 'attempt' || !activeAttempt) return;
    submittedRef.current = false;

    const serverNowMs = new Date(activeAttempt.server_time).getTime();
    const expiresMs = new Date(activeAttempt.attempt.expires_at).getTime();
    const clockOffsetMs = Date.now() - serverNowMs;

    const tick = () => {
      const syncedNow = Date.now() - clockOffsetMs;
      const remaining = Math.max(0, (expiresMs - syncedNow) / 1000);
      setSecondsLeft(remaining);
      if (remaining <= 0 && !submittedRef.current) {
        handleSubmitAttempt(true);
      }
    };

    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [view, activeAttempt]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const path = authMode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        authMode === 'login'
          ? { email: authForm.email, password: authForm.password }
          : authForm;
      const data = await apiFetch(path, { method: 'POST', body: JSON.stringify(body) });
      setAuth(data.token, data.user);
      setUser(data.user);
      setView('dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
    setQuizzes([]);
    setActiveAttempt(null);
    setView('dashboard');
  }

  async function handleStartQuiz(quizId) {
    setError('');
    try {
      const data = await apiFetch(`/attempts/start/${quizId}`, { method: 'POST' });
      setActiveAttempt(data);
      setAnswers({});
      setResult(null);
      setView('attempt');
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleOption(question, optionId) {
    setAnswers((prev) => {
      const current = prev[question.id] || [];
      if (question.type === 'single') {
        return { ...prev, [question.id]: [optionId] };
      }
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [question.id]: next };
    });
  }

  async function handleSubmitAttempt(auto = false) {
    if (!activeAttempt || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        answers: activeAttempt.questions.map((q) => ({
          question_id: q.id,
          selected_option_ids: answers[q.id] || [],
        })),
      };
      const data = await apiFetch(`/attempts/${activeAttempt.attempt.id}/submit`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResult({ ...data.result, autoSubmitted: auto });
      setView('result');
    } catch (err) {
      setError(err.message);
      submittedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }

  async function handleViewLeaderboard(quiz) {
    setError('');
    try {
      const data = await apiFetch(`/quizzes/${quiz.id}/leaderboard`);
      setLeaderboard(data.leaderboard || []);
      setLeaderboardTitle(quiz.title);
      setView('leaderboard');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateQuiz(e) {
    e.preventDefault();
    setError('');
    try {
      const now = new Date();
      const endsAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      await apiFetch('/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: newQuiz.title,
          description: newQuiz.description,
          time_limit_seconds: Number(newQuiz.time_limit_seconds),
          starts_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
          questions: newQuiz.questions,
        }),
      });
      await loadQuizzes();
      setView('dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  if (!user) {
    return (
      <div className="container" style={{ maxWidth: 440, marginTop: 48 }}>
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Timed Quiz Platform</h2>
          <p className="muted">
            {authMode === 'login' ? 'Sign in to continue' : 'Create a teacher or student account'}
          </p>
          {error && <div className="error">{error}</div>}
          <form onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <>
                <label>Full Name</label>
                <input
                  required
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                />
                <label>Role</label>
                <select
                  value={authForm.role}
                  onChange={(e) => setAuthForm({ ...authForm, role: e.target.value })}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              </>
            )}
            <label>Email</label>
            <input
              type="email"
              required
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            />
            <label>Password</label>
            <input
              type="password"
              required
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            />
            <button className="btn" style={{ width: '100%' }} type="submit">
              {authMode === 'login' ? 'Login' : 'Create Account'}
            </button>
          </form>
          <p className="muted" style={{ marginTop: 14, textAlign: 'center' }}>
            {authMode === 'login' ? 'New here? ' : 'Already have an account? '}
            <button
              className="btn btn-secondary"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
            >
              {authMode === 'login' ? 'Register' : 'Login'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="navbar">
        <div>
          <strong style={{ fontSize: 18 }}>Timed Quiz Platform</strong>
          <div className="muted">
            {user.name} · <span className="badge">{user.role}</span>
          </div>
        </div>
        <div className="row">
          {view !== 'dashboard' && (
            <button className="btn btn-secondary" onClick={() => { setView('dashboard'); loadQuizzes(); }}>
              Dashboard
            </button>
          )}
          <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      {view === 'dashboard' && (
        <>
          <div className="space-between" style={{ marginBottom: 16 }}>
            <h2 style={{ margin: 0 }}>Available Quizzes</h2>
            {user.role === 'teacher' && (
              <button className="btn" onClick={() => setView('create')}>+ Create Quiz</button>
            )}
          </div>
          {quizzes.length === 0 && <div className="card muted">No quizzes available yet.</div>}
          {quizzes.map((q) => (
            <div key={q.id} className="card space-between">
              <div>
                <h3 style={{ margin: '0 0 6px' }}>{q.title}</h3>
                <p className="muted" style={{ margin: '0 0 8px' }}>{q.description}</p>
                <div className="row muted">
                  <span>{q.question_count} questions</span>
                  <span>·</span>
                  <span>{Math.round(q.time_limit_seconds / 60)} min limit</span>
                  <span>·</span>
                  <span>By {q.teacher_name}</span>
                </div>
              </div>
              <div className="row">
                {user.role === 'student' && (
                  <button className="btn" onClick={() => handleStartQuiz(q.id)}>Start Quiz</button>
                )}
                <button className="btn btn-secondary" onClick={() => handleViewLeaderboard(q)}>
                  Leaderboard
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {view === 'attempt' && activeAttempt && (
        <>
          <div className="card space-between">
            <div>
              <h2 style={{ margin: 0 }}>{activeAttempt.quiz.title}</h2>
              <div className="muted">Server-enforced timer</div>
            </div>
            <div className={`timer ${secondsLeft < 60 ? 'urgent' : ''}`}>
              {formatTime(secondsLeft)}
            </div>
          </div>

          {activeAttempt.questions.map((q, idx) => (
            <div key={q.id} className="card">
              <div className="space-between">
                <strong>Q{idx + 1}. {q.prompt}</strong>
                <span className="badge">{q.points} pt · {q.type}</span>
              </div>
              <div style={{ marginTop: 12 }}>
                {q.options.map((opt) => {
                  const selected = (answers[q.id] || []).includes(opt.id);
                  return (
                    <label key={opt.id} className={`option ${selected ? 'selected' : ''}`}>
                      <input
                        type={q.type === 'single' ? 'radio' : 'checkbox'}
                        name={q.id}
                        checked={selected}
                        onChange={() => toggleOption(q, opt.id)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <button className="btn" disabled={submitting} onClick={() => handleSubmitAttempt(false)}>
            {submitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        </>
      )}

      {view === 'result' && result && (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <h2 style={{ marginTop: 0 }}>
            {result.autoSubmitted ? 'Time Up — Auto-Submitted' : 'Quiz Submitted!'}
          </h2>
          <div style={{ fontSize: 44, fontWeight: 700, margin: '12px 0' }}>
            {result.score} / {result.max_score}
          </div>
          <p className="muted">Graded on the server.</p>
          <button className="btn" onClick={() => setView('dashboard')}>Back to Dashboard</button>
        </div>
      )}

      {view === 'leaderboard' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Leaderboard — {leaderboardTitle}</h2>
          {leaderboard.length === 0 ? (
            <p className="muted">No submissions yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Score</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((row, idx) => (
                  <tr key={idx}>
                    <td>#{idx + 1}</td>
                    <td>{row.student_name}</td>
                    <td>{row.score} / {row.max_score}</td>
                    <td>{formatTime(row.duration_seconds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {view === 'create' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Create New Quiz</h2>
          <form onSubmit={handleCreateQuiz}>
            <label>Title</label>
            <input
              required
              value={newQuiz.title}
              onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })}
            />
            <label>Description</label>
            <textarea
              rows={2}
              value={newQuiz.description}
              onChange={(e) => setNewQuiz({ ...newQuiz, description: e.target.value })}
            />
            <label>Time Limit (seconds)</label>
            <input
              type="number"
              min="30"
              required
              value={newQuiz.time_limit_seconds}
              onChange={(e) => setNewQuiz({ ...newQuiz, time_limit_seconds: e.target.value })}
            />
            {newQuiz.questions.map((q, qi) => (
              <div key={qi} className="card" style={{ background: '#0f172a' }}>
                <label>Question {qi + 1} Prompt</label>
                <input
                  required
                  value={q.prompt}
                  onChange={(e) => {
                    const copy = [...newQuiz.questions];
                    copy[qi].prompt = e.target.value;
                    setNewQuiz({ ...newQuiz, questions: copy });
                  }}
                />
                {q.options.map((opt, oi) => (
                  <div key={oi} className="row" style={{ marginBottom: 6 }}>
                    <input
                      style={{ flex: 1, margin: 0 }}
                      placeholder={`Option ${oi + 1}`}
                      required
                      value={opt.label}
                      onChange={(e) => {
                        const copy = [...newQuiz.questions];
                        copy[qi].options[oi].label = e.target.value;
                        setNewQuiz({ ...newQuiz, questions: copy });
                      }}
                    />
                    <label className="row" style={{ color: '#e2e8f0' }}>
                      <input
                        style={{ width: 'auto', margin: 0 }}
                        type="checkbox"
                        checked={opt.is_correct}
                        onChange={(e) => {
                          const copy = [...newQuiz.questions];
                          copy[qi].options[oi].is_correct = e.target.checked;
                          setNewQuiz({ ...newQuiz, questions: copy });
                        }}
                      />
                      Correct
                    </label>
                  </div>
                ))}
              </div>
            ))}
            <div className="row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setNewQuiz({
                    ...newQuiz,
                    questions: [
                      ...newQuiz.questions,
                      {
                        type: 'single',
                        prompt: '',
                        points: 1,
                        options: [
                          { label: '', is_correct: true },
                          { label: '', is_correct: false },
                        ],
                      },
                    ],
                  })
                }
              >
                + Add Question
              </button>
              <button className="btn" type="submit">Publish Quiz</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
