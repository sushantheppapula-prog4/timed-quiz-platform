import bcrypt from 'bcrypt';
import { pool } from '../src/db.js';

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const teacherHash = await bcrypt.hash('Teacher@123', 10);
    const studentHash = await bcrypt.hash('Student@123', 10);

    // 1. Users (Teacher + 2 Students)
    const teacherRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'teacher')
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      ['Demo Teacher', 'teacher@demo.com', teacherHash]
    );
    const teacherId = teacherRes.rows[0].id;

    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'student')
       ON CONFLICT (email) DO NOTHING`,
      ['Sushanth Student', 'student@demo.com', studentHash]
    );

    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'student')
       ON CONFLICT (email) DO NOTHING`,
      ['Alex Student', 'alex@demo.com', studentHash]
    );

    // 2. Check if demo quiz already exists
    const existingQuiz = await client.query(
      `SELECT id FROM quizzes WHERE title = $1`,
      ['Cybersecurity & Networking Basics']
    );

    if (existingQuiz.rows.length === 0) {
      const startsAt = new Date(Date.now() - 60 * 60 * 1000); // started 1 hr ago
      const endsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // open for 7 days

      const quizRes = await client.query(
        `INSERT INTO quizzes (teacher_id, title, description, time_limit_seconds, starts_at, ends_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          teacherId,
          'Cybersecurity & Networking Basics',
          'A timed quiz covering HTTP, ports, and web security fundamentals.',
          300, // 5 minutes
          startsAt,
          endsAt,
        ]
      );
      const quizId = quizRes.rows[0].id;

      // Q1: Single-answer
      const q1 = await client.query(
        `INSERT INTO questions (quiz_id, order_index, type, prompt, points)
         VALUES ($1, 1, 'single', 'Which port does HTTPS use by default?', 1)
         RETURNING id`,
        [quizId]
      );
      await client.query(
        `INSERT INTO options (question_id, label, is_correct) VALUES
         ($1, '80', false),
         ($1, '443', true),
         ($1, '22', false),
         ($1, '53', false)`,
        [q1.rows[0].id]
      );

      // Q2: Multiple-answer
      const q2 = await client.query(
        `INSERT INTO questions (quiz_id, order_index, type, prompt, points)
         VALUES ($1, 2, 'multiple', 'Which of the following help prevent SQL Injection? (Select all that apply)', 2)
         RETURNING id`,
        [quizId]
      );
      await client.query(
        `INSERT INTO options (question_id, label, is_correct) VALUES
         ($1, 'Parameterized queries / prepared statements', true),
         ($1, 'Strict server-side input validation', true),
         ($1, 'Concatenating raw user input into SQL strings', false),
         ($1, 'Storing passwords in plain text', false)`,
        [q2.rows[0].id]
      );

      // Q3: Single-answer
      const q3 = await client.query(
        `INSERT INTO questions (quiz_id, order_index, type, prompt, points)
         VALUES ($1, 3, 'single', 'Why should a quiz timer be enforced on the server instead of the browser?', 1)
         RETURNING id`,
        [quizId]
      );
      await client.query(
        `INSERT INTO options (question_id, label, is_correct) VALUES
         ($1, 'To make the UI load faster', false),
         ($1, 'Because users can modify their browser clock or JavaScript', true),
         ($1, 'Because CSS cannot display countdowns', false),
         ($1, 'To reduce database storage', false)`,
        [q3.rows[0].id]
      );
    }

    await client.query('COMMIT');
    console.log('✅ Seed completed successfully!');
    console.log('Demo Teacher: teacher@demo.com / Teacher@123');
    console.log('Demo Student: student@demo.com / Student@123');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();