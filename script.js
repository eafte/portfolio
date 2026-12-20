(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  // ---------- Footer year ----------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---------- Theme ----------
  // The inline <head> script already resolved the theme before first paint.
  // This block only takes over interaction, and persistence.
  const toggle = document.getElementById("themeToggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const STORAGE_KEY = "ei_portfolio_theme";

  // localStorage can throw in sandboxed frames - never let that break the page.
  const storage = (function () {
    try {
      const s = window.localStorage;
      s.getItem(STORAGE_KEY);
      return s;
    } catch (e) {
      return null;
    }
  })();

  function saveTheme(theme) {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      /* ignore */
    }
  }

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function updateToggleUi(theme) {
    if (!toggle) return;
    const label = toggle.querySelector(".theme__label");
    const isLight = theme === "light";
    if (label) label.textContent = isLight ? "Dark mode" : "Light mode";
    toggle.setAttribute(
      "aria-label",
      isLight ? "Switch to dark mode" : "Switch to light mode"
    );
  }

  function updateThemeColor(theme) {
    if (!themeColor) return;
    themeColor.setAttribute("content", theme === "dark" ? "#0b1210" : "#f5f5ec");
  }

  function applyTheme(theme) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    updateToggleUi(theme);
    updateThemeColor(theme);
  }

  applyTheme(currentTheme());

  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = currentTheme() === "dark" ? "light" : "dark";
      saveTheme(next);
      applyTheme(next);
    });
  }

  // Keep every section in the document for print, search and no-script access.
  const sections = [...document.querySelectorAll("main > .section")];
  const links = [...document.querySelectorAll("#index a")];
  const pane = document.getElementById("content");
  function showSection(initial) {
    const target = document.getElementById(location.hash.slice(1));
    if (target === pane) {
      pane.focus();
      return;
    }
    const current = target?.closest("main > .section") || sections[0];
    for (const section of sections) section.hidden = section !== current;
    for (const link of links) {
      if (link.hash === "#" + current.id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (target?.matches(".entry")) target.querySelector("details").open = true;
    if (!target || target === document.body) {
      window.scrollTo(0, 0);
      return;
    }
    const destination = target === current ? pane : target;
    destination.tabIndex = -1;
    if (!initial) destination.focus({preventScroll: true});
    destination.scrollIntoView({block: "start"});
  }
  window.addEventListener("hashchange", () => showSection(false));
  for (const link of links) {
    link.addEventListener("click", event => {
      if (link.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        showSection(false);
      }
    });
  }
  showSection(true);

  // ---------- Print: expand disclosures ----------
  // A printed page cannot be clicked open, so print with every <details>
  // expanded, then put
  // each one back exactly as the visitor left it.
  const allDetails = document.querySelectorAll("details");
  if (allDetails.length) {
    let printStates = null;
    window.addEventListener("beforeprint", () => {
      printStates = Array.from(allDetails, (d) => d.open);
      allDetails.forEach((d) => { d.open = true; });
    });
    window.addEventListener("afterprint", () => {
      if (!printStates) return;
      allDetails.forEach((d, i) => { d.open = printStates[i]; });
      printStates = null;
    });
  }

  // ---------- Copy email ----------
  const copyBtn = document.getElementById("copyEmailBtn");
  const emailLink = document.querySelector('.contact__action a[href^="mailto:"]');
  if (copyBtn && emailLink) {
    const textSpan = copyBtn.querySelector(".copy__text");
    let resetTimer;

    function showCopyStatus(copied) {
      if (textSpan) textSpan.textContent = copied ? "Copied!" : "Copy failed";
      copyBtn.classList.toggle("is-copied", copied);
      copyBtn.setAttribute(
        "aria-label",
        copied ? "Email address copied" : "Unable to copy email address"
      );
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        if (textSpan) textSpan.textContent = "Copy";
        copyBtn.classList.remove("is-copied");
        copyBtn.setAttribute("aria-label", "Copy email address");
      }, 2000);
    }

    copyBtn.addEventListener("click", async () => {
      const address = emailLink.getAttribute("href").slice("mailto:".length);
      const email = decodeURIComponent(address.split("?")[0]);

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          showCopyStatus(true);
          return;
        } catch (e) {
          /* Try the fallback below. */
        }
      }

      const input = document.createElement("input");
      input.value = email;
      input.tabIndex = -1;
      input.style.position = "fixed";
      input.style.opacity = "0";
      let copied = false;
      try {
        document.body.appendChild(input);
        input.focus();
        input.select();
        copied = document.execCommand("copy");
      } catch (e) {
        /* The browser may deny clipboard access. */
      } finally {
        input.remove();
        copyBtn.focus({ preventScroll: true });
      }
      showCopyStatus(copied);
    });
  }
})();
