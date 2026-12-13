// Use real pages for each design so the browser can open any comparison link directly.
const review = (() => {
  const root = document.documentElement;
  const version = root.dataset.version;
  const current = new URL(location.href);
  const isCertificate = Boolean(document.getElementById("certificate"));
  const palettes = {
    burgundy: ["Burgundy", "#7a293c", "#511e2d", "#923849", "#571e30", "#a33443"],
    rust:     ["Rust",     "#934429", "#612d20", "#a65536", "#713218", "#a34123"],
    olive:    ["Olive",    "#56602e", "#333d1f", "#69733a", "#3b461e", "#646e29"],
    forest:   ["Forest",   "#295544", "#18392e", "#386a55", "#1e4133", "#357459"],
    teal:     ["Teal",     "#146269", "#123c44", "#21777c", "#14454d", "#196970"],
    navy:     ["Navy",     "#294972", "#172f50", "#395d8d", "#193257", "#375f90"],
    plum:     ["Plum",     "#633e6e", "#402448", "#80538d", "#472a50", "#7f4b86"],
    charcoal: ["Charcoal", "#41444a", "#22242a", "#555962", "#2e3035", "#575860"]
  };
  const initial = current.searchParams.get("color");
  let color = Object.hasOwn(palettes, initial) ? initial : "burgundy";
  const bar = document.createElement("nav");
  bar.className = "review";
  bar.setAttribute("aria-label", "Design review");
  bar.innerHTML = `
    <div class="review-inner">
      <div class="review-versions">
        <span class="review-caption">Design</span>
        <div class="review-tabs">
          <a data-version="v1">V1</a>
          <a data-version="v2">V2</a>
          <a data-version="v3">V3</a>
        </div>
      </div>
      <div class="review-colors">
        <span class="review-caption" id="color-name" aria-live="polite"></span>
        <div class="review-swatches" role="group" aria-label="V3 color"></div>
      </div>
      <button type="button" class="review-copy" title="Copy the design without any personal details">
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8">
          <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/>
        </svg>
        <span aria-live="polite">Copy design link</span>
      </button>
    </div>`;
  document.body.prepend(bar);

  const tabs = bar.querySelectorAll("[data-version]");
  const colors = bar.querySelector(".review-colors");
  const copy = bar.querySelector(".review-copy");
  const copyText = copy.querySelector("span");
  const form = document.getElementById("nomination-form");
  const transferKey = "gsat-review:switch";
  let feedbackTimer;

  // This link deliberately excludes all form data, personal nomination IDs and fragments.
  function designLink() {
    const url = new URL(isCertificate ? "certificate.html?nomination=sample" : "./", current);
    if (version === "v3") {
      url.searchParams.set("color", color);
      const phase = current.searchParams.get("release");
      if (!isCertificate && ["before", "after"].includes(phase)) url.searchParams.set("release", phase);
    }
    return url.href;
  }

  function withColor(href) {
    const url = new URL(href, current);
    if (version === "v3" || color !== "burgundy") url.searchParams.set("color", color);
    return url.href;
  }

  function updateLinks() {
    for (const tab of tabs) {
      const other = tab.dataset.version;
      const url = new URL("../" + other + "/" + (isCertificate ? "certificate.html" : ""), current);
      url.search = current.search;
      if (isCertificate) url.hash = location.hash;
      tab.href = withColor(url);
    }
    document.querySelectorAll(".site-header a, .empty-state a").forEach(link => {
      link.href = withColor(link.href);
    });
    const share = document.getElementById("share-url");
    if (share?.value) {
      share.value = withColor(share.value);
      document.getElementById("open-certificate").href = share.value;
      document.getElementById("copy-status").textContent = "";
    }
    clearTimeout(feedbackTimer);
    copyText.textContent = "Copy design link";
  }

  function applyColor(name) {
    color = name;
    const [label, accent, deep, highlight, shade, stamp] = palettes[name];
    for (const [key, value] of Object.entries({ accent, deep, highlight, shade, stamp })) {
      root.style.setProperty("--" + key, value);
    }
    root.dataset.color = name;
    if (name === "burgundy") root.style.removeProperty("--frame");
    else root.style.setProperty("--frame", "url('../assets/frames/" + name + ".png')");
    document.querySelector('meta[name="theme-color"]').content = accent;
    bar.querySelector("#color-name").textContent = label;
    colors.querySelectorAll("button").forEach(button => {
      button.setAttribute("aria-pressed", button.dataset.color === name);
    });
  }

  if (version === "v3") {
    for (const [name, [label, accent]] of Object.entries(palettes)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.color = name;
      button.title = label;
      button.setAttribute("aria-label", label);
      button.style.setProperty("--swatch", accent);
      button.addEventListener("click", () => {
        applyColor(name);
        history.replaceState(null, "", withColor(location.href));
        updateLinks();
      });
      colors.querySelector(".review-swatches").append(button);
    }
    applyColor(color);
  } else {
    colors.remove();
    const hint = document.createElement("a");
    hint.className = "review-hint";
    hint.textContent = "Try 8 colors in V3 →";
    hint.href = withColor("../v3/" + (isCertificate ? "certificate.html" + current.search + current.hash : current.search));
    hint.dataset.version = "v3";
    copy.before(hint);
  }

  for (const tab of tabs) {
    if (tab.dataset.version === version) tab.setAttribute("aria-current", "page");
  }
  updateLinks();

  // Transfer one draft in the current tab, never in a query string.
  bar.addEventListener("click", event => {
    const tab = event.target.closest("a[data-version]");
    if (!tab || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (tab.dataset.version === version) {
      event.preventDefault();
      return;
    }
    if (!form) return;
    const draft = Object.fromEntries(new FormData(form));
    draft.id = new URL(document.getElementById("share-url").value || location.href).searchParams.get("nomination");
    draft.ready = !document.getElementById("share-view").hidden;
    draft.target = tab.href;
    try {
      sessionStorage.setItem(transferKey, JSON.stringify(draft));
    } catch {
      // Navigation still works with browser storage disabled.
    }
  });

  function takeDraft() {
    try {
      const data = sessionStorage.getItem(transferKey);
      sessionStorage.removeItem(transferKey);
      const draft = JSON.parse(data);
      if (draft?.target === location.href) return draft;
    } catch {
      // No saved draft in this tab.
    }
    return null;
  }

  copy.addEventListener("click", async () => {
    const link = designLink();
    try {
      await navigator.clipboard.writeText(link);
      if (link !== designLink()) return;
      copyText.textContent = "Link copied!";
      clearTimeout(feedbackTimer);
      feedbackTimer = setTimeout(() => { copyText.textContent = "Copy design link"; }, 2500);
    } catch {
      window.prompt("Copy this design link", link);
    }
  });
  return { version, withColor, takeDraft };
})();
