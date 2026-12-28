import { Check } from 'lucide-react';
import { Outlet } from 'react-router-dom';

import Brand from './Brand.jsx';

const PREVIEW_TASKS = [
  { title: 'Review the sprint backlog', tag: 'Done', state: 'done' },
  { title: 'Build the task filter toolbar', tag: 'In progress', state: 'progress' },
  { title: 'Write integration tests for auth', tag: 'To do', state: 'todo' },
];

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <aside className="auth-showcase">
        <Brand light />

        <div className="auth-showcase-copy">
          <p className="auth-eyebrow">MERN stack task tracker</p>
          <h1>
            Plan the work.
            <br />
            <span className="auth-highlight">Finish the day.</span>
          </h1>
          <p className="auth-lead">
            A calm, focused workspace for tracking tasks, priorities and deadlines — from first
            idea to done.
          </p>
        </div>

        <div className="auth-preview" aria-hidden="true">
          <div className="preview-card">
            <div className="preview-head">
              <div>
                <span className="preview-kicker">Today&apos;s focus</span>
                <span className="preview-title">Sprint 14 · Product</span>
              </div>
              <span className="preview-badge">3 of 5 done</span>
            </div>

            <div className="preview-progress">
              <span style={{ width: '60%' }} />
            </div>

            <ul className="preview-list">
              {PREVIEW_TASKS.map((task) => (
                <li key={task.title} className={task.state === 'done' ? 'is-done' : ''}>
                  <span className="preview-check">
                    {task.state === 'done' ? <Check size={12} strokeWidth={3.2} /> : null}
                  </span>
                  <span className="preview-task">{task.title}</span>
                  <span className={`preview-tag preview-tag--${task.state}`}>{task.tag}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="preview-float">
            <span className="preview-float-dot" />
            12 tasks completed this week
          </div>
        </div>

        <p className="auth-showcase-footer">Alab Task Tracker · Sample MERN project</p>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <Brand />
          </div>
          <Outlet />
        </div>
        <p className="auth-footnote">
          Alab Task Tracker · Built with React, Express &amp; MongoDB
        </p>
      </main>
    </div>
  );
}
