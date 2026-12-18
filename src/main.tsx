import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { setUpInstall } from "./lib/app/install";
import "./index.css";

// Installable as an app (service worker, and Chrome's install prompt kept for Settings)
setUpInstall();

createRoot(document.getElementById("root")!).render(<App />);
