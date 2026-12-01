export function PageFeedback({ loading, error, onRetry }) {
  if (loading) {
    return <div className="feedback-card" role="status">Carregando dados...</div>;
  }
  if (error) {
    return (
      <div className="feedback-card feedback-card--error" role="alert">
        <div>
          <strong>Não foi possível carregar as informações.</strong>
          <p>{error}</p>
        </div>
        <button className="button button--secondary" type="button" onClick={onRetry}>
          Tentar novamente
        </button>
      </div>
    );
  }
  return null;
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state-mark" aria-hidden="true">✦</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
