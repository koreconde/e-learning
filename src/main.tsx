import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { captureAdsAttribution } from "./lib/ads-attribution";
import { captureUtm } from "./lib/utm-attribution";

captureAdsAttribution();
captureUtm();

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
