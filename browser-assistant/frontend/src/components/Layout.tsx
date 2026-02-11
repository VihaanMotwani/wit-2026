import type { ReactNode } from "react";
import type { ConnectionStatus } from "../types";
import { StatusBar } from "./StatusBar";

interface LayoutProps {
  status: ConnectionStatus;
  children: ReactNode;
}

export function Layout({ status, children }: LayoutProps) {
  return (
    <>
      <a href="#transcript" className="skip-link">
        Skip to transcript
      </a>

      <header className="app-header" role="banner">
        <h1>Wit</h1>
        <p className="subtitle">Voice-controlled browser assistant</p>
        <StatusBar status={status} />
      </header>

      <main className="app-main" id="main">
        {children}
      </main>
    </>
  );
}
