<div align="center">

  <img src="./assets/orcha-banner.svg" alt="@orcha/chat-pack — Universal Text-to-SQL and Agentic AI Chat SDK" width="100%" />

  <br />
  <br />

  <h1>@orcha/chat-pack</h1>
  <p>
    <strong>Universal Text-to-SQL &amp; Agentic AI Chat SDK</strong><br />
    Drop AI-powered database chat, live SQL tables, and interactive dashboards into <strong>React, Next.js, Vue, Angular, or plain HTML</strong> in minutes.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Agentic%20AI-7c3aed?style=for-the-badge&logo=sparkles&logoColor=white" alt="Agentic AI" />
    <img src="https://img.shields.io/badge/Text--to--SQL-06b6d4?style=for-the-badge&logo=postgresql&logoColor=white" alt="Text-to-SQL" />
    <img src="https://img.shields.io/badge/Generative%20UI-10b981?style=for-the-badge&logo=windowsterminal&logoColor=white" alt="Generative UI" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  </p>
  <p>
    <img src="https://img.shields.io/badge/React%20%7C%20Next.js-18%2F19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React / Next.js" />
    <img src="https://img.shields.io/badge/Vue%20%7C%20Angular%20%7C%20HTML-Web%20Component-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue / Angular / HTML" />
    <img src="https://img.shields.io/badge/Widget%20Bundle-7.2%20KB-a855f7?style=flat-square" alt="Bundle Size" />
    <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" />
  </p>

</div>

---

## Why `@orcha/chat-pack`?

One lightweight SDK, **every JS framework**—no duplicated UI code.

| Feature | Details |
| :--- | :--- |
| **Agentic Text-to-SQL** | Calls `POST /api/v1/query` backed by **M-Schema** grounding, read-only SQL guards, and automatic execution-error self-correction. |
| **Single-Prompt Dashboards (T2D)** | Call `orcha.generateDashboard(prompt)` and refresh live SQL anytime with **0 LLM tokens** (`refreshDashboard`). |
| **Multi-Framework Support** | Native **React / Next.js** component & hooks, plus a **7.2 KB `<orcha-chat>` Web Component** for Vue, Angular, Svelte, Laravel, and plain HTML. |
| **Shadow DOM Style Isolation** | `<orcha-chat>` never clashes with Tailwind, Bootstrap, Angular Material, or host CSS. |
| **Built-in Data UX** | Inline or floating bubble mode, dark/light theme, CSV export, latency badges, and optional SQL inspection toggle. |

---

## Quick Start

### 1. Build the SDK
```bash
pnpm install
pnpm build
```

### 2. React / Next.js (`@orcha/chat-pack/react`)

```tsx
"use client";
import { OrchaChat } from "@orcha/chat-pack/react";

export default function AnalyticsPage() {
  return (
    <OrchaChat
      baseUrl="http://localhost:3000"
      apiKey={process.env.NEXT_PUBLIC_ORCHA_API_KEY!}
      mode="inline"     // "inline" | "floating"
      theme="dark"      // "light" | "dark"
      showSqlToggle
      height={560}
    />
  );
}
```

Or use the headless hook directly:

```tsx
import { useOrchaQuery } from "@orcha/chat-pack/react";

const { ask, data, loading, error } = useOrchaQuery({
  baseUrl: "http://localhost:3000",
  apiKey: "YOUR_API_KEY",
});

await ask("Top 5 products by price");
console.log(data?.sql, data?.rows);
```

### 3. Vue / Angular / Plain HTML (`<orcha-chat>`)

Load the standalone bundle (`dist/orcha-widget.global.js`) or import `@orcha/chat-pack/web-component`, then drop the custom element anywhere:

```html
<orcha-chat
  base-url="http://localhost:3000"
  api-key="YOUR_API_KEY"
  theme="dark"
  title="Orcha SQL Assistant"
></orcha-chat>

<script src="./dist/orcha-widget.global.js"></script>
```

### 4. Core TypeScript Client (`@orcha/chat-pack`)

```ts
import { createOrchaClient } from "@orcha/chat-pack";

const orcha = createOrchaClient({
  baseUrl: "http://localhost:3000",
  apiKey: "YOUR_API_KEY",
});

// 1. Text-to-SQL JSON
const res = await orcha.query("Which items are low on stock?", { maxRows: 50 });
console.log(res.sql, res.rows, res.perf);

// 2. Single-Prompt Dashboard (T2D)
const dash = await orcha.generateDashboard("Executive sales and inventory overview");
console.log(dash.dashboard?.title, dash.dashboard?.kpis);

// 3. Zero-LLM Live Refresh
const fresh = await orcha.refreshDashboard(dash.plan);

// 4. Streaming Chat (SSE)
await orcha.chatStream(
  [{ role: "user", content: "Summarize top categories" }],
  (chunk) => process.stdout.write(chunk)
);
```

---

## Try the Examples

### React + Vite Demo
```bash
cd examples/react-vite
pnpm dev
```
Open `http://localhost:5173`, paste an API key from Orcha's **Developers** page, and toggle `inline` / `floating` and `light` / `dark` live.

### Universal HTML / Vue / Angular Demo
Open [`examples/vanilla-vue-angular.html`](./examples/vanilla-vue-angular.html) after running `pnpm build`.

---

## API Reference

| Export | Entry Point | Purpose |
| :--- | :--- | :--- |
| `OrchaClient` / `createOrchaClient` | `@orcha/chat-pack` | Typed client for `/api/v1/query`, `/api/t2d/generate`, and `/api/chat` |
| `OrchaChat` | `@orcha/chat-pack/react` | Ready-to-use inline or floating chat widget |
| `useOrchaClient` / `useOrchaQuery` | `@orcha/chat-pack/react` | React hooks for custom UIs |
| `OrchaChatElement` / `<orcha-chat>` | `@orcha/chat-pack/web-component` | Framework-agnostic Shadow DOM custom element |
| `orcha-widget.global.js` | `dist/orcha-widget.global.js` | Zero-build drop-in `<script>` bundle (7.2 KB) |

---

## Tags

`agentic-ai` · `text-to-sql` · `generative-ui` · `analytics-sdk` · `react` · `nextjs` · `vue` · `angular` · `web-component` · `typescript` · `business-intelligence` · `orcha`

---

<div align="center">
  <sub>Built with ❤️ for <strong>Orcha Agent OS</strong> · MIT License</sub>
</div>
