import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./i18n/config";
import App from "./App.jsx";
import { loadCatalog, warmSearch } from "./services/api/products";

// Take over scroll restoration before the first render (the browser would restore too early).
if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

// Start downloading the catalog at once so the home categories are ready sooner.
// Not on a search page: that one is answered by the server, and pulling 15,000+
// products would only slow it down.
const onSearchPage = /[?&](search|q)=/.test(window.location.search);
if (!onSearchPage) loadCatalog().catch(() => {});
// The search itself runs on the server; ask it to get ready in the background.
warmSearch();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
