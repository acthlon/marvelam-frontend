import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import {BrowserRoute} from "react-router"
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRoute>
      <App />
    </BrowserRoute>
  </StrictMode>,
);
