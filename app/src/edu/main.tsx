import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import EduApp from "./EduApp";
import "../styles.css";

const rootElement = document.getElementById("root");
if (rootElement === null) throw new Error("missing #root element");
createRoot(rootElement).render(
  <StrictMode>
    <EduApp />
  </StrictMode>,
);
