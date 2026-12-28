import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Task } from '../src/models/Task.js';
import { User } from '../src/models/User.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// dueInDays is relative to today, so the sample data always includes
// overdue, due-today and upcoming tasks whenever the script is run.
const SAMPLE_TASKS = [
  {
    title: 'Finalize sprint backlog',
    description: 'Groom the top stories and confirm acceptance criteria with the team.',
    status: 'todo',
    priority: 'high',
    dueInDays: 1,
  },
  {
    title: 'Fix login redirect on mobile',
    description: 'The dashboard briefly flashes before redirecting to the login page on small screens.',
    status: 'todo',
    priority: 'high',
    dueInDays: -1,
  },
  {
    title: 'Prepare client demo script',
    description: 'Walk through sign in, task filters and the status summary for the demo.',
    status: 'todo',
    priority: 'medium',
    dueInDays: 3,
  },
  {
    title: 'Update API documentation',
    description: 'Add request and response examples for the filter and pagination query parameters.',
    status: 'todo',
    priority: 'medium',
    dueInDays: 5,
  },
  {
    title: 'Review pull requests',
    description: 'Give feedback on the two open frontend pull requests before the end of the day.',
    status: 'todo',
    priority: 'medium',
    dueInDays: 0,
  },
  {
    title: 'Organize team reading list',
    description: 'Collect a few short articles on API design and testing for the next team session.',
    status: 'todo',
    priority: 'low',
    dueInDays: 12,
  },
  {
    title: 'Build task filter toolbar',
    description: 'Combine search, status, priority and sort controls into a responsive toolbar.',
    status: 'in_progress',
    priority: 'high',
    dueInDays: -2,
  },
  {
    title: 'Write integration tests for auth',
    description: 'Cover registration, login, expired tokens and duplicate email responses.',
    status: 'in_progress',
    priority: 'medium',
    dueInDays: 2,
  },
  {
    title: 'Clean up unused CSS',
    description: 'Remove old component styles and keep one consistent set of design tokens.',
    status: 'in_progress',
    priority: 'low',
    dueInDays: 8,
  },
  {
    title: 'Set up Express and MongoDB project',
    description: 'Configure environment variables, database connection and health endpoint.',
    status: 'done',
    priority: 'high',
    dueInDays: -10,
  },
  {
    title: 'Design database schema',
    description: 'Define user and task collections, including compound indexes for owner-scoped queries.',
    status: 'done',
    priority: 'medium',
    dueInDays: -8,
  },
  {
    title: 'Create login and register forms',
    description: 'Add client-side validation, inline errors and accessible labels.',
    status: 'done',
    priority: 'medium',
    dueInDays: -4,
  },
  {
    title: 'Configure ESLint for the client',
    description: 'Enable the recommended React hooks and refresh rules.',
    status: 'done',
    priority: 'low',
    dueInDays: -6,
  },
];

function readSeedConfig() {
  const name = (process.env.SEED_USER_NAME || 'Demo User').trim();
  const email = (process.env.SEED_USER_EMAIL || '').trim().toLowerCase();
  const password = process.env.SEED_USER_PASSWORD || '';

  if (!EMAIL_PATTERN.test(email)) {
    throw new Error('SEED_USER_EMAIL must be a valid email address. Copy server/.env.example to server/.env and set it there.');
  }

  const passwordIsStrong =
    password.length >= 8 &&
    password.length <= 72 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password);

  if (!passwordIsStrong) {
    throw new Error(
      'SEED_USER_PASSWORD must be 8-72 characters and include an upper-case letter, a lower-case letter and a number. Set it in server/.env (never commit it).',
    );
  }

  if (name.length < 2 || name.length > 50) {
    throw new Error('SEED_USER_NAME must be between 2 and 50 characters.');
  }

  return { name, email, password };
}

function dateFromToday(offsetInDays) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offsetInDays);
  return date;
}

async function seed() {
  // Validate everything before opening a database connection or changing data.
  const { name, email, password } = readSeedConfig();

  await connectDatabase();

  try {
    let user = await User.findOne({ email });

    if (user) {
      console.log(`Using the existing account for ${email} (password left unchanged).`);
    } else {
      user = await User.create({ name, email, password });
      console.log(`Created sample account: ${email}`);
    }

    // Only the sample account's tasks are replaced; other users' data is never touched.
    await Task.deleteMany({ owner: user._id });

    const tasks = SAMPLE_TASKS.map(({ dueInDays, ...task }) => ({
      ...task,
      owner: user._id,
      dueDate: dateFromToday(dueInDays),
    }));

    await Task.insertMany(tasks);

    const counts = tasks.reduce((summary, task) => {
      summary[task.status] = (summary[task.status] || 0) + 1;
      return summary;
    }, {});

    console.log(`Inserted ${tasks.length} sample tasks (${JSON.stringify(counts)}).`);
    console.log('Sign in with SEED_USER_EMAIL and SEED_USER_PASSWORD from your server/.env file.');
  } finally {
    await disconnectDatabase();
  }
}

seed().catch((error) => {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
});
