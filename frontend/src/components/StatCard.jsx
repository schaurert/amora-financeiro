import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export default function StatCard({ label, value, icon, tone = 'rose', detail }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card-top">
        <span>{label}</span>
        {icon && <FontAwesomeIcon icon={icon} aria-hidden="true" />}
      </div>
      <strong>{value}</strong>
      {detail && <span className="stat-card-detail">{detail}</span>}
    </article>
  );
}
