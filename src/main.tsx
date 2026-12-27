import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { remember, type Page } from "./content.ts";
import "./index.css";

const root = document.getElementById("root")!, data = document.getElementById("page");
const page: Page | null = data ? JSON.parse(data.textContent) : null;
if (page) remember(page);
// Built pages are prerendered; the development page is not
if (root.firstElementChild) hydrateRoot(root, <StrictMode><App page={page} missing={!!data && !page} /></StrictMode>);
else createRoot(root).render(<StrictMode><App page={null} missing={false} /></StrictMode>);
