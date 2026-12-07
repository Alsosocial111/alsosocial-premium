(() => {
  const launcher = document.querySelector("#as-assistant-launcher");
  const dialog = document.querySelector("#as-assistant");
  if (!launcher || !dialog) return;

  const content = dialog.querySelector(".as-assistant-content");
  const status = dialog.querySelector(".as-assistant-status");
  const message = status.querySelector("p");
  const contactLink = status.querySelector("a");
  const tagName = "elevenlabs-convai";
  const embedUrl = "https://unpkg.com/@elevenlabs/convai-widget-embed@0.28.1/dist/index.js";
  let embedPromise;
  let opening;

  function loadEmbed() {
    if (customElements.get(tagName)) return Promise.resolve();
    if (embedPromise) return embedPromise;

    embedPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = window.setTimeout(fail, 12000);

      function fail() {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error("Widget script failed to load"));
      }

      script.src = embedUrl;
      script.async = true;
      script.addEventListener("error", fail, { once: true });
      script.addEventListener("load", () => {
        window.clearTimeout(timeout);
        if (customElements.get(tagName)) resolve();
        else fail();
      }, { once: true });
      document.head.append(script);
    }).catch(error => {
      embedPromise = undefined;
      throw error;
    });

    return embedPromise;
  }

  function createWidget() {
    const widget = document.createElement(tagName);
    const attributes = {
      "agent-id": "agent_1001m8k41h0ve74rm99tk0xk6ceg",
      layout: "page",
      "avatar-image-url": "/assets/assistant-ghost.png",
      "show-conversation-id": "false",
      "syntax-highlight-theme": "dark",
      "markdown-link-allowed-hosts": "www.wealsosocial.com,wealsosocial.com",
      "markdown-link-allow-http": "false"
    };
    for (const [name, value] of Object.entries(attributes)) widget.setAttribute(name, value);
    const colors = {
      base: "#121212",
      "base-hover": "#171717",
      "base-active": "#272727",
      "base-border": "#42423a",
      "base-subtle": "#bdbdb1",
      "base-primary": "#f8f8f3",
      "base-error": "#ff9d9d",
      accent: "#fff900",
      "accent-hover": "#e7e100",
      "accent-active": "#cbc600",
      "accent-border": "#969200",
      "accent-subtle": "#424000",
      "accent-primary": "#101010"
    };
    for (const [name, value] of Object.entries(colors)) {
      widget.style.setProperty("--el-" + name, value);
    }
    return widget;
  }

  function waitForWidget(widget, signal) {
    const root = widget.shadowRoot;
    const selector = '[data-variant="page"]';
    if (root?.querySelector(selector)) return Promise.resolve();
    if (!root) return Promise.reject(new Error("Widget could not initialize"));

    return new Promise((resolve, reject) => {
      const observer = new MutationObserver(() => {
        if (root.querySelector(selector)) {
          cleanup();
          resolve();
        }
      });
      const timeout = window.setTimeout(abort, 10000);

      function cleanup() {
        window.clearTimeout(timeout);
        observer.disconnect();
        signal.removeEventListener("abort", abort);
      }

      function abort() {
        cleanup();
        reject(new Error("Widget initialization ended"));
      }

      observer.observe(root, { childList: true, subtree: true });
      signal.addEventListener("abort", abort, { once: true });
    });
  }

  launcher.addEventListener("click", async () => {
    if (dialog.open) return;
    opening?.abort();
    content.querySelector(tagName)?.remove();
    const { signal } = opening = new AbortController();
    message.textContent = "Connecting to Sam…";
    contactLink.hidden = true;
    status.hidden = false;
    dialog.showModal();
    launcher.setAttribute("aria-expanded", "true");

    let widget;
    try {
      await loadEmbed();
      if (signal.aborted || !dialog.open) return;
      widget = createWidget();
      content.append(widget);
      await waitForWidget(widget, signal);
      if (!signal.aborted && dialog.open) status.hidden = true;
    } catch {
      widget?.remove();
      if (signal.aborted || !dialog.open) return;
      message.textContent = "Sam is unavailable right now.";
      contactLink.hidden = false;
    }
  });

  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    opening?.abort();
    content.querySelector(tagName)?.remove();
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus({ preventScroll: true });
  });

  dialog.querySelector(".as-assistant-close").addEventListener("click", () => dialog.close());
  launcher.hidden = false;
})();
