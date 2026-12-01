import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleCheck,
  faCircleExclamation,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import { useApiHealth } from '../hooks/useApiHealth.js';

const statusContent = {
  loading: {
    label: 'Conectando à API',
    icon: faSpinner,
    className: 'status--loading',
  },
  online: {
    label: 'Conectada à API',
    icon: faCircleCheck,
    className: 'status--online',
  },
  offline: {
    label: 'API indisponível',
    icon: faCircleExclamation,
    className: 'status--offline',
  },
};

export default function ApiConnectionStatus() {
  const health = useApiHealth();
  const content = statusContent[health.status];

  return (
    <div
      className={`connection-status ${content.className}`}
      role="status"
      aria-live="polite"
      title={health.message || content.label}
    >
      <FontAwesomeIcon
        icon={content.icon}
        spin={health.status === 'loading'}
        aria-hidden="true"
      />
      <span>{content.label}</span>
    </div>
  );
}
