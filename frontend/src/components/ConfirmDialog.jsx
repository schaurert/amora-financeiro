import { useState } from 'react';
import { useToast } from '../contexts/ToastContext.jsx';
import Modal from './Modal.jsx';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  pendingLabel = 'Processando...',
  onClose,
  onConfirm,
}) {
  const notify = useToast();
  const [confirming, setConfirming] = useState(false);

  async function confirm() {
    setConfirming(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setConfirming(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose} compact closeDisabled={confirming}>
      <div className="confirm-dialog">
        <p>{message}</p>
        <div className="modal-actions">
          <button
            className="button button--secondary"
            type="button"
            disabled={confirming}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            className="button button--primary"
            type="button"
            disabled={confirming}
            onClick={confirm}
          >
            {confirming ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
