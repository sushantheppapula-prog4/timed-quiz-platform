import { useEffect, useRef, useState } from 'react';
import { apiFetch, clearAuth, getUser, setAuth } from './api';
import './App.css';

// Demo credentials for one-click evaluator login (update if your DB uses different ones)
const DEMO_ACCOUNTS = {
  student: { email: 'studentdemo@gmail.com', password: 'password123' },
  teacher: { email: 'teacherdemo@gmail.com', password: 'password123' },
};

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(s / 60)).padStart(2, '0');
  const secs = String(s % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function useQuizProctoring({ active, maxStrikes = 3, onMaxStrikes }) {
  const [strikes, setStrikes] = useState(0);
  const [warning, setWarning] = useState('');
  const maxRef = useRef(onMaxStrikes);
  maxRef.current = onMaxStrikes;

  useEffect(() => {
    if (!active) {
      setStrikes(0);
      setWarning('');
      return;
    }

    const addStrike = (reason) => {
      setStrikes((prev) => {
        const next = prev + 1;
        setWarning(`${reason} (${next}/${maxStrikes} warnings)`);
        if (next >= maxStrikes && maxRef.current) {
          maxRef.current();
        }
        return next;
      });
    };

    const onVisibilityChange = () => {
      if (document.hidden) addStrike('Tab switch detected');
    };
    const onBlur = () => {
      addStrike('Window focus lost');
    };
    const blockEvent = (e) => {
      e.preventDefault();
      setWarning('Copy, paste, and right-click are disabled during the exam.');
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    document.addEventListener('copy', blockEvent);
    document.addEventListener('cut', blockEvent);
    document.addEventListener('paste', blockEvent);
    document.addEventListener('contextmenu', blockEvent);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('copy', blockEvent);
      document.removeEventListener('cut', blockEvent);
      document.removeEventListener('paste', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
    };
  }, [active, maxStrikes]);

  return { strikes, maxStrikes, warning };
}

function exportLeaderboardCSV(title, rows) {
  const header = ['Rank', 'Student', 'Score', 'Max Score', 'Time'];
  const csvRows = [
    header.join(','),
    ...rows.map((r, i) =>
      [
        i + 1,
        `"${String(r.student_name || '').replace(/"/g, '""')}"`,
        r.score,
        r.max_score,
        formatTime(r.duration_seconds),
      ].join(',')
    ),
  ];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (title || 'leaderboard').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `${safeName}-leaderboard.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function BrandMonogram() {
  return (
    <span className="brand-monogram" aria-hidden="true">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <polyline points="9.5 12.2 11.3 14 15 10.2" />
      </svg>
    </span>
  );
}

function EditorialDoodle({ size = 24 }) {
  return (
    <span className="doodle-inline" aria-hidden="true">
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="15" cy="21" r="10" strokeWidth="1.5" />
        <path d="M15 16l4 3-1.5 4.8h-5L11 19l4-3z" strokeWidth="1.2" fill="rgba(26,26,26,0.08)" />
        <path d="M15 11v5M19 19l5.2-1.5M17.5 23.8l2.5 5M12.5 23.8l-2.8 4.8M11 19l-5.2-1.2" strokeWidth="1.1" />
        <path
          d="M29 5l1 3.2L33.2 9 30 10.1 29 13.3 28 10.1 24.8 9 28 8.2 29 5z"
          stroke="#B89B5E"
          strokeWidth="1.2"
          fill="rgba(184,155,94,0.18)"
        />
      </svg>
    </span>
  );
}

function FootballSketchIllustration() {
  return (
    <svg
      className="football-sketch-svg"
      viewBox="0 0 600 390"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Hand-drawn graphite pencil sketch of a boy and a girl playing football together"
    >
      <defs>
        <filter id="pencilFilter" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.042" numOctaves="3" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.75" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="pencilSoft" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="14" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id="graphiteHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#1A1A1A" strokeWidth="0.7" strokeOpacity="0.22" />
        </pattern>
        <pattern id="graphiteCross" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#1A1A1A" strokeWidth="0.65" strokeOpacity="0.16" />
        </pattern>
      </defs>

      <g className="sketch-fade" style={{ '--d': '850ms' }}>
        <path d="M68 332 Q298 318 534 334" stroke="#1A1A1A" strokeWidth="0.85" strokeOpacity="0.25" strokeLinecap="round" />
        <path d="M92 337 Q166 333 218 337" stroke="#1A1A1A" strokeWidth="0.75" strokeOpacity="0.18" strokeDasharray="3 4" />
        <path d="M366 336 Q438 332 512 337" stroke="#1A1A1A" strokeWidth="0.75" strokeOpacity="0.18" strokeDasharray="3 4" />
        <path d="M298 98l2 6.5 6.5 2-6.5 2-2 6.5-2-6.5-6.5-2 6.5-2 2-6.5z" stroke="#B89B5E" strokeWidth="1.1" fill="rgba(184,155,94,0.14)" />
        <path d="M98 118l1.2 4 4 1.2-4 1.2-1.2 4-1.2-4-4-1.2 4-1.2 1.2-4z" stroke="#B89B5E" strokeWidth="0.95" fill="none" />
        <path d="M510 144l1.2 4 4 1.2-4 1.2-1.2 4-1.2-4-4-1.2 4-1.2 1.2-4z" stroke="#B89B5E" strokeWidth="0.95" fill="none" />
      </g>

      <g filter="url(#pencilFilter)" stroke="#1A1A1A" strokeLinecap="round" strokeLinejoin="round">
        <g className="sketch-fade" style={{ '--d': '620ms' }}>
          <ellipse cx="164" cy="336" rx="58" ry="8" fill="url(#graphiteHatch)" stroke="none" />
          <ellipse cx="168" cy="337" rx="44" ry="5" fill="url(#graphiteCross)" stroke="none" />
          <ellipse cx="298" cy="336" rx="28" ry="5" fill="url(#graphiteHatch)" stroke="none" opacity="0.6" />
          <ellipse cx="430" cy="336" rx="60" ry="8" fill="url(#graphiteHatch)" stroke="none" />
          <ellipse cx="426" cy="337" rx="45" ry="5" fill="url(#graphiteCross)" stroke="none" />
          <path d="M104 333l-4-9M107 333l1-11M111 333l5-8M236 333l-3-7M241 333l3-9M346 332l-4-8M351 332l2-10M498 334l-3-9M503 334l2-12M508 334l6-7" strokeWidth="1.05" strokeOpacity="0.48" />
        </g>

        <g>
          <g strokeOpacity="0.28" strokeWidth="1" filter="url(#pencilSoft)">
            <path pathLength="100" className="sketch-stroke" style={{ '--d': '80ms' }} d="M150 156 Q168 150 189 158 L183 226 L141 224 Z" />
            <path pathLength="100" className="sketch-stroke" style={{ '--d': '120ms' }} d="M144 260 L137 328 M188 250 L216 266 L241 236" />
          </g>
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '0ms' }} strokeWidth="1.8" d="M146 118 C144 98, 170 89, 185 103 C191 108, 193 116, 188 122" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '60ms' }} strokeWidth="1.3" d="M149 112 C154 100, 172 98, 184 108 M158 100 L165 93 M169 98 L178 93 M179 103 L189 99 M146 116 L139 113" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '100ms' }} strokeWidth="1.75" d="M149 117 C145 129, 151 144, 165 147 C179 149, 188 139, 188 125 C188 120, 187 118, 184 115" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '200ms' }} strokeWidth="1.2" d="M148 124 C143 125, 143 133, 149 134" />
          <circle cx="177" cy="126" r="1.45" fill="#1A1A1A" stroke="none" className="sketch-fade" style={{ '--d': '320ms' }} />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '280ms' }} strokeWidth="1.15" d="M173 121 Q177 118 182 121 M184 128 L188 131 L184 133 M172 138 Q177 141 182 137" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '160ms' }} strokeWidth="1.6" d="M161 146 L160 156 M174 147 L176 156" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '200ms' }} strokeWidth="1.8" d="M146 160 C158 153, 178 153, 189 162 L182 225 C169 229, 152 229, 140 223 Z" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '300ms' }} strokeWidth="1.15" d="M157 156 Q168 166 179 157 M146 188 L156 196 M145 198 L153 204 M176 184 L183 190 M150 218 Q166 223 181 217" />
          <path d="M141 186 L157 222 L141 223 Z" fill="url(#graphiteHatch)" stroke="none" className="sketch-fade" style={{ '--d': '600ms' }} />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '240ms' }} strokeWidth="1.7" d="M146 163 L126 180 L132 192 L147 177" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '280ms' }} strokeWidth="1.65" d="M127 183 L103 198 L93 185 M129 191 L104 207 C97 210, 91 206, 91 200 L86 187" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '380ms' }} strokeWidth="1.15" d="M86 187 C83 181, 88 176, 93 180 L94 185" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '260ms' }} strokeWidth="1.7" d="M188 164 L208 179 L197 192 L183 181" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '310ms' }} strokeWidth="1.65" d="M203 186 L216 202 L229 192 M197 192 L212 211 C216 215, 222 214, 227 209 L235 198" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '400ms' }} strokeWidth="1.15" d="M229 192 C234 188, 240 192, 236 198" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '330ms' }} strokeWidth="1.8" d="M140 223 L131 262 L162 265 L167 248 L184 263 L204 249 L182 225" />
          <path d="M133 256 L160 264 L163 238 L140 228 Z" fill="url(#graphiteCross)" stroke="none" className="sketch-fade" style={{ '--d': '660ms' }} />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '420ms' }} strokeWidth="1.1" d="M167 248 L165 233 M145 248 L156 257 M184 242 L193 251" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '380ms' }} strokeWidth="1.7" d="M139 263 L137 294 L132 325 M156 265 L151 296 L146 325" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '470ms' }} strokeWidth="1.2" d="M136 296 L151 297 M135 301 L150 302" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '460ms' }} strokeWidth="1.8" d="M131 324 C128 331, 130 335, 136 335 L165 335 C169 334, 169 328, 161 326 L146 324" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '400ms' }} strokeWidth="1.75" d="M196 254 L218 262 L238 238 M185 262 L214 277 L246 246" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '500ms' }} strokeWidth="1.2" d="M223 254 L232 262 M227 250 L236 258" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '500ms' }} strokeWidth="1.8" d="M238 238 L244 229 C248 225, 256 227, 259 233 L252 248 L245 246" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '560ms' }} strokeWidth="1.05" d="M249 231 L252 238 M255 235 L259 239" />
        </g>

        <g className="sketch-motion-lines sketch-fade" style={{ '--d': '680ms' }} filter="url(#pencilSoft)">
          <path d="M254 228 Q276 218 286 202" stroke="#1A1A1A" strokeWidth="1.25" strokeOpacity="0.58" strokeDasharray="5 4" />
          <path d="M261 236 Q284 228 298 214" stroke="#1A1A1A" strokeWidth="1.05" strokeOpacity="0.4" strokeDasharray="4 6" />
          <path d="M258 218 Q266 209 275 204" stroke="#B89B5E" strokeWidth="1.15" strokeOpacity="0.72" />
          <path d="M324 176 Q348 168 370 176" stroke="#1A1A1A" strokeWidth="1.15" strokeOpacity="0.45" strokeDasharray="5 5" />
          <path d="M326 190 Q352 186 376 194" stroke="#1A1A1A" strokeWidth="0.9" strokeOpacity="0.32" strokeDasharray="3 5" />
          <path d="M252 214 L248 206 M262 210 L264 202 M268 238 L276 242" strokeWidth="1.05" strokeOpacity="0.48" />
        </g>

        <g className="sketch-ball-group">
          <circle pathLength="100" className="sketch-stroke" style={{ '--d': '520ms' }} cx="298" cy="186" r="24" fill="#FFFFFF" strokeWidth="1.9" />
          <circle cx="297.2" cy="186.6" r="23.2" stroke="#1A1A1A" strokeWidth="0.85" strokeOpacity="0.35" className="sketch-fade" style={{ '--d': '680ms' }} />
          <path d="M276 193 A24 24 0 0 0 318 197 A26 22 0 0 1 276 193 Z" fill="url(#graphiteHatch)" stroke="none" className="sketch-fade" style={{ '--d': '700ms' }} />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '600ms' }} strokeWidth="1.35" fill="rgba(26,26,26,0.14)" d="M298 176 L307 183 L303.5 194 H292.5 L289 183 Z" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '660ms' }} strokeWidth="1.15" d="M298 176 L298 162 M307 183 L319 178 M303.5 194 L311 206 M292.5 194 L285 206 M289 183 L276 179" />
          <path d="M286 165 L298 169 L310 165 M320 190 L317 179 M276 192 L279 180" strokeWidth="0.95" strokeOpacity="0.6" className="sketch-fade" style={{ '--d': '720ms' }} />
        </g>

        <g>
          <g strokeOpacity="0.26" strokeWidth="1" filter="url(#pencilSoft)">
            <path pathLength="100" className="sketch-stroke" style={{ '--d': '120ms' }} d="M405 159 Q424 153 443 161 L444 226 L406 225 Z" />
            <path pathLength="100" className="sketch-stroke" style={{ '--d': '160ms' }} d="M401 258 L372 326 M449 254 L486 314" />
          </g>
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '40ms' }} strokeWidth="1.7" d="M439 116 C453 102, 474 103, 488 122 C492 128, 491 135, 485 137 C476 139, 466 125, 444 125" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '120ms' }} strokeWidth="1.1" d="M446 116 C460 109, 476 114, 484 128 M450 120 C464 119, 473 128, 481 134" />
          <path d="M438 114 Q444 119 441 126" stroke="#B89B5E" strokeWidth="2.1" className="sketch-fade" style={{ '--d': '340ms' }} />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '80ms' }} strokeWidth="1.8" d="M440 120 C442 100, 417 91, 405 106 C400 112, 399 120, 403 125" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '140ms' }} strokeWidth="1.75" d="M439 120 C443 132, 436 146, 422 148 C409 150, 401 140, 402 126 C402 120, 404 117, 408 114" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '240ms' }} strokeWidth="1.1" d="M405 113 C414 103, 430 103, 438 114 M439 126 C444 127, 444 134, 438 135" />
          <circle cx="412" cy="127" r="1.45" fill="#1A1A1A" stroke="none" className="sketch-fade" style={{ '--d': '340ms' }} />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '300ms' }} strokeWidth="1.15" d="M408 121 Q412 119 417 121 M405 129 L401 132 L405 134 M407 138 Q412 142 418 138" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '180ms' }} strokeWidth="1.6" d="M417 148 L416 157 M429 147 L431 157" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '220ms' }} strokeWidth="1.8" d="M405 161 C416 155, 434 155, 443 163 L444 225 C431 229, 416 229, 405 224 Z" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '320ms' }} strokeWidth="1.15" d="M414 158 Q424 166 434 158 M411 190 L419 196 M436 184 L443 190 M408 218 Q425 223 442 217" />
          <path d="M430 185 L443 224 L428 225 Z" fill="url(#graphiteHatch)" stroke="none" className="sketch-fade" style={{ '--d': '620ms' }} />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '250ms' }} strokeWidth="1.7" d="M405 163 L386 178 L391 191 L406 180" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '295ms' }} strokeWidth="1.65" d="M388 184 L369 198 L359 188 M391 191 L371 208 C365 212, 359 209, 357 202 L352 192" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '390ms' }} strokeWidth="1.15" d="M359 188 C355 184, 349 187, 352 192" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '270ms' }} strokeWidth="1.7" d="M443 165 L462 180 L453 192 L442 181" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '320ms' }} strokeWidth="1.65" d="M458 185 L476 202 L488 193 M453 192 L472 212 C477 216, 483 215, 487 210 L494 200" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '410ms' }} strokeWidth="1.15" d="M488 193 C492 189, 497 194, 494 200" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '340ms' }} strokeWidth="1.8" d="M405 224 L388 258 L417 265 L427 248 L438 263 L462 252 L444 225" />
          <path d="M427 248 L442 262 L458 252 L442 229 Z" fill="url(#graphiteCross)" stroke="none" className="sketch-fade" style={{ '--d': '670ms' }} />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '430ms' }} strokeWidth="1.1" d="M427 248 L424 233 M401 247 L412 256 M442 243 L452 250" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '390ms' }} strokeWidth="1.7" d="M396 260 L381 292 L369 324 M412 264 L394 297 L382 325" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '480ms' }} strokeWidth="1.2" d="M379 294 L393 299 M377 299 L391 304" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '470ms' }} strokeWidth="1.8" d="M383 324 C386 331, 384 335, 378 335 L350 335 C345 334, 346 328, 353 326 L369 324" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '410ms' }} strokeWidth="1.75" d="M454 256 L474 286 L496 302 M441 262 L463 294 L488 312" />
          <path pathLength="100" className="sketch-stroke-fast" style={{ '--d': '510ms' }} strokeWidth="1.2" d="M466 286 L476 280 M470 291 L480 285" />
          <path pathLength="100" className="sketch-stroke" style={{ '--d': '510ms' }} strokeWidth="1.8" d="M495 301 L504 298 C509 298, 511 305, 507 310 L492 324 C487 327, 483 322, 486 316 L489 311" />
        </g>
      </g>
    </svg>
  );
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

  const proctor = useQuizProctoring({
    active: view === 'attempt' && Boolean(activeAttempt) && !submitting,
    maxStrikes: 3,
    onMaxStrikes: () => handleSubmitAttempt(true),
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
    const nodes = document.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;
    nodes.forEach((node) => node.classList.add('is-visible'));
  }, [user, view, authMode, quizzes.length]);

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

  async function handleDemoLogin(role) {
    const creds = DEMO_ACCOUNTS[role];
    setError('');
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(creds),
      });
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
          questions: newQuiz.questions.map((q) => ({
            ...q,
            points: Number(q.points) || 1,
          })),
        }),
      });
      await loadQuizzes();
      setView('dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  const totalQuestionsAcrossQuizzes = quizzes.reduce((acc, q) => acc + (q.question_count || 0), 0);
  const avgLimitMins = quizzes.length
    ? `${Math.round(quizzes.reduce((acc, q) => acc + (q.time_limit_seconds || 0), 0) / quizzes.length / 60)}m`
    : '—';

  const answeredCount = activeAttempt
    ? activeAttempt.questions.filter((q) => (answers[q.id] || []).length > 0).length
    : 0;
  const totalAttemptQuestions = activeAttempt ? activeAttempt.questions.length : 0;
  const progressRatio = totalAttemptQuestions > 0 ? answeredCount / totalAttemptQuestions : 0;
  const timerState = secondsLeft < 60 ? 'urgent' : secondsLeft < 300 ? 'warning' : 'calm';

  if (!user) {
    return (
      <div className="app-shell">
        <div className="auth-split">
          <aside className="auth-editorial-panel">
            <div className="editorial-topbar">
              <div className="editorial-brand">
                <BrandMonogram />
                <span>Timed Quiz Platform</span>
              </div>
              <span className="editorial-kicker">Tutor Cybersecurity Edition</span>
            </div>

            <div className="sketch-stage">
              <FootballSketchIllustration />
              <div className="sketch-caption">Fig. 01 — Practice, agility, and timed composure</div>
            </div>

            <div className="editorial-copy">
              <div className="gold-rule" />
              <h1 className="editorial-headline">
                Sharp minds. <em>Timed precision.</em>
              </h1>
              <p className="editorial-subcopy">
                Structured cybersecurity assessments crafted by tutors—calm editorial focus with server-enforced timing and live ranking.
              </p>
              <div className="paper-badges">
                <span className="paper-badge">
                  <span className="paper-badge-mark" aria-hidden="true" />
                  Server-Synced Timer
                </span>
                <span className="paper-badge">
                  <span className="paper-badge-mark" aria-hidden="true" />
                  Anti-Cheat Active
                </span>
                <span className="paper-badge">
                  <span className="paper-badge-mark" aria-hidden="true" />
                  Live Leaderboards
                </span>
              </div>
            </div>
          </aside>

          <main className="auth-form-panel">
            <div className="auth-card">
              <div className="auth-card-header">
                <div className="auth-card-eyebrow">
                  {authMode === 'login' ? 'Member Access' : 'New Enrollment'}
                </div>
                <h2 className="auth-card-title">
                  {authMode === 'login' ? 'Sign in to continue' : 'Create your account'}
                </h2>
                <p className="auth-card-subtitle">
                  {authMode === 'login'
                    ? 'Enter your tutor or student credentials.'
                    : 'Choose your role to begin taking or authoring quizzes.'}
                </p>
              </div>

              <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode">
                <div
                  className={`auth-mode-thumb ${authMode === 'register' ? 'is-register' : ''}`}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  className={`auth-mode-tab ${authMode === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'register'}
                  className={`auth-mode-tab ${authMode === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setAuthMode('register');
                    setError('');
                  }}
                >
                  Register
                </button>
              </div>

              {error && (
                <div className="error" role="alert">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleAuthSubmit}>
                {authMode === 'register' && (
                  <>
                    <div className="field">
                      <label className="field-label" htmlFor="p-name">Full Name</label>
                      <input
                        id="p-name"
                        type="text"
                        required
                        placeholder="Elena Vance"
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <span className="field-label">Role</span>
                      <div className="role-selector" role="group" aria-label="Account role">
                        <button
                          type="button"
                          aria-pressed={authForm.role === 'student'}
                          className={`role-pill ${authForm.role === 'student' ? 'active' : ''}`}
                          onClick={() => setAuthForm({ ...authForm, role: 'student' })}
                        >
                          Student
                        </button>
                        <button
                          type="button"
                          aria-pressed={authForm.role === 'teacher'}
                          className={`role-pill ${authForm.role === 'teacher' ? 'active' : ''}`}
                          onClick={() => setAuthForm({ ...authForm, role: 'teacher' })}
                        >
                          Teacher
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div className="field">
                  <label className="field-label" htmlFor="p-email">Email</label>
                  <input
                    id="p-email"
                    type="email"
                    required
                    placeholder="you@academy.edu"
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="p-password">Password</label>
                  <input
                    id="p-password"
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  />
                </div>

                <button className="btn btn-block btn-lg" type="submit">
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              {authMode === 'login' && (
                <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #E6E3DC' }}>
                  <div className="editorial-eyebrow" style={{ textAlign: 'center', marginBottom: 10 }}>
                    Quick Demo Access
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleDemoLogin('student')}
                    >
                      Try as Student
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleDemoLogin('teacher')}
                    >
                      Try as Teacher
                    </button>
                  </div>
                </div>
              )}

              <div className="auth-card-footer">
                {authMode === 'login' ? 'New to the platform? ' : 'Already enrolled? '}
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setError('');
                  }}
                >
                  {authMode === 'login' ? 'Register' : 'Login'}
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="navbar-wrap">
        <nav className="navbar" aria-label="Primary">
          <button
            type="button"
            className="brand-mark"
            onClick={() => {
              setView('dashboard');
              loadQuizzes();
            }}
          >
            <BrandMonogram />
            <span>Timed Quiz Platform</span>
          </button>

          <div className="nav-links">
            <button
              type="button"
              className={`nav-link ${view === 'dashboard' ? 'active' : ''}`}
              onClick={() => {
                setView('dashboard');
                loadQuizzes();
              }}
            >
              Dashboard
            </button>
            {user.role === 'teacher' && (
              <button
                type="button"
                className={`nav-link ${view === 'create' ? 'active' : ''}`}
                onClick={() => setView('create')}
              >
                Create Quiz
              </button>
            )}
          </div>

          <div className="nav-actions">
            <div className="nav-user-meta">
              <span className={`role-badge ${user.role === 'teacher' ? 'role-badge-gold' : ''}`}>
                {user.role}
              </span>
              <span className="muted" style={{ fontSize: 13 }}>{user.name}</span>
            </div>
            <button type="button" className="btn btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </nav>
      </header>

      <main className={`container ${view === 'attempt' || view === 'create' ? 'container-narrow' : ''}`}>
        {error && (
          <div className="error" role="alert" style={{ marginBottom: 20 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {view === 'dashboard' && (
          <section className="view-stage" key="dashboard">
            <div className="dashboard-header" data-reveal>
              <div className="dashboard-greeting-block">
                <div className="editorial-eyebrow-row">
                  <EditorialDoodle size={22} />
                  <span className="editorial-eyebrow">Cybersecurity Assessment Desk</span>
                </div>
                <h1 className="page-title">Available Quizzes</h1>
                <p className="page-subtitle">
                  Welcome back, {user.name}. Select an assessment below to begin or view live rankings.
                </p>
              </div>
              {user.role === 'teacher' && (
                <button type="button" className="btn" onClick={() => setView('create')}>
                  + Create Quiz
                </button>
              )}
            </div>

            <div className="kpi-strip" data-reveal>
              <div className="kpi-cell">
                <span className="kpi-label">Available</span>
                <span className="kpi-value">{quizzes.length}</span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-label">Questions</span>
                <span className="kpi-value">{totalQuestionsAcrossQuizzes}</span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-label">Avg Limit</span>
                <span className="kpi-value kpi-value-mono">{avgLimitMins}</span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-label">Role</span>
                <span className="kpi-value" style={{ fontSize: 22, textTransform: 'capitalize' }}>
                  {user.role}
                </span>
              </div>
            </div>

            {quizzes.length === 0 ? (
              <div className="empty-state" data-reveal>
                <div className="empty-doodle">
                  <EditorialDoodle size={44} />
                </div>
                <h2 className="empty-title">No quizzes available yet</h2>
                <p className="empty-desc">
                  {user.role === 'teacher'
                    ? 'Create your first timed assessment to publish it for students.'
                    : 'Check back soon—new quizzes will appear here once published.'}
                </p>
                {user.role === 'teacher' && (
                  <button type="button" className="btn btn-secondary" onClick={() => setView('create')}>
                    + Create Quiz
                  </button>
                )}
              </div>
            ) : (
              <div className="quiz-grid" data-reveal>
                {quizzes.map((q) => (
                  <div key={q.id} className="card quiz-card">
                    <div>
                      <h3 className="quiz-card-title">{q.title}</h3>
                      <p className="quiz-card-desc">{q.description}</p>
                      <div className="quiz-card-meta">
                        <span>{q.question_count} questions</span>
                        <span>·</span>
                        <span className="quiz-duration-mono">{Math.round(q.time_limit_seconds / 60)} min limit</span>
                        <span>·</span>
                        <span>By {q.teacher_name}</span>
                      </div>
                    </div>
                    <div className="quiz-card-actions">
                      {user.role === 'student' && (
                        <button type="button" className="btn" onClick={() => handleStartQuiz(q.id)}>
                          Start Quiz
                        </button>
                      )}
                      <button type="button" className="btn btn-secondary" onClick={() => handleViewLeaderboard(q)}>
                        Leaderboard
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {view === 'attempt' && activeAttempt && (
          <section className="view-stage" key="attempt">
            <div className="attempt-sticky-bar">
              <div className="attempt-bar-top">
                <div>
                  <h1 className="attempt-title">{activeAttempt.quiz.title}</h1>
                  <div className="attempt-submeta">
                    <span>Server-enforced timer</span>
                    <span className="meta-sep">·</span>
                    <span>{answeredCount} of {totalAttemptQuestions} answered</span>
                    <span className="meta-sep">·</span>
                    <span>Proctoring: {proctor.strikes}/{proctor.maxStrikes} warnings</span>
                  </div>
                </div>
                <div className="timer-group">
                  <span className="timer-caption">Time Remaining</span>
                  <div className={`timer-pill ${timerState}`}>
                    {formatTime(secondsLeft)}
                  </div>
                </div>
              </div>
              <div className="hairline-progress">
                <div
                  className={`hairline-progress-fill ${timerState}`}
                  style={{ transform: `scaleX(${progressRatio})` }}
                />
              </div>
            </div>

            {proctor.warning && (
              <div className="error" role="alert" style={{ marginBottom: 18 }}>
                <span>{proctor.warning}</span>
              </div>
            )}

            {activeAttempt.questions.map((q, idx) => (
              <div key={q.id} className="card" style={{ marginBottom: 18 }}>
                <div className="space-between" style={{ marginBottom: 12 }}>
                  <strong>Q{idx + 1}. {q.prompt}</strong>
                  <span className="role-badge">{q.points} pt · {q.type}</span>
                </div>
                <div className="attempt-options">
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

            <button
              type="button"
              className="btn btn-lg"
              disabled={submitting}
              onClick={() => handleSubmitAttempt(false)}
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          </section>
        )}

        {view === 'result' && result && (
          <section className="view-stage result-shell" key="result">
            <div className="card result-card">
              <div className="result-eyebrow">Assessment Summary</div>
              <div className="result-score-display">
                {result.score} / {result.max_score}
              </div>
              <h1 className="result-title">
                {result.autoSubmitted ? 'Time Up or Max Warnings — Auto-Submitted' : 'Quiz Submitted!'}
              </h1>
              <p className="result-subtitle">Graded securely on the server.</p>
              <div className="result-actions">
                <button type="button" className="btn btn-lg" onClick={() => setView('dashboard')}>
                  Back to Dashboard
                </button>
              </div>
            </div>
          </section>
        )}

        {view === 'leaderboard' && (
          <section className="view-stage" key="leaderboard">
            <div className="back-row">
              <button type="button" className="btn btn-ghost" onClick={() => setView('dashboard')}>
                ← Back to Quizzes
              </button>
            </div>
            <div className="card table-card">
              <div className="table-header-bar">
                <div>
                  <h1 className="page-title" style={{ fontSize: 28, marginBottom: 4 }}>
                    Leaderboard — {leaderboardTitle}
                  </h1>
                  <p className="page-subtitle">Live rankings from verified server submissions.</p>
                </div>
                <div className="row" style={{ alignItems: 'center', gap: 12 }}>
                  <span className="quiz-duration-mono">{leaderboard.length} submissions</span>
                  {leaderboard.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => exportLeaderboardCSV(leaderboardTitle, leaderboard)}
                    >
                      Export CSV
                    </button>
                  )}
                </div>
              </div>
              {leaderboard.length === 0 ? (
                <div className="empty-state" style={{ border: 'none', borderRadius: 0 }}>
                  <div className="empty-doodle">
                    <EditorialDoodle size={38} />
                  </div>
                  <p className="empty-desc" style={{ marginBottom: 0 }}>No submissions yet.</p>
                </div>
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
          </section>
        )}

        {view === 'create' && (
          <section className="view-stage" key="create">
            <div className="back-row">
              <button type="button" className="btn btn-ghost" onClick={() => setView('dashboard')}>
                ← Back to Quizzes
              </button>
            </div>
            <div className="card builder-card">
              <div style={{ marginBottom: 24 }}>
                <div className="editorial-eyebrow" style={{ marginBottom: 8 }}>Instructor Studio</div>
                <h1 className="page-title" style={{ fontSize: 30, marginBottom: 6 }}>Create New Quiz</h1>
                <p className="page-subtitle">
                  Compose title, duration, question types, points, and answer keys.
                </p>
              </div>
              <form onSubmit={handleCreateQuiz}>
                <div className="builder-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="b-title">Title</label>
                    <input
                      id="b-title"
                      required
                      value={newQuiz.title}
                      onChange={(e) => setNewQuiz({ ...newQuiz, title: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="b-time">Time Limit (seconds)</label>
                    <input
                      id="b-time"
                      type="number"
                      min="30"
                      required
                      value={newQuiz.time_limit_seconds}
                      onChange={(e) => setNewQuiz({ ...newQuiz, time_limit_seconds: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="b-desc">Description</label>
                  <textarea
                    id="b-desc"
                    rows={2}
                    value={newQuiz.description}
                    onChange={(e) => setNewQuiz({ ...newQuiz, description: e.target.value })}
                  />
                </div>
                <div className="builder-divider" />
                {newQuiz.questions.map((q, qi) => (
                  <div key={qi} className="builder-question" style={{ marginBottom: 20 }}>
                    <div className="builder-question-head">
                      <span className="builder-question-title">Question {qi + 1}</span>
                      <div className="row" style={{ alignItems: 'center', gap: 10 }}>
                        <select
                          aria-label="Question type"
                          value={q.type}
                          onChange={(e) => {
                            const copy = [...newQuiz.questions];
                            copy[qi].type = e.target.value;
                            setNewQuiz({ ...newQuiz, questions: copy });
                          }}
                          style={{ width: 'auto', padding: '6px 10px', margin: 0 }}
                        >
                          <option value="single">Single Choice</option>
                          <option value="multi">Multi Select</option>
                        </select>
                        <input
                          type="number"
                          min="1"
                          aria-label="Points"
                          value={q.points}
                          onChange={(e) => {
                            const copy = [...newQuiz.questions];
                            copy[qi].points = e.target.value;
                            setNewQuiz({ ...newQuiz, questions: copy });
                          }}
                          style={{ width: 68, padding: '6px 10px', margin: 0 }}
                          title="Points"
                        />
                        {newQuiz.questions.length > 1 && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => {
                              const copy = newQuiz.questions.filter((_, idx) => idx !== qi);
                              setNewQuiz({ ...newQuiz, questions: copy });
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="field">
                      <label className="field-label">Question {qi + 1} Prompt</label>
                      <input
                        required
                        value={q.prompt}
                        onChange={(e) => {
                          const copy = [...newQuiz.questions];
                          copy[qi].prompt = e.target.value;
                          setNewQuiz({ ...newQuiz, questions: copy });
                        }}
                      />
                    </div>
                    <div className="builder-options">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="builder-option-row">
                          <input
                            placeholder={`Option ${oi + 1}`}
                            required
                            value={opt.label}
                            onChange={(e) => {
                              const copy = [...newQuiz.questions];
                              copy[qi].options[oi].label = e.target.value;
                              setNewQuiz({ ...newQuiz, questions: copy });
                            }}
                          />
                          <label className={`correct-toggle ${opt.is_correct ? 'checked' : ''}`}>
                            <input
                              type="checkbox"
                              checked={opt.is_correct}
                              onChange={(e) => {
                                const copy = [...newQuiz.questions];
                                copy[qi].options[oi].is_correct = e.target.checked;
                                setNewQuiz({ ...newQuiz, questions: copy });
                              }}
                            />
                            <span>Correct</span>
                          </label>
                          {q.options.length > 2 && (
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => {
                                const copy = [...newQuiz.questions];
                                copy[qi].options = copy[qi].options.filter((_, idx) => idx !== oi);
                                setNewQuiz({ ...newQuiz, questions: copy });
                              }}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ marginTop: 8 }}
                      onClick={() => {
                        const copy = [...newQuiz.questions];
                        copy[qi].options.push({ label: '', is_correct: false });
                        setNewQuiz({ ...newQuiz, questions: copy });
                      }}
                    >
                      + Add Option
                    </button>
                  </div>
                ))}
                <div className="row" style={{ marginTop: 16 }}>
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
          </section>
        )}
      </main>
    </div>
  );
}