import {
  ArrowUpDown,
  CalendarDays,
  ChevronDown,
  Flag,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  fetchTaskSummary,
  fetchTasks,
  PAGE_SIZE,
  PRIORITY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
} from '../api/tasks.js';
import Brand from '../components/Brand.jsx';
import DeleteTaskDialog from '../components/DeleteTaskDialog.jsx';
import Pagination from '../components/Pagination.jsx';
import SummaryCards from '../components/SummaryCards.jsx';
import TaskFormModal from '../components/TaskFormModal.jsx';
import TaskList from '../components/TaskList.jsx';
import Toast from '../components/Toast.jsx';
import { useAuth } from '../context/authContext.js';

function getInitials(name) {
  return String(name || 'User')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getTodayLabel() {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());
}

export default function DashboardPage() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [order, setOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const [tasksReloadKey, setTasksReloadKey] = useState(0);
  const [summaryReloadKey, setSummaryReloadKey] = useState(0);

  // Each task request is tagged with a key. While the tag of the latest request
  // does not match the stored result, the list is loading. This also makes
  // retries and filter changes immediately show the loading state.
  const requestKey = JSON.stringify([
    searchQuery,
    statusFilter,
    priorityFilter,
    order,
    page,
    tasksReloadKey,
  ]);

  const [listState, setListState] = useState({
    requestKey: '',
    tasks: [],
    pagination: null,
    error: '',
  });

  const [summaryState, setSummaryState] = useState({
    loading: true,
    data: null,
    error: '',
  });

  // taskForm is null when closed, { task: null } for create, { task } for edit.
  const [taskForm, setTaskForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const isLoading = listState.requestKey !== requestKey;
  const hasActiveFilters = Boolean(searchQuery || statusFilter || priorityFilter);
  const showClearFilters = hasActiveFilters || order !== 'asc';

  // Debounce typing so the API is not called on every keystroke.
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchQuery) return undefined;

    const timer = setTimeout(() => {
      setSearchQuery(trimmed);
      setPage(1);
    }, 320);

    return () => clearTimeout(timer);
  }, [searchInput, searchQuery]);

  // Load the current page of tasks whenever a query parameter changes.
  useEffect(() => {
    const controller = new AbortController();
    const requestedPage = page;

    fetchTasks(
      token,
      {
        search: searchQuery,
        status: statusFilter,
        priority: priorityFilter,
        order,
        page: requestedPage,
        limit: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((payload) => {
        const lastPage = Math.max(1, payload.pagination.totalPages);

        // If tasks were removed and this page no longer exists, step back to the last page.
        if (requestedPage > lastPage) {
          setPage(lastPage);
          return;
        }

        setListState({
          requestKey,
          tasks: payload.data,
          pagination: payload.pagination,
          error: '',
        });
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setListState({
          requestKey,
          tasks: [],
          pagination: null,
          error: error?.message || 'We could not load your tasks. Please try again.',
        });
      });

    return () => controller.abort();
  }, [token, searchQuery, statusFilter, priorityFilter, order, page, tasksReloadKey, requestKey]);

  // Load the per-status summary (MongoDB aggregation) separately from the list.
  useEffect(() => {
    const controller = new AbortController();

    fetchTaskSummary(token, controller.signal)
      .then((payload) => {
        setSummaryState({ loading: false, data: payload.data, error: '' });
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        setSummaryState({
          loading: false,
          data: null,
          error: error?.message || 'We could not load the task summary. Please try again.',
        });
      });

    return () => controller.abort();
  }, [token, summaryReloadKey]);

  // Auto-dismiss the success toast after a few seconds.
  useEffect(() => {
    if (!toast) return undefined;

    const timer = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  function showToast(message) {
    setToast({ id: Date.now(), message });
  }

  function scrollToTasks() {
    requestAnimationFrame(() => {
      document.getElementById('task-list-heading')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }

  function handleSearchInputChange(event) {
    setSearchInput(event.target.value);
  }

  function handleClearSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  function handleStatusFilterChange(event) {
    setStatusFilter(event.target.value);
    setPage(1);
  }

  function handlePriorityFilterChange(event) {
    setPriorityFilter(event.target.value);
    setPage(1);
  }

  function handleOrderChange(event) {
    setOrder(event.target.value);
    setPage(1);
  }

  function handleSummarySelect(nextStatus) {
    setStatusFilter((current) => (current === nextStatus ? '' : nextStatus));
    setPage(1);
    scrollToTasks();
  }

  function handleClearFilters() {
    setSearchInput('');
    setSearchQuery('');
    setStatusFilter('');
    setPriorityFilter('');
    setOrder('asc');
    setPage(1);
  }

  function handlePageChange(nextPage) {
    if (nextPage === page) return;
    setPage(nextPage);
    scrollToTasks();
  }

  function handleRetryTasks() {
    setTasksReloadKey((key) => key + 1);
  }

  function handleRetrySummary() {
    setSummaryState((current) => ({ ...current, loading: true, error: '' }));
    setSummaryReloadKey((key) => key + 1);
  }

  function handleOpenCreate() {
    setTaskForm({ task: null });
  }

  function handleOpenEdit(task) {
    setTaskForm({ task });
  }

  function handleTaskSaved(mode, message) {
    setTaskForm(null);
    showToast(message || (mode === 'edit' ? 'Task updated.' : 'Task created.'));

    // Refresh the list and the per-status summary so both reflect the change.
    setTasksReloadKey((key) => key + 1);
    setSummaryReloadKey((key) => key + 1);
  }

  function handleTaskDeleted(task, message) {
    setDeleteTarget(null);
    showToast(message || 'Task deleted.');

    // If the deleted task was the only one on this page, step back a page.
    // Otherwise refresh the current page in place.
    if (!isLoading && listState.tasks.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      setTasksReloadKey((key) => key + 1);
    }
    setSummaryReloadKey((key) => key + 1);
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  let listSummaryText = 'Loading tasks…';

  if (!isLoading && listState.error) {
    listSummaryText = 'Tasks could not be loaded.';
  } else if (!isLoading && listState.pagination) {
    const { page: currentPage, limit, total } = listState.pagination;

    if (total === 0) {
      listSummaryText = hasActiveFilters
        ? 'No tasks match your search and filters.'
        : 'No tasks yet.';
    } else {
      const start = (currentPage - 1) * limit + 1;
      const end = Math.min(currentPage * limit, total);
      listSummaryText = `Showing ${start}–${end} of ${total} ${hasActiveFilters ? 'matching ' : ''}${
        total === 1 ? 'task' : 'tasks'
      }`;
    }
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="dashboard-page">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />

          <div className="topbar-user">
            <span className="avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </span>
            <div className="topbar-user-text">
              <span className="user-name">{user?.name}</span>
              <span className="user-email">{user?.email}</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm topbar-logout" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="hero">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span className="hero-eyebrow-dot" aria-hidden="true" />
              Your workspace
            </p>
            <h1>
              {getGreeting()}, {firstName}.
            </h1>
            <p className="hero-subtitle">Here&apos;s what&apos;s moving across your tasks today.</p>
          </div>

          <div className="hero-side">
            <span className="hero-date">
              <CalendarDays size={16} aria-hidden="true" />
              {getTodayLabel()}
            </span>
            <button type="button" className="btn btn-primary hero-add" onClick={handleOpenCreate}>
              <Plus size={18} aria-hidden="true" />
              Add task
            </button>
          </div>
        </section>

        <SummaryCards
          summary={summaryState.data}
          isLoading={summaryState.loading}
          error={summaryState.error}
          activeStatus={statusFilter}
          onSelectStatus={handleSummarySelect}
          onRetry={handleRetrySummary}
        />

        <section className="tasks-panel" aria-labelledby="task-list-heading">
          <div className="tasks-panel-head">
            <div>
              <h2 id="task-list-heading">Your tasks</h2>
              <p className="tasks-panel-subtitle" aria-live="polite">
                {listSummaryText}
              </p>
            </div>
          </div>

          <div className="toolbar">
            <div className="search-field">
              <Search className="search-icon" size={18} aria-hidden="true" />
              <input
                id="task-search"
                type="search"
                className="search-input"
                placeholder="Search tasks by title…"
                aria-label="Search tasks by title"
                autoComplete="off"
                value={searchInput}
                onChange={handleSearchInputChange}
              />
              {searchInput ? (
                <button
                  type="button"
                  className="search-clear"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="select-field">
              <SlidersHorizontal className="select-icon" size={16} aria-hidden="true" />
              <select
                className="select-input"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={handleStatusFilterChange}
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="select-chevron" size={15} aria-hidden="true" />
            </div>

            <div className="select-field">
              <Flag className="select-icon" size={16} aria-hidden="true" />
              <select
                className="select-input"
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={handlePriorityFilterChange}
              >
                <option value="">All priorities</option>
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="select-chevron" size={15} aria-hidden="true" />
            </div>

            <div className="select-field select-field--sort">
              <ArrowUpDown className="select-icon" size={16} aria-hidden="true" />
              <select
                className="select-input"
                aria-label="Sort by due date"
                value={order}
                onChange={handleOrderChange}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="select-chevron" size={15} aria-hidden="true" />
            </div>

            {showClearFilters ? (
              <button type="button" className="btn btn-ghost btn-sm toolbar-clear" onClick={handleClearFilters}>
                <RotateCcw size={15} aria-hidden="true" />
                Clear filters
              </button>
            ) : null}
          </div>

          <TaskList
            tasks={isLoading ? [] : listState.tasks}
            isLoading={isLoading}
            error={isLoading ? '' : listState.error}
            onRetry={handleRetryTasks}
            onEdit={handleOpenEdit}
            onDelete={setDeleteTarget}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            onCreate={handleOpenCreate}
          />

          {!isLoading && !listState.error && listState.pagination ? (
            <Pagination pagination={listState.pagination} onPageChange={handlePageChange} />
          ) : null}
        </section>

        <footer className="dashboard-footer">
          <p>Alab Task Tracker · Tasks are private to your account.</p>
        </footer>
      </main>

      {taskForm ? (
        <TaskFormModal
          key={taskForm.task?.id ?? 'new-task'}
          task={taskForm.task}
          token={token}
          onClose={() => setTaskForm(null)}
          onSaved={handleTaskSaved}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteTaskDialog
          key={deleteTarget.id}
          task={deleteTarget}
          token={token}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleTaskDeleted}
        />
      ) : null}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
