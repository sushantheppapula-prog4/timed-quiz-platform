import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const createQuizSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().optional().default(''),
  time_limit_seconds: z.number().int().positive(),
  starts_at: z.string().datetime(),
  ends_at: z.string().datetime(),
  questions: z.array(
    z.object({
      type: z.enum(['single', 'multiple']),
      prompt: z.string().trim().min(3),
      points: z.number().int().positive().default(1),
      options: z.array(
        z.object({
          label: z.string().trim().min(1),
          is_correct: z.boolean(),
        })
      ).min(2),
    })
  ).min(1),
});

// GET /api/quizzes — List quizzes (no answers leaked)
router.get('/', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT q.id, q.title, q.description, q.time_limit_seconds, q.starts_at, q.ends_at,
              q.created_at, u.name AS teacher_name,
              (SELECT COUNT(*)::int FROM questions WHERE quiz_id = q.id) AS question_count
       FROM quizzes q
       JOIN users u ON u.id = q.teacher_id
       ORDER BY q.created_at DESC`
    );
    return res.json({ quizzes: result.rows });
  } catch (err) {
    console.error('List quizzes error:', err);
    return res.status(500).json({ error: 'Failed to load quizzes' });
  }
});

// POST /api/quizzes — Teacher creates a quiz with questions & options
router.post('/', requireAuth, requireRole('teacher'), async (req, res) => {
  const parsed = createQuizSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const { title, description, time_limit_seconds, starts_at, ends_at, questions } = parsed.data;
  if (new Date(ends_at) <= new Date(starts_at)) {
    return res.status(400).json({ error: 'ends_at must be after starts_at' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const quizRes = await client.query(
      `INSERT INTO quizzes (teacher_id, title, description, time_limit_seconds, starts_at, ends_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, title, description, time_limit_seconds, starts_at, ends_at, created_at`,
      [req.user.id, title, description, time_limit_seconds, starts_at, ends_at]
    );
    const quiz = quizRes.rows[0];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.options.some((opt) => opt.is_correct)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Question ${i + 1} must have at least one correct option` });
      }

      const qRes = await client.query(
        `INSERT INTO questions (quiz_id, order_index, type, prompt, points)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [quiz.id, i + 1, q.type, q.prompt, q.points]
      );
      const questionId = qRes.rows[0].id;

      for (const opt of q.options) {
        await client.query(
          `INSERT INTO options (question_id, label, is_correct) VALUES ($1, $2, $3)`,
          [questionId, opt.label, opt.is_correct]
        );
      }
    }

    await client.query('COMMIT');
    return res.status(201).json({ quiz });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create quiz error:', err);
    return res.status(500).json({ error: 'Failed to create quiz' });
  } finally {
    client.release();
  }
});

// GET /api/quizzes/:id/leaderboard — Top scores, fastest time breaks ties
router.get('/:id/leaderboard', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT u.name AS student_name,
              a.score,
              COALESCE((SELECT SUM(points)::int FROM questions WHERE quiz_id = $1), 0) AS max_score,
              COALESCE(a.time_taken_seconds, EXTRACT(EPOCH FROM (a.submitted_at - a.started_at))::int) AS duration_seconds,
              a.submitted_at
       FROM attempts a
       JOIN users u ON u.id = a.student_id
       WHERE a.quiz_id = $1 AND a.submitted_at IS NOT NULL
       ORDER BY a.score DESC, duration_seconds ASC
       LIMIT 50`,
      [req.params.id]
    );
    return res.json({ leaderboard: result.rows });
  } catch (err) {
    console.error('Leaderboard error:', err);
    return res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

export default router;
