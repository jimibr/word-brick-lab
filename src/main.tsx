import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
const root = createRoot(document.getElementById("root")!);
if (window.top !== window.self) {
  root.render(
    <p role="alert">
      Otevřete WordBrickLab v samostatné záložce. / Open WordBrickLab in its own
      tab.
    </p>,
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
