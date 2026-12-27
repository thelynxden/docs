import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { App } from "./App.tsx";
import type { Page } from "./content.ts";

export const render = (page: Page | null, missing: boolean) => renderToString(<StrictMode><App page={page} missing={missing} /></StrictMode>);
