export function GamesPage() {
  return (
    <div className="placeholder-page">
      <div className="placeholder-icon" aria-hidden="true">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="6" x2="10" y1="12" y2="12" />
          <line x1="8" x2="8" y1="10" y2="14" />
          <line x1="15" x2="15.01" y1="13" y2="13" />
          <line x1="18" x2="18.01" y1="11" y2="11" />
          <rect x="2" y="6" width="20" height="12" rx="2" />
        </svg>
      </div>
      <h2 className="placeholder-title">Games</h2>
      <p className="placeholder-description">
        Browser-based games are coming soon. Play solo or challenge friends in real time.
      </p>
      <div className="placeholder-chips" role="list" aria-label="Upcoming features">
        <span className="chip" role="listitem">Trivia</span>
        <span className="chip" role="listitem">Word games</span>
        <span className="chip" role="listitem">Puzzles</span>
        <span className="chip" role="listitem">Multiplayer</span>
      </div>
    </div>
  );
}
