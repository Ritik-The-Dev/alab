import { AlertCircle, LoaderCircle, Trash2, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { deleteTask } from '../api/tasks.js';
import Modal from './Modal.jsx';

export default function DeleteTaskDialog({ task, token, onClose, onDeleted }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setError('');

    try {
      const response = await deleteTask(token, task.id);
      onDeleted(task, response.message);
    } catch (requestError) {
      // If it was already removed (for example in another tab), refresh the list too.
      if (requestError?.status === 404) {
        onDeleted(task, 'This task had already been removed.');
        return;
      }

      setError(requestError?.message || 'We could not delete this task. Please try again.');
      setIsDeleting(false);
    }
  }

  return (
    <Modal title="Delete this task?" onClose={onClose} isBusy={isDeleting} size="sm">
      <div className="confirm-body">
        <span className="confirm-icon" aria-hidden="true">
          <TriangleAlert size={24} />
        </span>
        <p className="confirm-text">
          You&apos;re about to permanently delete <strong>&ldquo;{task.title}&rdquo;</strong>. This
          action can&apos;t be undone.
        </p>

        {error ? (
          <div className="form-alert confirm-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}
      </div>

      <div className="confirm-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          disabled={isDeleting}
          data-autofocus
        >
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? (
            <>
              <LoaderCircle className="spin" size={17} aria-hidden="true" />
              Deleting…
            </>
          ) : (
            <>
              <Trash2 size={17} aria-hidden="true" />
              Delete task
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
