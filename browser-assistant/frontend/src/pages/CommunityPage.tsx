export function CommunityPage() {
  return (
    <div className="placeholder-page">
      <div className="placeholder-icon" aria-hidden="true">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      </div>
      <h2 className="placeholder-title">Community</h2>
      <p className="placeholder-description">
        Connect with friends, share sessions, and collaborate. Your community hub is on the way.
      </p>
      <div className="placeholder-chips" role="list" aria-label="Upcoming features">
        <span className="chip" role="listitem">Friends list</span>
        <span className="chip" role="listitem">Activity feed</span>
        <span className="chip" role="listitem">Shared sessions</span>
        <span className="chip" role="listitem">Chat rooms</span>
      </div>
    </div>
  );
}
