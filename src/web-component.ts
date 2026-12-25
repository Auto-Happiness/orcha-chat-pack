import { OrchaClient } from "./client";

/**
 * Framework-agnostic `<orcha-chat>` Web Component.
 * Works natively in Vue, Angular, Svelte, Laravel, WordPress, and plain HTML
 * with Shadow DOM style isolation.
 *
 * Usage:
 *   <orcha-chat base-url="http://localhost:3000" api-key="YOUR_KEY" theme="dark"></orcha-chat>
 */
export class OrchaChatElement extends HTMLElement {
  private shadow: ShadowRoot;
  private messagesEl!: HTMLDivElement;
  private inputEl!: HTMLInputElement;
  private sendBtn!: HTMLButtonElement;

  static get observedAttributes() {
    return ["base-url", "api-key", "config-id", "model-id", "theme", "title", "placeholder"];
  }

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  private getClient(): OrchaClient {
    return new OrchaClient({
      baseUrl: this.getAttribute("base-url") || "http://localhost:3000",
      apiKey: this.getAttribute("api-key") || "",
      configId: this.getAttribute("config-id") || undefined,
      modelId: this.getAttribute("model-id") || undefined,
    });
  }

  private render() {
    const isDark = this.getAttribute("theme") === "dark";
    const title = this.getAttribute("title") || "Orcha Data Assistant";
    const placeholder = this.getAttribute("placeholder") || "Ask anything about your database...";

    this.shadow.innerHTML = `
      <style>
        :host { display: block; font-family: system-ui, -apple-system, sans-serif; }
        .wrap {
          display: flex; flex-direction: column; height: 520px; width: 100%;
          background: ${isDark ? "#0d0a1a" : "#ffffff"};
          color: ${isDark ? "#f1f5f9" : "#0f172a"};
          border: 1px solid ${isDark ? "rgba(168,85,247,0.3)" : "#e2e8f0"};
          border-radius: 16px; overflow: hidden;
        }
        .hdr {
          padding: 12px 16px; font-weight: 700; font-size: 14px;
          background: ${isDark ? "#13102a" : "#f8fafc"};
          border-bottom: 1px solid ${isDark ? "rgba(168,85,247,0.25)" : "#e2e8f0"};
        }
        .msgs { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
        .bubble { padding: 10px 12px; border-radius: 10px; font-size: 13px; line-height: 1.5; max-width: 92%; }
        .user { align-self: flex-end; background: #7c3aed; color: #fff; }
        .bot { align-self: flex-start; background: ${isDark ? "#13102a" : "#f8fafc"}; border: 1px solid ${isDark ? "rgba(168,85,247,0.25)" : "#e2e8f0"}; width: 100%; box-sizing: border-box; }
        .tbl-wrap { overflow-x: auto; margin-top: 8px; border: 1px solid ${isDark ? "rgba(168,85,247,0.25)" : "#e2e8f0"}; border-radius: 8px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { padding: 6px 10px; text-align: left; border-bottom: 1px solid ${isDark ? "rgba(255,255,255,0.06)" : "#e2e8f0"}; white-space: nowrap; }
        th { color: #a855f7; font-size: 11px; text-transform: uppercase; }
        form {
          display: flex; gap: 8px; padding: 12px;
          background: ${isDark ? "#13102a" : "#f8fafc"};
          border-top: 1px solid ${isDark ? "rgba(168,85,247,0.25)" : "#e2e8f0"};
        }
        input {
          flex: 1; padding: 8px 12px; border-radius: 10px; font-size: 13px; outline: none;
          border: 1px solid ${isDark ? "rgba(168,85,247,0.3)" : "#cbd5e1"};
          background: ${isDark ? "#0d0a1a" : "#ffffff"}; color: inherit;
        }
        button {
          padding: 8px 16px; border-radius: 10px; border: none; background: #7c3aed;
          color: #fff; font-weight: 600; font-size: 13px; cursor: pointer;
        }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
      </style>
      <div class="wrap">
        <div class="hdr">✦ ${title}</div>
        <div class="msgs"></div>
        <form>
          <input type="text" placeholder="${placeholder}" />
          <button type="submit">Send</button>
        </form>
      </div>
    `;

    this.messagesEl = this.shadow.querySelector(".msgs")!;
    this.inputEl = this.shadow.querySelector("input")!;
    this.sendBtn = this.shadow.querySelector("button")!;
    const form = this.shadow.querySelector("form")!;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const q = this.inputEl.value.trim();
      if (!q) return;

      this.appendBubble("user", q);
      this.inputEl.value = "";
      this.sendBtn.disabled = true;

      const loadingEl = this.appendBubble("bot", "Querying database...");
      try {
        const res = await this.getClient().query(q, { maxRows: 50, execute: true });
        loadingEl.textContent = res.summary || `Returned ${res.rowCount ?? 0} row(s).`;
        if (res.rows && res.rows.length > 0) {
          const cols = res.columns || Object.keys(res.rows[0]);
          const tblWrap = document.createElement("div");
          tblWrap.className = "tbl-wrap";
          const table = document.createElement("table");
          const thead = document.createElement("thead");
          const trH = document.createElement("tr");
          cols.forEach((c) => {
            const th = document.createElement("th");
            th.textContent = c;
            trH.appendChild(th);
          });
          thead.appendChild(trH);
          table.appendChild(thead);

          const tbody = document.createElement("tbody");
          res.rows.slice(0, 25).forEach((row) => {
            const tr = document.createElement("tr");
            cols.forEach((c) => {
              const td = document.createElement("td");
              td.textContent = row[c] == null ? "null" : String(row[c]);
              tr.appendChild(td);
            });
            tbody.appendChild(tr);
          });
          table.appendChild(tbody);
          tblWrap.appendChild(table);
          loadingEl.appendChild(tblWrap);
        }
      } catch (err: any) {
        loadingEl.textContent = `Error: ${err?.message || "Query failed"}`;
        loadingEl.style.color = "#ef4444";
      } finally {
        this.sendBtn.disabled = false;
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      }
    });
  }

  private appendBubble(kind: "user" | "bot", text: string): HTMLDivElement {
    const div = document.createElement("div");
    div.className = `bubble ${kind}`;
    div.textContent = text;
    this.messagesEl.appendChild(div);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    return div;
  }
}

export function registerOrchaChatElement(tagName = "orcha-chat") {
  if (typeof window !== "undefined" && !customElements.get(tagName)) {
    customElements.define(tagName, OrchaChatElement);
  }
}

// Auto-register when loaded in a browser
registerOrchaChatElement();
