import { AlertCircle, ChevronDown, LoaderCircle, Save } from 'lucide-react';
import { useState } from 'react';

import {
  createTask,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  updateTask,
} from '../api/tasks.js';
import { toFormErrors } from '../utils/apiErrors.js';
import { getTodayDateValue } from '../utils/dates.js';
import { EMPTY_TASK_VALUES, taskToFormValues, validateTask } from '../utils/taskValidation.js';
import Modal from './Modal.jsx';

const FIELD_NAMES = ['title', 'description', 'status', 'priority', 'dueDate'];

export default function TaskFormModal({ task, token, onClose, onSaved }) {
  const isEditing = Boolean(task);

  const [values, setValues] = useState(() =>
    isEditing
      ? taskToFormValues(task)
      : { ...EMPTY_TASK_VALUES, dueDate: getTodayDateValue() },
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((current) => ({ ...current, [name]: value }));

    if (errors[name]) {
      setErrors((current) => ({ ...current, [name]: undefined }));
    }
    if (formError) setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving) return;

    const nextErrors = validateTask(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      document.getElementById(Object.keys(nextErrors)[0])?.focus();
      return;
    }

    const payload = {
      title: values.title.trim(),
      description: values.description.trim(),
      status: values.status,
      priority: values.priority,
      dueDate: values.dueDate,
    };

    setIsSaving(true);
    setFormError('');

    try {
      const response = isEditing
        ? await updateTask(token, task.id, payload)
        : await createTask(token, payload);

      onSaved(isEditing ? 'edit' : 'create', response.message);
    } catch (error) {
      const { fieldErrors, formError: nextFormError } = toFormErrors(error, FIELD_NAMES);
      setErrors(fieldErrors);
      setFormError(nextFormError);

      const firstInvalidField = Object.keys(fieldErrors)[0];
      if (firstInvalidField) document.getElementById(firstInvalidField)?.focus();
      setIsSaving(false);
    }
  }

  return (
    <Modal
      title={isEditing ? 'Edit task' : 'Add a new task'}
      subtitle={
        isEditing
          ? 'Update the details and save your changes.'
          : 'Capture what needs to be done and when it is due.'
      }
      onClose={onClose}
      isBusy={isSaving}
    >
      {formError ? (
        <div className="form-alert modal-alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <form className="task-form" onSubmit={handleSubmit} noValidate>
        <div className={`field${errors.title ? ' field--error' : ''}`}>
          <div className="field-label-row">
            <label className="field-label" htmlFor="task-title">
              Title
            </label>
            <span className="field-limit">{values.title.length}/100</span>
          </div>
          <input
            id="task-title"
            name="title"
            type="text"
            className="text-input"
            placeholder="e.g. Prepare the sprint demo"
            autoComplete="off"
            maxLength={100}
            data-autofocus
            value={values.title}
            onChange={handleChange}
            disabled={isSaving}
            aria-invalid={errors.title ? 'true' : undefined}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
          />
          {errors.title ? (
            <p id="task-title-error" className="field-error" role="alert">
              {errors.title}
            </p>
          ) : null}
        </div>

        <div className={`field${errors.description ? ' field--error' : ''}`}>
          <div className="field-label-row">
            <label className="field-label" htmlFor="task-description">
              Description
              <span className="field-optional">Optional</span>
            </label>
            <span className="field-limit">{values.description.length}/2000</span>
          </div>
          <textarea
            id="task-description"
            name="description"
            className="text-input task-textarea"
            placeholder="Add a little context, links or next steps…"
            rows={4}
            maxLength={2000}
            value={values.description}
            onChange={handleChange}
            disabled={isSaving}
            aria-invalid={errors.description ? 'true' : undefined}
            aria-describedby={errors.description ? 'task-description-error' : undefined}
          />
          {errors.description ? (
            <p id="task-description-error" className="field-error" role="alert">
              {errors.description}
            </p>
          ) : null}
        </div>

        <div className="form-row">
          <div className={`field${errors.status ? ' field--error' : ''}`}>
            <label className="field-label" htmlFor="task-status">
              Status
            </label>
            <div className="task-select-wrap">
              <select
                id="task-status"
                name="status"
                className="text-input task-select"
                value={values.status}
                onChange={handleChange}
                disabled={isSaving}
                aria-invalid={errors.status ? 'true' : undefined}
                aria-describedby={errors.status ? 'task-status-error' : undefined}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="task-select-chevron" size={16} aria-hidden="true" />
            </div>
            {errors.status ? (
              <p id="task-status-error" className="field-error" role="alert">
                {errors.status}
              </p>
            ) : null}
          </div>

          <div className={`field${errors.priority ? ' field--error' : ''}`}>
            <label className="field-label" htmlFor="task-priority">
              Priority
            </label>
            <div className="task-select-wrap">
              <select
                id="task-priority"
                name="priority"
                className="text-input task-select"
                value={values.priority}
                onChange={handleChange}
                disabled={isSaving}
                aria-invalid={errors.priority ? 'true' : undefined}
                aria-describedby={errors.priority ? 'task-priority-error' : undefined}
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="task-select-chevron" size={16} aria-hidden="true" />
            </div>
            {errors.priority ? (
              <p id="task-priority-error" className="field-error" role="alert">
                {errors.priority}
              </p>
            ) : null}
          </div>
        </div>

        <div className={`field${errors.dueDate ? ' field--error' : ''}`}>
          <label className="field-label" htmlFor="task-due-date">
            Due date
          </label>
          <input
            id="task-due-date"
            name="dueDate"
            type="date"
            className="text-input"
            value={values.dueDate}
            onChange={handleChange}
            disabled={isSaving}
            aria-invalid={errors.dueDate ? 'true' : undefined}
            aria-describedby={errors.dueDate ? 'task-due-date-error' : undefined}
          />
          {errors.dueDate ? (
            <p id="task-due-date-error" className="field-error" role="alert">
              {errors.dueDate}
            </p>
          ) : null}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? (
              <>
                <LoaderCircle className="spin" size={17} aria-hidden="true" />
                Saving…
              </>
            ) : (
              <>
                <Save size={17} aria-hidden="true" />
                {isEditing ? 'Save changes' : 'Create task'}
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
