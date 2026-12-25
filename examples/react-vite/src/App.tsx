import React, { useState } from "react";
import { OrchaChat } from "@orcha/chat-pack/react";

export default function App() {
  const [baseUrl, setBaseUrl] = useState("http://localhost:3000");
  const [apiKey, setApiKey] = useState("");
  const [mode, setMode] = useState<"inline" | "floating">("inline");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 32,
        background: theme === "dark" ? "#07050f" : "#f8fafc",
        color: theme === "dark" ? "#f1f5f9" : "#0f172a",
      }}
    >
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <h1 style={{ margin: "0 0 6px" }}>Orcha Chat Pack — React Demo</h1>
        <p style={{ margin: "0 0 20px", opacity: 0.7, fontSize: 14 }}>
          Paste an API key from your Orcha Developers Portal to query your database live.
        </p>

        {/* Connection Controls */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            marginBottom: 20,
            padding: 14,
            borderRadius: 12,
            border: "1px solid rgba(148,163,184,0.3)",
            background: theme === "dark" ? "#0d0a1a" : "#ffffff",
          }}
        >
          <input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="Orcha Base URL (http://localhost:3000)"
            style={{ flex: 1, minWidth: 200, padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste Orcha API Key..."
            style={{ flex: 1, minWidth: 220, padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
          />
          <button
            type="button"
            onClick={() => setMode((m) => (m === "inline" ? "floating" : "inline"))}
            style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", cursor: "pointer" }}
          >
            Mode: {mode}
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
            style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", cursor: "pointer" }}
          >
            Theme: {theme}
          </button>
        </div>

        {apiKey ? (
          <OrchaChat
            baseUrl={baseUrl}
            apiKey={apiKey}
            mode={mode}
            theme={theme}
            title="Orcha Data Assistant"
            showSqlToggle={true}
            height={540}
          />
        ) : (
          <div
            style={{
              padding: 40,
              textAlign: "center",
              borderRadius: 14,
              border: "1px dashed rgba(124,58,237,0.4)",
              opacity: 0.8,
            }}
          >
            Enter your Orcha API key above to launch the live chat widget.
          </div>
        )}
      </div>
    </div>
  );
}
