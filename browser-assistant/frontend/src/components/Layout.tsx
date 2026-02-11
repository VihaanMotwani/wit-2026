import type { ReactNode } from "react";
import type { PageId } from "../types";
import { Navigation } from "./Navigation";
import { AccessibilityPanel } from "./AccessibilityPanel";

interface LayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
}

const PAGE_TITLES: Record<PageId, string> = {
  assistant: "Assistant",
  games: "Games",
  community: "Community",
};

export function Layout({ currentPage, onNavigate, children }: LayoutProps) {
  return (
    <>
      <a href="#page-content" className="skip-link">
        Skip to content
      </a>

      <header className="app-header" role="banner">
        <div className="app-header-inner">
          <div className="app-brand">
            <h1 className="app-logo">Wit</h1>
          </div>
          <nav className="app-header-nav" aria-label="Page">
            <span className="app-page-title">{PAGE_TITLES[currentPage]}</span>
          </nav>
          <div className="app-header-actions">
            <AccessibilityPanel />
          </div>
        </div>
      </header>

      <div className="app-shell">
        <Navigation currentPage={currentPage} onNavigate={onNavigate} />
        <main
          className="app-main"
          id="page-content"
          role="tabpanel"
          aria-labelledby={`tab-${currentPage}`}
        >
          {children}
        </main>
      </div>
    </>
  );
}
