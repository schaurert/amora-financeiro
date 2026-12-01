import { useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';

export default function Modal({
  title,
  children,
  onClose,
  wide = false,
  compact = false,
  closeDisabled = false,
}) {
  useEffect(() => {
    if (closeDisabled) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, closeDisabled]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (!closeDisabled && event.target === event.currentTarget) onClose();
    }}>
      <section
        className={`modal-card ${wide ? 'modal-card--wide' : ''} ${compact ? 'modal-card--compact' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <header className="modal-header">
          <h2 id="modal-title">{title}</h2>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            aria-label="Fechar"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
