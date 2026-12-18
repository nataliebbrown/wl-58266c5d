import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { setUpInstall } from "./lib/app/install";
import { readDraftsParam } from "./lib/drafts";
import "./index.css";

// Installable as an app (service worker, and Chrome's install prompt kept for Settings)
setUpInstall();
// ?drafts=1 previews unreviewed content anywhere in the app
readDraftsParam();

createRoot(document.getElementById("root")!).render(<App />);
