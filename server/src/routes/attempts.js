import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const submitSchema = z.object({
  answers: z.array(
    z.object({
      question_id: z.string().uuid(),
      selected_option_ids: z.array(z.string().uuid()),
    })
  ),
});

// POST /api/attempts/start/:quizId — Start (or resume) a timed attempt
router.post('/start/:quizId', requireAuth, requireRole('student'), async (req, res) => {
  const { quizId } = req.params;
  try {
    const quizRes = await query(
      `SELECT id, title, description, time_limit_seconds, starts_at, ends_at
       FROM quizzes WHERE id = $1`,
      [quizId]
    );
    if (quizRes.rows.length === 0) {
      return res.status(404).json({ error: 'Quiz not found' });
    }
    const quiz = quizRes.rows[0];
    const now = new Date();

    if (now < new Date(quiz.starts_at)) {
      return res.status(403).json({ error: 'Quiz has not started yet' });
    }
    if (now > new Date(quiz.ends_at)) {
      return res.status(403).json({ error: 'Quiz window has closed' });
    }

    let attemptRes = await query(
      `SELECT id, started_at, deadline_at AS expires_at, submitted_at, score, status
       FROM attempts WHERE quiz_id = $1 AND student_id = $2`,
      [quizId, req.user.id]
    );

    let attempt;
    if (attemptRes.rows.length === 0) {
      const insertRes = await query(
        `INSERT INTO attempts (quiz_id, student_id, started_at, deadline_at, status)
         VALUES ($1, $2, NOW(), LEAST(NOW() + ($3 || ' seconds')::interval, $4::timestamptz), 'in_progress')
         RETURNING id, started_at, deadline_at AS expires_at, submitted_at, status`,
        [quizId, req.user.id, quiz.time_limit_seconds, quiz.ends_at]
      );
      attempt = insertRes.rows[0];
    } else {
      attempt = attemptRes.rows[0];
      if (attempt.submitted_at) {
        return res.status(409).json({ error: 'You have already submitted this quiz', attempt });
      }
    }

    // Fetch questions & options WITHOUT is_correct (zero answer leakage)
    const questionsRes = await query(
      `SELECT q.id, q.order_index, q.type, q.prompt, q.points,
              json_agg(json_build_object('id', o.id, 'label', o.label) ORDER BY o.id) AS options
       FROM questions q
       JOIN options o ON o.question_id = q.id
       WHERE q.quiz_id = $1
       GROUP BY q.id
       ORDER BY q.order_index ASC`,
      [quizId]
    );

    return res.json({
      attempt,
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        time_limit_seconds: quiz.time_limit_seconds,
      },
      questions: questionsRes.rows,
      server_time: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Start attempt error:', err);
    return res.status(500).json({ error: 'Failed to start attempt' });
  }
});

// POST /api/attempts/:attemptId/submit — Server-enforced timer + auto-grading
router.post('/:attemptId/submit', requireAuth, requireRole('student'), async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid answers payload' });
  }

  const { attemptId } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const attemptRes = await client.query(
      `SELECT id, quiz_id, student_id, started_at, deadline_at, submitted_at,
              (NOW() > deadline_at + interval '5 seconds') AS is_expired
       FROM attempts
       WHERE id = $1 AND student_id = $2
       FOR UPDATE`,
      [attemptId, req.user.id]
    );

    if (attemptRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Attempt not found' });
    }
    const attempt = attemptRes.rows[0];
    if (attempt.submitted_at) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Attempt already submitted' });
    }
    if (attempt.is_expired) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Time expired: submission rejected by server' });
    }

    const correctRes = await client.query(
      `SELECT q.id AS question_id, q.points,
              array_agg(o.id) FILTER (WHERE o.is_correct = true) AS correct_ids
       FROM questions q
       LEFT JOIN options o ON o.question_id = q.id
       WHERE q.quiz_id = $1
       GROUP BY q.id`,
      [attempt.quiz_id]
    );

    let score = 0;
    let maxScore = 0;
    const submittedMap = new Map(
      parsed.data.answers.map((a) => [a.question_id, [...new Set(a.selected_option_ids)].sort()])
    );

    for (const row of correctRes.rows) {
      maxScore += row.points;
      const correctSorted = (row.correct_ids || []).sort();
      const userSorted = submittedMap.get(row.question_id) || [];

      const isExactMatch =
        correctSorted.length === userSorted.length &&
        correctSorted.every((id, idx) => id === userSorted[idx]);

      if (isExactMatch) score += row.points;

      await client.query(
        `INSERT INTO answers (attempt_id, question_id, selected_option_ids)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (attempt_id, question_id)
         DO UPDATE SET selected_option_ids = EXCLUDED.selected_option_ids, answered_at = NOW()`,
        [attemptId, row.question_id, JSON.stringify(userSorted)]
      );
    }

    const updated = await client.query(
      `UPDATE attempts
       SET submitted_at = NOW(),
           score = $1,
           time_taken_seconds = EXTRACT(EPOCH FROM (NOW() - started_at))::int,
           status = 'submitted'
       WHERE id = $2
       RETURNING id, quiz_id, started_at, submitted_at, score, time_taken_seconds, status`,
      [score, attemptId]
    );

    await client.query('COMMIT');
    return res.json({ result: { ...updated.rows[0], max_score: maxScore } });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Submit attempt error:', err);
    return res.status(500).json({ error: 'Failed to submit attempt' });
  } finally {
    client.release();
  }
});

export default router;
