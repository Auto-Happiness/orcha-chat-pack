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
        .ellipsis { display: inline-flex; align-items: center; gap: 5px; padding: 2px 0; }
        .ellipsis span {
          width: 6px; height: 6px; border-radius: 50%; background: #7c3aed;
          display: inline-block; animation: orcha-ellipsis 1.2s infinite ease-in-out;
        }
        .ellipsis span:nth-child(2) { animation-delay: 0.18s; }
        .ellipsis span:nth-child(3) { animation-delay: 0.36s; }
        @keyframes orcha-ellipsis {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.35; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
        .caret {
          display: inline-block; width: 2px; height: 1em; margin-left: 2px;
          vertical-align: -0.12em; background: #7c3aed;
          animation: orcha-caret 0.8s steps(1) infinite;
        }
        @keyframes orcha-caret {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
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

      const loadingEl = this.appendBubble("bot", "");
      loadingEl.style.width = "auto";
      loadingEl.innerHTML = `<span class="ellipsis" aria-label="Loading response"><span></span><span></span><span></span></span>`;
      try {
        const res = await this.getClient().query(q, { maxRows: 50, execute: true });
        const rowCount = res.rowCount ?? res.rows?.length ?? 0;
        loadingEl.style.width = "";
        const replyText =
          res.executed !== false && rowCount === 0
            ? res.summary
              ? `No matching records found. (${res.summary})`
              : "No matching records found."
            : res.summary || `Returned ${rowCount} row(s).`;

        await this.typeText(loadingEl, replyText);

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

  private typeText(el: HTMLDivElement, text: string): Promise<void> {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || text.length === 0) {
      el.textContent = text;
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      el.textContent = "";
      const textNode = document.createTextNode("");
      const caret = document.createElement("span");
      caret.className = "caret";
      el.appendChild(textNode);
      el.appendChild(caret);

      let idx = 0;
      const stepSize = Math.max(1, Math.ceil(text.length / 45));
      const timer = window.setInterval(() => {
        idx = Math.min(text.length, idx + stepSize);
        textNode.textContent = text.slice(0, idx);
        this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
        if (idx >= text.length) {
          window.clearInterval(timer);
          caret.remove();
          resolve();
        }
      }, 18);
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
