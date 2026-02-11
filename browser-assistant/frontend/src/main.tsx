import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AccessibilityProvider } from "./context/AccessibilityContext";
import App from "./App";
import "./App.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AccessibilityProvider>
      <App />
    </AccessibilityProvider>
  </StrictMode>,
);
