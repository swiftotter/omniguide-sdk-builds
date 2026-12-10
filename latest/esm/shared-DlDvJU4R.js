const SEARCH_ICON_VIEWBOX = "0 0 20.5627 20.5674";
const SEARCH_ICON_BOX = "21";
const SEARCH_ICON_PATHS = `<path d="M9.4953 2C8.01204 2 6.56162 2.43967 5.32831 3.26367C2.83318 4.93087 1.55452 8.01993 2.13983 10.9629C2.42923 12.4177 3.14271 13.7548 4.19159 14.8037C6.31348 16.9255 9.59339 17.5769 12.3654 16.4287C15.1387 15.2798 16.9953 12.5021 16.9953 9.5H18.9953C18.9953 10.8103 18.7176 12.1086 18.197 13.3018C17.5727 14.7328 17.593 16.4891 18.6971 17.5929L20.5627 19.458L19.4533 20.5674L17.5853 18.6994C16.4819 17.5959 14.7266 17.5782 13.292 18.1923C9.7981 19.6879 5.55216 18.9923 2.77753 16.2178C1.44898 14.8892 0.544506 13.1962 0.177917 11.3535C-0.563569 7.62581 1.05663 3.71231 4.21698 1.60059C5.77919 0.55682 7.61648 0 9.4953 0V2Z" fill="currentColor"/>
  <path d="M13.7531 0.0488281C13.8338 4.32301 14.6717 5.16046 18.9455 5.24121C19.0082 5.73809 19.0081 6.26091 18.9455 6.75781C14.6719 6.83856 13.8339 7.67665 13.7531 11.9502C13.2563 12.0129 12.7333 12.0129 12.2365 11.9502C12.1558 7.67642 11.3183 6.83848 7.04413 6.75781C6.98149 6.26096 6.98141 5.73804 7.04413 5.24121C11.3185 5.16054 12.1558 4.32324 12.2365 0.0488281C12.7333 -0.0138614 13.2563 -0.0138114 13.7531 0.0488281Z" fill="currentColor"/>`;
const DEFAULT_SEARCH_ICON = `<svg width="${SEARCH_ICON_BOX}" height="${SEARCH_ICON_BOX}" viewBox="${SEARCH_ICON_VIEWBOX}" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${SEARCH_ICON_PATHS}
</svg>`;
const TRIGGER_STYLE_ID = "omniguide-search-trigger-styles";
const RETURN_FOCUS = "data-omniguide-return-focus";
function rememberOpener(input) {
  forgetOpener();
  input.setAttribute(RETURN_FOCUS, "");
}
function forgetOpener() {
  document.querySelectorAll(`[${RETURN_FOCUS}]`).forEach((el) => el.removeAttribute(RETURN_FOCUS));
}
function addTrackedListener(listeners2, element, event, handler, options) {
  element.addEventListener(event, handler, options);
  listeners2.push({ element, event, handler, options });
}
function removeTrackedListeners(listeners2) {
  for (const { element, event, handler, options } of listeners2) {
    element.removeEventListener(event, handler, options);
  }
  listeners2.length = 0;
}
function injectSearchStyles(selectors, rootId) {
  if (document.getElementById(TRIGGER_STYLE_ID)) return;
  const quickSearchResults = (selectors == null ? void 0 : selectors.quickSearchResults) ?? '.quickSearchResults, [data-search="quickResults"]';
  const quickSearchSelectors = quickSearchResults.split(",").map((s) => `body.ai-search-active ${s.trim()}`).join(",\n    ");
  const style = document.createElement("style");
  style.id = TRIGGER_STYLE_ID;
  style.textContent = `
    ${quickSearchSelectors} {
      display: none !important;
    }
    #${rootId} {
      z-index: 10000;
    }
  `;
  document.head.appendChild(style);
}
const DEFAULT_ICON_MAX_SIZE = "20px";
function readHostIconStyle(svg) {
  const cs = getComputedStyle(svg);
  return { fill: cs.fill, verticalAlign: cs.verticalAlign };
}
function buildDefaultIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", SEARCH_ICON_BOX);
  svg.setAttribute("height", SEARCH_ICON_BOX);
  svg.setAttribute("viewBox", SEARCH_ICON_VIEWBOX);
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = SEARCH_ICON_PATHS;
  return svg;
}
function sizeDefaultIcon(svg) {
  svg.style.maxWidth = DEFAULT_ICON_MAX_SIZE;
  svg.style.height = "auto";
  svg.style.alignSelf = "center";
}
const UNUSABLE_HOST_FILL = /^(none|transparent|rgb\(0,\s*0,\s*0\)|rgba\([^)]*,\s*0(\.0+)?\s*\))$/i;
function applyHostFill(svg, hostFill) {
  if (hostFill && !UNUSABLE_HOST_FILL.test(hostFill)) {
    svg.style.color = hostFill;
  }
}
function alignIconToHost(svg, hostVerticalAlign) {
  const stated = hostVerticalAlign && hostVerticalAlign !== "baseline";
  svg.style.verticalAlign = stated ? hostVerticalAlign : "middle";
}
function parseSvg(markup) {
  const temp = document.createElement("div");
  temp.innerHTML = markup;
  const svg = temp.querySelector("svg");
  if (svg && (temp.children.length !== 1 || temp.firstElementChild !== svg)) {
    console.warn("[Omniguide] search.icon contained markup outside the <svg>; only the <svg> is used.");
  }
  return svg;
}
function resolveReplacementIcon(iconSvg, host) {
  const customIcon = iconSvg ? parseSvg(iconSvg) : null;
  if (iconSvg && !customIcon) {
    console.warn("[Omniguide] search.icon is not parseable SVG markup — falling back to the built-in icon.");
  }
  if (customIcon) return customIcon;
  const icon = buildDefaultIcon();
  sizeDefaultIcon(icon);
  applyHostFill(icon, host.fill);
  alignIconToHost(icon, host.verticalAlign);
  return icon;
}
function displacedIconName(svg) {
  var _a, _b, _c;
  const title = (_b = (_a = svg.querySelector("title")) == null ? void 0 : _a.textContent) == null ? void 0 : _b.trim();
  if (title) return title;
  return ((_c = svg.getAttribute("aria-label")) == null ? void 0 : _c.trim()) ?? "";
}
function hasOwnAccessibleName(control) {
  var _a, _b, _c, _d;
  if ((_a = control.getAttribute("aria-label")) == null ? void 0 : _a.trim()) return true;
  if ((_b = control.getAttribute("aria-labelledby")) == null ? void 0 : _b.trim()) return true;
  if ((_c = control.getAttribute("title")) == null ? void 0 : _c.trim()) return true;
  const clone = control.cloneNode(true);
  clone.querySelectorAll("svg").forEach((el) => el.remove());
  return !!((_d = clone.textContent) == null ? void 0 : _d.trim());
}
function preserveAccessibleName(control, displaced) {
  if (hasOwnAccessibleName(control)) return;
  const name = displacedIconName(displaced);
  if (name) control.setAttribute("aria-label", name);
}
function swapSearchIcon(selectors, iconSvg) {
  const expandSelector = (selectors == null ? void 0 : selectors.searchExpandButton) ?? "#quick-search-expand";
  const searchExpand = document.querySelector(expandSelector);
  if (!searchExpand) return null;
  const existingSvg = searchExpand.querySelector("svg");
  if (!existingSvg) return null;
  const host = readHostIconStyle(existingSvg);
  preserveAccessibleName(searchExpand, existingSvg);
  existingSvg.replaceWith(resolveReplacementIcon(iconSvg, host));
  return searchExpand;
}
function isWordPressEnvironment(selectors) {
  var _a;
  const wpSearchButton = ((_a = selectors == null ? void 0 : selectors.wordpress) == null ? void 0 : _a.searchButton) ?? ".header-search-btn";
  return window.location.pathname.includes("/blog") || document.querySelector(wpSearchButton) !== null || document.body.classList.contains("blog");
}
function overrideWordPressSearch(selectors, openSearch, listeners2) {
  const wp = (selectors == null ? void 0 : selectors.wordpress) ?? {};
  const wpSearchButton = wp.searchButton ?? ".header-search-btn";
  const wpSearchForms = wp.searchForms ?? ".header-search form, form.search-form";
  const wpSearchInputs = wp.searchInputs ?? '.header-search input[type="search"], .search-field';
  document.querySelectorAll(wpSearchButton).forEach((button) => {
    addTrackedListener(listeners2, button, "click", ((e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openSearch("", "wordpress_search_button");
    }), true);
  });
  document.querySelectorAll(wpSearchForms).forEach((form) => {
    addTrackedListener(listeners2, form, "submit", ((e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const input = form.querySelector('input[type="search"], .search-field');
      const query = (input == null ? void 0 : input.value) ?? "";
      openSearch(query, "wordpress_search_form_submit");
      if (input) input.value = "";
    }), true);
  });
  document.querySelectorAll(wpSearchInputs).forEach((input) => {
    addTrackedListener(listeners2, input, "focus", ((e) => {
      var _a;
      rememberOpener(e.target);
      e.preventDefault();
      e.stopImmediatePropagation();
      (_a = e.target) == null ? void 0 : _a.blur();
      openSearch("", "wordpress_search_input_focus");
    }), true);
  });
}
function overrideDesktopSearch(selectors, openSearch, listeners2) {
  const searchToggles = (selectors == null ? void 0 : selectors.searchToggles) ?? '.navUser-action--quickSearch, [aria-label="Search toggle"]';
  const searchInputs = (selectors == null ? void 0 : selectors.searchInputs) ?? 'input[name="search_query"]';
  const searchForms = (selectors == null ? void 0 : selectors.searchForms) ?? 'form[action="/search.php"], form[data-search="quickSearch"]';
  const mobileMenu = (selectors == null ? void 0 : selectors.mobileMenu) ?? "#mobileMenu, .mobileMenu-search";
  document.querySelectorAll(searchToggles).forEach((toggle) => {
    addTrackedListener(listeners2, toggle, "click", ((e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openSearch("", "nav_search_button");
    }), true);
  });
  const isInMobileMenu = (el) => {
    const menuSelectors = mobileMenu.split(",").map((s) => s.trim());
    return menuSelectors.some((selector) => el.closest(selector));
  };
  document.querySelectorAll(searchInputs).forEach((input) => {
    if (isInMobileMenu(input)) return;
    const open = (el) => {
      rememberOpener(el);
      el.blur();
      const query = el.value;
      el.value = "";
      openSearch(query, "search_input_focus");
    };
    addTrackedListener(listeners2, input, "focus", ((e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      open(e.target);
    }), true);
    if (document.activeElement === input) open(input);
  });
  document.querySelectorAll(searchForms).forEach((form) => {
    if (isInMobileMenu(form)) return;
    addTrackedListener(listeners2, form, "submit", ((e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const firstInputSelector = (searchInputs.split(",")[0] ?? searchInputs).trim();
      const input = form.querySelector(firstInputSelector);
      const query = (input == null ? void 0 : input.value) ?? "";
      openSearch(query, "search_form_submit");
      if (input) input.value = "";
    }), true);
  });
}
function setupMobileSearch(config, openSearch) {
  var _a, _b, _c, _d;
  const replacementId = "ai-mobile-search-replacement";
  const styleId = "ai-mobile-search-styles";
  const breakpoint = ((_b = (_a = config.ui) == null ? void 0 : _a.mobile) == null ? void 0 : _b.breakpoint) ?? 767;
  const searchWidth = ((_d = (_c = config.ui) == null ? void 0 : _c.mobile) == null ? void 0 : _d.searchWidth) ?? "80%";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      @media (max-width: ${breakpoint}px) {
        .navPages-quickSearch form,
        .navPages-quickSearch input,
        .navPages-quickSearch button[type="submit"] {
          display: none !important;
        }
        #${replacementId} {
          display: flex !important;
        }
        body.ai-search-active {
          position: fixed;
          width: 100%;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          overflow: hidden;
        }
      }
      @media (min-width: ${breakpoint + 1}px) {
        #${replacementId} {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }
  function createSearchReplacement() {
    const container = document.createElement("div");
    container.id = replacementId;
    container.setAttribute("role", "button");
    container.setAttribute("aria-label", "Open conversational search");
    container.setAttribute("tabindex", "0");
    Object.assign(container.style, {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "8px 16px",
      backgroundColor: "var(--_og-surface-muted, #f5f5f5)",
      border: "1px solid var(--_og-border-control, #ddd)",
      borderRadius: "8px",
      cursor: "pointer",
      width: searchWidth,
      transition: "all 0.2s ease"
    });
    const iconSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    iconSvg.setAttribute("viewBox", "0 0 24 24");
    iconSvg.setAttribute("fill", "none");
    iconSvg.setAttribute("stroke", "currentColor");
    iconSvg.setAttribute("stroke-width", "2");
    iconSvg.setAttribute("stroke-linecap", "round");
    iconSvg.setAttribute("stroke-linejoin", "round");
    Object.assign(iconSvg.style, { width: "20px", height: "20px", flexShrink: "0", color: "var(--_og-text-secondary, #666)" });
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", "11");
    circle.setAttribute("cy", "11");
    circle.setAttribute("r", "8");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "m21 21-4.35-4.35");
    iconSvg.appendChild(circle);
    iconSvg.appendChild(path);
    const text = document.createElement("span");
    Object.assign(text.style, {
      fontSize: "14px",
      color: "var(--_og-text, #333)",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis"
    });
    text.textContent = "Conversational Search";
    container.appendChild(iconSvg);
    container.appendChild(text);
    container.addEventListener("mouseenter", () => {
      container.style.backgroundColor = "var(--_og-surface-2, #e8e8e8)";
      container.style.borderColor = "var(--_og-border-strong, #ccc)";
    });
    container.addEventListener("mouseleave", () => {
      container.style.backgroundColor = "var(--_og-surface-muted, #f5f5f5)";
      container.style.borderColor = "var(--_og-border-control, #ddd)";
    });
    container.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openSearch("", "mobile_menu_search");
    });
    container.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openSearch("", "mobile_menu_search_keyboard");
      }
    });
    return container;
  }
  function replaceSearchBar() {
    if (document.getElementById(replacementId)) return true;
    const searchContainer = document.querySelector(".navPages-quickSearch");
    if (!searchContainer) return false;
    const replacement = createSearchReplacement();
    searchContainer.innerHTML = "";
    searchContainer.appendChild(replacement);
    requestAnimationFrame(() => {
      replacement.style.width = "auto";
      requestAnimationFrame(() => {
        replacement.style.width = searchWidth;
      });
    });
    return true;
  }
  let retryTimer;
  if (!replaceSearchBar()) {
    retryTimer = setTimeout(replaceSearchBar, 100);
  }
  const observer = new MutationObserver(() => {
    const searchContainer = document.querySelector(".navPages-quickSearch");
    if (searchContainer && !document.getElementById(replacementId)) {
      replaceSearchBar();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return {
    destroy() {
      var _a2, _b2;
      clearTimeout(retryTimer);
      (_a2 = document.getElementById(replacementId)) == null ? void 0 : _a2.remove();
      (_b2 = document.getElementById(styleId)) == null ? void 0 : _b2.remove();
      observer.disconnect();
    }
  };
}
function setupSearchTrigger(config, onOpenSearch) {
  var _a, _b, _c, _d, _e;
  const listeners2 = [];
  const rootId = ((_a = config.selectors) == null ? void 0 : _a.rootContainer) ?? "ai-search-root";
  let triggerElement = null;
  let customCleanup = null;
  let mobileCleanup = null;
  let reservedGutter = false;
  const releaseBody = () => {
    if (document.body.getAttribute("data-omniguide-search") !== config.websiteId) return;
    document.body.classList.remove("ai-search-active");
    document.body.removeAttribute("data-omniguide-search");
    if (reservedGutter) document.documentElement.style.scrollbarGutter = "";
    reservedGutter = false;
  };
  const closeSearch = () => {
    releaseBody();
    window.dispatchEvent(new CustomEvent("closeAISearch", {
      detail: { websiteId: config.websiteId }
    }));
  };
  const openSearch = (query = "", source = "unknown") => {
    const root = document.documentElement;
    if (!root.style.scrollbarGutter && window.innerWidth > root.clientWidth) {
      root.style.scrollbarGutter = "stable";
      reservedGutter = true;
    }
    if (!source.endsWith("_input_focus")) forgetOpener();
    document.body.classList.add("ai-search-active");
    document.body.setAttribute("data-omniguide-search", config.websiteId);
    onOpenSearch(query, source);
  };
  injectSearchStyles(config.selectors, rootId);
  if (config.renderTrigger && ((_b = config.replace) == null ? void 0 : _b.selector)) {
    const mount = document.querySelector(config.replace.selector);
    if (mount) {
      triggerElement = mount;
      customCleanup = config.renderTrigger({
        mount,
        open: (query) => openSearch(query ?? "", "custom_trigger"),
        close: closeSearch
      });
    }
  } else if ((_c = config.replace) == null ? void 0 : _c.selector) {
    const mount = document.querySelector(config.replace.selector);
    if (mount) {
      triggerElement = mount;
      const strategy = config.replace.strategy ?? "replace";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", "AI Search");
      btn.innerHTML = config.icon ?? DEFAULT_SEARCH_ICON;
      btn.style.cssText = "cursor:pointer;background:none;border:none;padding:0;display:inline-flex;align-items:center;";
      addTrackedListener(listeners2, btn, "click", () => openSearch("", "custom_selector_trigger"));
      if (strategy === "replace") {
        mount.replaceWith(btn);
        triggerElement = btn;
      } else if (strategy === "append") {
        mount.appendChild(btn);
        triggerElement = btn;
      } else if (strategy === "before") {
        (_d = mount.parentNode) == null ? void 0 : _d.insertBefore(btn, mount);
        triggerElement = btn;
      } else if (strategy === "after") {
        (_e = mount.parentNode) == null ? void 0 : _e.insertBefore(btn, mount.nextSibling);
        triggerElement = btn;
      }
    }
  } else {
    triggerElement = swapSearchIcon(config.selectors, config.icon);
    if (isWordPressEnvironment(config.selectors)) {
      overrideWordPressSearch(config.selectors, openSearch, listeners2);
    } else {
      overrideDesktopSearch(config.selectors, openSearch, listeners2);
    }
    mobileCleanup = setupMobileSearch(config, openSearch);
  }
  const handleClose = ((e) => {
    var _a2;
    if (((_a2 = e.detail) == null ? void 0 : _a2.websiteId) && e.detail.websiteId !== config.websiteId) return;
    releaseBody();
  });
  window.addEventListener("closeAISearch", handleClose);
  return {
    openSearch,
    addIntentListeners(onIntent) {
      var _a2;
      let fired = false;
      const intentHandler = () => {
        if (fired) return;
        fired = true;
        onIntent();
      };
      const intentListeners = [];
      if (triggerElement) {
        addTrackedListener(intentListeners, triggerElement, "mouseenter", intentHandler);
        addTrackedListener(intentListeners, triggerElement, "focusin", intentHandler);
      }
      const searchToggles = ((_a2 = config.selectors) == null ? void 0 : _a2.searchToggles) ?? '.navUser-action--quickSearch, [aria-label="Search toggle"]';
      document.querySelectorAll(searchToggles).forEach((toggle) => {
        addTrackedListener(intentListeners, toggle, "mouseenter", intentHandler);
        addTrackedListener(intentListeners, toggle, "focusin", intentHandler);
      });
      const keyHandler = ((e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "k") {
          intentHandler();
        }
      });
      addTrackedListener(intentListeners, document, "keydown", keyHandler);
      return () => removeTrackedListeners(intentListeners);
    },
    destroy() {
      var _a2;
      removeTrackedListeners(listeners2);
      window.removeEventListener("closeAISearch", handleClose);
      if (typeof customCleanup === "function") customCleanup();
      mobileCleanup == null ? void 0 : mobileCleanup.destroy();
      (_a2 = document.getElementById(TRIGGER_STYLE_ID)) == null ? void 0 : _a2.remove();
    }
  };
}
const loadedCss = /* @__PURE__ */ new Map();
function loadCss(url) {
  const pending = loadedCss.get(url) ?? appendStylesheet(url);
  loadedCss.set(url, pending);
  return pending;
}
function appendStylesheet(url) {
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = url;
    link.onload = () => resolve();
    link.onerror = () => {
      loadedCss.delete(url);
      link.remove();
      reject(new Error(`[Omniguide] Failed to load CSS: ${url}`));
    };
    document.head.appendChild(link);
  });
}
function prefetchCss(url) {
  if (loadedCss.has(url)) return;
  if (document.querySelector(`link[rel="preload"][href="${url}"]`)) return;
  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "style";
  link.href = url;
  document.head.appendChild(link);
}
let reactPromise = null;
async function ensureReact() {
  if (window.React && window.ReactDOM) return;
  if (reactPromise) return reactPromise;
  const base = new URL("data:video/mp2t;base64,LyoqCiAqIEBzd2lmdG90dGVyL29tbmlndWlkZS1idW5kbGUKICoKICogUHJlLWJ1aWx0IFVNRCBidW5kbGUgZm9yIE9tbmlndWlkZSBBSSBTREsuCiAqIFdvcmtzIHZpYSA8c2NyaXB0PiB0YWcg4oCUIG5vIGJ1aWxkIHRvb2xpbmcgcmVxdWlyZWQuCiAqCiAqIFVzYWdlOgogKiAgIDxsaW5rIHJlbD0ic3R5bGVzaGVldCIgaHJlZj0ib21uaWd1aWRlLXNkay5jc3MiPgogKiAgIDxzY3JpcHQgc3JjPSJvbW5pZ3VpZGUtc2RrLnN0YW5kYWxvbmUuanMiPjwvc2NyaXB0PgogKiAgIDxzY3JpcHQ+CiAqICAgICBPbW5pZ3VpZGUuaW5pdCh7IHdlYnNpdGVJZDogJ2h0dHBzOi8vbXlzdG9yZS5jb20vJyB9KTsKICogICA8L3NjcmlwdD4KICoKICogT3IgZGVjbGFyYXRpdmVseToKICogICA8c2NyaXB0IHNyYz0ib21uaWd1aWRlLXNkay5zdGFuZGFsb25lLmpzIiBkYXRhLW9tbmlndWlkZS1jb25maWc9J3sid2Vic2l0ZUlkIjoiaHR0cHM6Ly9teXN0b3JlLmNvbS8ifSc+PC9zY3JpcHQ+CiAqLwoKLy8gU2lkZS1lZmZlY3QgaW1wb3J0OiBleHRyYWN0cyBDU1MgaW50byBvbW5pZ3VpZGUtc2RrLmNzcwppbXBvcnQgJ0Bzd2lmdG90dGVyL29tbmlndWlkZS1zdHlsZXMnOwoKaW1wb3J0IHsKICBsb2dnZXIsCiAgaW5pdFByZXZpZXdGcm9tUXVlcnlQYXJhbSwKICBlbmFibGVQcmV2aWV3LAogIGNsZWFyUHJldmlld0FwaVVybCwKICBpc1ByZXZpZXdNb2RlLAogIHNldEN1cnJlbnRQYWdlT3ZlcnJpZGUsCiAgc2V0V2hvbGVQcmljZXMsCiAgY29uZmlndXJlUHJpY2VPdmVycmlkZXMsCiAgcmVmcmVzaFByaWNlcywKICBhcHBseVVpSTE4biwKICBsb2NhbGVNZW1vcnksCiAgc3RhcnREYXRhTGF5ZXJCcmlkZ2UsCiAgLy8gSW1wb3J0ZWQsIG5vdCBqdXN0IHJlLWV4cG9ydGVkOiBgZXhwb3J0IHsgeCB9IGZyb20gJ+KApidgIGNyZWF0ZXMgbm8gbG9jYWwKICAvLyBiaW5kaW5nLCBhbmQgdGhlIHdpbmRvdy5PbW5pZ3VpZGUgbGl0ZXJhbCBiZWxvdyBuZWVkcyB0aGUgdmFsdWUgaXRzZWxmLgogIGdldEFuYWx5dGljc0FkYXB0ZXJIZWFsdGgsCiAgaXNEYXRhTGF5ZXJCcmlkZ2VFbmFibGVkLAogIGVuc3VyZVBhZ2VFdmVudFNlcnZpY2UsCiAgZ2V0QXBpQmFzZVVybCwKICBzdGFydENvbnRleHRUb2tlbiwKICBnZXRFeHBlcmltZW50QXJtLAp9IGZyb20gJ0Bzd2lmdG90dGVyL29tbmlndWlkZS1jb3JlJzsKaW1wb3J0IHR5cGUgeyBCdW5kbGVJbml0Q29uZmlnLCBPbW5pZ3VpZGVJbnN0YW5jZSB9IGZyb20gJy4vdHlwZXMuanMnOwppbXBvcnQgeyBidWlsZENvbmZpZywgYnVpbGRQbGF0Zm9ybUFkYXB0ZXIgfSBmcm9tICcuL2RlZmF1bHRzLmpzJzsKaW1wb3J0IHsgdmFsaWRhdGVJbml0Q29uZmlnIH0gZnJvbSAnLi92YWxpZGF0ZS1jb25maWcuanMnOwppbXBvcnQgeyBhcHBseVRva2VucyB9IGZyb20gJy4vdG9rZW5zLmpzJzsKCmltcG9ydCB7IGF1dG9Jbml0IH0gZnJvbSAnLi9hdXRvLWluaXQuanMnOwppbXBvcnQgeyBzZXR1cFZhcmlhbnRQcmVzZWxlY3QgfSBmcm9tICcuL3ZhcmlhbnQtcHJlc2VsZWN0LmpzJzsKaW1wb3J0IHsgY3JlYXRlU3RhcnQsIHdhcm5JZkV4cGVyaW1lbnRJZ25vcmVkIH0gZnJvbSAnLi9zdGFydC5qcyc7CgovLyBDaGVjayBxdWVyeSBwYXJhbSBvdmVycmlkZSBiZWZvcmUgYW55IGluaXQoKSBjYWxsCmluaXRQcmV2aWV3RnJvbVF1ZXJ5UGFyYW0oKTsKCi8vIFJlLWV4cG9ydCB0eXBlcyBmb3IgYWR2YW5jZWQgY29uc3VtZXJzCmV4cG9ydCB0eXBlIHsgQnVuZGxlSW5pdENvbmZpZywgT21uaWd1aWRlSW5zdGFuY2UgfSBmcm9tICcuL3R5cGVzLmpzJzsKCi8vIFJlLWV4cG9ydCBpbnRlZ3JhdGlvbiBjbGFzc2VzIGFuZCB1dGlsaXRpZXMgZm9yIGFkdmFuY2VkIHVzYWdlCmV4cG9ydCB7CiAgQkNTZWFyY2hJbnRlZ3JhdGlvbiwKICBCQ1Byb2R1Y3RGaXRJbnRlZ3JhdGlvbiwKICBCQ0NhdGVnb3J5R3VpZGVJbnRlZ3JhdGlvbiwKICBjcmVhdGVCaWdDb21tZXJjZUFkYXB0ZXIsCiAgaW5pdEJpZ0NvbW1lcmNlQWRhcHRlciwKICBjcmVhdGVCaWdDb21tZXJjZUNvbXBhdCwKICBMQVRFTkNZLAogIFJlc3BvbnNlVGltZXIsCiAgY3JlYXRlUmVzcG9uc2VUaW1lciwKfSBmcm9tICdAc3dpZnRvdHRlci9vbW5pZ3VpZGUtYmlnY29tbWVyY2UnOwoKLy8gUmUtZXhwb3J0IGNvcmUgdXRpbGl0aWVzIGZvciB0aGVtZSB3cmFwcGVyIGZpbGVzIGFuZCBjdXN0b20gc2V0dXBzCmV4cG9ydCB7CiAgY3JlYXRlU2Vzc2lvblNlcnZpY2UsCiAgY3JlYXRlQ29uc2VudFNlcnZpY2UsCiAgTnVsbFBsYXRmb3JtQWRhcHRlciwKICBjcmVhdGVQbGF0Zm9ybUFkYXB0ZXIsCiAgZ2V0UGFnZUNvbnRleHQsCiAgY2FwdHVyZVBhZ2VDb250ZXh0LAogIHRyYWNrRXZlbnQsCiAgdXBkYXRlRXZlbnRDb250ZXh0LAogIGdldENvbnNlbnRTdGF0ZSwKfSBmcm9tICdAc3dpZnRvdHRlci9vbW5pZ3VpZGUtY29yZSc7CgpleHBvcnQgeyBPbW5pZ3VpZGVQcm92aWRlciB9IGZyb20gJ0Bzd2lmdG90dGVyL29tbmlndWlkZS1yZWFjdCc7CgovLyBQTFAgc3VyZmFjZSAoU09JLTYzOSkg4oCUIGNocm9tZSBleHQgKyBUcmFjdC1zdHlsZSBkaXJlY3QtaW5zdGFsbCBjb25zdW1lcnMKLy8gcGljayB1cCB0aGUgY29udGFpbmVyLCBob29rcywgYW5kIGhlbHBlcnMgdmlhIHdpbmRvdy5PbW5pZ3VpZGUgaW4gdGhlCi8vIHN0YW5kYWxvbmUvZXh0ZXJuYWwgYnVpbGRzLiBUaGUgbnBtLXBhY2thZ2UgY29uc3VtcHRpb24gcGF0aCAobW9jay1zdG9yZQovLyArIGZ1dHVyZSBTREsgY29uc3VtZXJzKSBpbXBvcnRzIGZyb20gYEBzd2lmdG90dGVyL29tbmlndWlkZS1wcm9kdWN0LWxpc3RgCi8vIGRpcmVjdGx5OyBib3RoIHJlYWNoIHRoZSBzYW1lIGV4cG9ydHMuCmV4cG9ydCB7CiAgUHJvZHVjdExpc3RDb250YWluZXIsCiAgQ2F0ZWdvcnlIZWFkZXIsCiAgUHJvZHVjdEdyaWQsCiAgLy8gSG9zdHMgdGhhdCBwYWludCB0aGUgc2tlbGV0b24gYmVmb3JlIHRoaXMgYnVuZGxlIHBhcnNlcyB1c2UgdGhlIHN0YXRpYwogIC8vIG1hcmt1cCBjb250cmFjdCBpbnN0ZWFkIChzZWUgUHJvZHVjdExpc3RTa2VsZXRvbidzIGRvY2Jsb2NrKTsgdGhpcyBpcyBmb3IKICAvLyBob3N0cyBkcml2aW5nIHRoZWlyIG93biBSZWFjdCB0cmVlLgogIFByb2R1Y3RMaXN0U2tlbGV0b24sCiAgVG9vbGJhciwKICBTb3J0U2VsZWN0LAogIEZhY2V0U2lkZWJhciwKICBNdWx0aVNlbGVjdEZhY2V0LAogIFByaWNlUmFuZ2VGYWNldCwKICBBY3RpdmVGaWx0ZXJzLAogIExvYWRNb3JlLAogIFJlZGlyZWN0RHJpbGxkb3duLAogIFNPUlRfVkFMVUVTLAogIHBhcnNlRmlsdGVycywKICBidWlsZFVybCwKICBwdXNoRmlsdGVycywKICBmZXRjaFBMUCwKICBTRVNTSU9OX0lEX0hFQURFUiwKICB1c2VQcm9kdWN0TGlzdCwKICB1c2VXZWJWaXRhbHNCZWFjb24sCiAgcmVuZGVyUHJvZHVjdExpc3QsCiAgcmVuZGVyU2VhcmNoUmVzdWx0cywKICB0eXBlIFJlbmRlclByb2R1Y3RMaXN0Q29uZmlnLAogIHR5cGUgUmVuZGVyU2VhcmNoUmVzdWx0c0NvbmZpZywKICB0eXBlIFJlbmRlclByb2R1Y3RMaXN0SGFuZGxlLAp9IGZyb20gJ0Bzd2lmdG90dGVyL29tbmlndWlkZS1wcm9kdWN0LWxpc3QnOwoKLy8gU2hhcmVkIHByb2R1Y3QtZGlzcGxheSBwcmltaXRpdmVzIHVzZWQgYnkgUExQICsgZnV0dXJlIGNhcm91c2VsIFVJLgpleHBvcnQgewogIFByb2R1Y3RUaWxlLAogIFByb2R1Y3RJbWFnZSwKICBQcmljZUJsb2NrLAogIEZsYWdCYWRnZXMsCiAgVmFyaWFudFN3YXRjaGVzLAogIFByb2R1Y3RUaWxlU2tlbGV0b24sCn0gZnJvbSAnQHN3aWZ0b3R0ZXIvb21uaWd1aWRlLWNhdGFsb2cnOwoKLy8gQ2Fyb3VzZWwgc3VyZmFjZSAoU09JLTY0MCkg4oCUIG5hcnJhdGl2ZS1sZWQgcmVjb21tZW5kYXRpb24gcm93cyBmb3IgUERQICsKLy8gaG9tZS9DTVMgcGFnZXMuIENocm9tZSBleHRlbnNpb24gY29uc3VtZXMgdmlhIHdpbmRvdy5PbW5pZ3VpZGUucmVuZGVyQ2Fyb3VzZWwuCmV4cG9ydCB7CiAgQ2Fyb3VzZWxDb250YWluZXIsCiAgQ2Fyb3VzZWxSb3csCiAgQ2Fyb3VzZWxDYXJkLAogIENhcm91c2VsUm93U2tlbGV0b24sCiAgZmV0Y2hDYXJvdXNlbCwKICBDQVJPVVNFTF9FTVBUWSwKICBDYXJvdXNlbFNsb3ROb3RGb3VuZEVycm9yLAogIHVzZUNhcm91c2VsLAogIHVzZUNhcm91c2VsRXZlbnRzLAogIHVzZUNhcm91c2VsVmlzaWJpbGl0eSwKICBjcmVhdGVWaXNpYmlsaXR5VHJhY2tlciwKICBidWlsZENhcm91c2VsRXZlbnRFbmRwb2ludCwKICBtYWtlQ2Fyb3VzZWxFdmVudFNlcmlhbGl6ZXIsCiAgcmVuZGVyQ2Fyb3VzZWwsCiAgdHlwZSBSZW5kZXJDYXJvdXNlbEhhbmRsZSwKICB0eXBlIENhcm91c2VsQ29udGFpbmVyUHJvcHMsCiAgdHlwZSBGZXRjaENhcm91c2VsQ29uZmlnLAp9IGZyb20gJ0Bzd2lmdG90dGVyL29tbmlndWlkZS1jYXJvdXNlbCc7CgpkZWNsYXJlIGNvbnN0IF9fT01OSUdVSURFX1ZFUlNJT05fXzogc3RyaW5nOwoKLyoqCiAqIEdldCB0aGUgYnVuZGxlIHZlcnNpb24uCiAqLwpleHBvcnQgZnVuY3Rpb24gZ2V0VmVyc2lvbigpOiBzdHJpbmcgewogIHJldHVybiBfX09NTklHVUlERV9WRVJTSU9OX187Cn0KCi8qKgogKiBJbml0aWFsaXplIHRoZSBPbW5pZ3VpZGUgU0RLIHdpdGggYSBzaW1wbGlmaWVkIGNvbmZpZy4KICoKICogVGhpcyBpcyB0aGUgcHJpbWFyeSBBUEkgZm9yIHNjcmlwdC10YWcgY29uc3VtZXJzLgogKiBJdCBidWlsZHMgdGhlIGZ1bGwgY29uZmlnLCBjcmVhdGVzIGEgcGxhdGZvcm0gYWRhcHRlciwKICogYW5kIGluaXRpYWxpemVzIGFsbCBlbmFibGVkIGZlYXR1cmUgaW50ZWdyYXRpb25zLgogKi8KLyoqCiAqIFN0YXJ0IHRoZSBkYXRhTGF5ZXIgYnJpZGdlIG9uY2UgcGVyIGluaXQsIGlmIHRoZSBzdG9yZWZyb250IGFza2VkIGZvciBpdC4KICoKICogVGhlIHJldHVybmVkIGRldGFjaCBpcyBkcm9wcGVkIG9uIHB1cnBvc2U6IHRoZSBicmlkZ2UgbGl2ZXMgYXMgbG9uZyBhcyB0aGUKICogZG9jdW1lbnQgZG9lcy4gVGhlcmUgaXMgbm8gcGFnZS1sZXZlbCB0ZWFyZG93biB0byBoYW5nIGl0IG9uLCBhbmQgdGhlIHBvbGxlcgogKiBpcyByZWZjb3VudGVkLCBzbyBhIHNlY29uZCBpbml0KCkgaXMgc2FmZS4KICoKICogVGhlIFNJTksgaXMgY3JlYXRlZCBoZXJlIHRvbywgYXQgdGhlIHNhbWUgcGFnZSBsZXZlbCBhcyB0aGUgYnJpZGdlLiBTdGFydGluZwogKiB0aGUgYnJpZGdlIHBhZ2UtbGV2ZWwgd2hpbGUgdGhlIG9ubHkgRXZlbnRTZXJ2aWNlIHdhcyBidWlsdCBieSBhIFJlYWN0CiAqIHByb3ZpZGVyIG1lYW50IGEgY2FydCwgY2hlY2tvdXQgb3Igb3JkZXItY29uZmlybWF0aW9uIHBhZ2UgZm9yd2FyZGVkIGludG8KICogbm90aGluZzogdGhlIGJyaWRnZSBwb2xsZWQsIGZvdW5kIG5vIHNlcnZpY2UgYW5kIGRyb3BwZWQgaXRzIGJhY2tsb2cgYXQKICogdW5sb2FkLiBgZW5zdXJlUGFnZUV2ZW50U2VydmljZWAgaXMgaWRlbXBvdGVudCwgc28gYSBwcm92aWRlciB0aGF0IGRvZXMKICogbW91bnQgbGF0ZXIgc2hhcmVzIHRoaXMgb25lIGluc3RhbmNlIHJhdGhlciB0aGFuIG9wZW5pbmcgYSByaXZhbCBxdWV1ZS4KICovCmZ1bmN0aW9uIHN0YXJ0QnJpZGdlSWZDb25maWd1cmVkKGNvbmZpZzogQnVuZGxlSW5pdENvbmZpZyk6IHZvaWQgewogIC8vIFRoZSBicmlkZ2UncyBvd24gdmVyZGljdCwgbm90IGEgc2Vjb25kIGNvcHkgb2YgaXQuIGB7fWAgYW5kCiAgLy8gYHtndG06IGZhbHNlfWAgYXJlIGJvdGggIm9mZiIsIGFuZCBidWlsZGluZyBhIHNpbmsgZm9yIHRoZW0gd291bGQgbGVhdmUgYQogIC8vIGZsdXNoIGludGVydmFsIGFuZCB1bmxvYWQgbGlzdGVuZXJzIG9uIGEgc3RvcmVmcm9udCB0aGF0IHNhaWQgbm8uCiAgaWYgKCFpc0RhdGFMYXllckJyaWRnZUVuYWJsZWQoY29uZmlnLmRhdGFMYXllckJyaWRnZSkpIHJldHVybjsKICAvLyBDb250YWluZWQsIGFuZCB0aGUgYnJpZGdlIHN0aWxsIHN0YXJ0cy4gQnVpbGRpbmcgdGhlIHNpbmsgcmVhZHMgdGhlCiAgLy8gc3RvcmVmcm9udCdzIGNvbnNlbnQgY29uZmlnLCB3aGljaCBpbml0KCkgdGFrZXMgb24gdHJ1c3QgZnJvbSBhIEpTT04KICAvLyBhdHRyaWJ1dGUg4oCUIGFuIHVua25vd24gcmVhZGVyIG5hbWUgdGhyb3dzLiBCZWZvcmUgdGhpcyByYW4gYXQgcGFnZSBsZXZlbAogIC8vIHRoYXQgdGhyZXcgaW5zaWRlIG9uZSB3aWRnZXQncyByZW5kZXIsIHdoZXJlIGF1dG8taW5pdCBjYXVnaHQgaXQ7IGhlcmUgaXQKICAvLyB3b3VsZCBlc2NhcGUgaW5pdCgpIGFuZCB0YWtlIHNlYXJjaCwgUERQIGFuZCBQTFAgZG93biB3aXRoIGl0LgogIHRyeSB7CiAgICBlbnN1cmVQYWdlRXZlbnRTZXJ2aWNlKHsKICAgICAgYXBpQmFzZVVybDogZ2V0QXBpQmFzZVVybChjb25maWcuYXBpQmFzZVVybCksCiAgICAgIHdlYnNpdGVJZDogY29uZmlnLndlYnNpdGVJZCwKICAgICAgY29uc2VudDogY29uZmlnLmNvbnNlbnQsCiAgICAgIHNlc3Npb25TdG9yYWdlS2V5OiBjb25maWcuc3RvcmFnZUtleXM/LnNlc3Npb25JZCwKICAgIH0pOwogIH0gY2F0Y2ggKGVycm9yKSB7CiAgICBsb2dnZXIuZXJyb3IoJ0NvdWxkIG5vdCBjcmVhdGUgdGhlIHBhZ2UgRXZlbnRTZXJ2aWNlOicsIGVycm9yKTsKICB9CiAgc3RhcnREYXRhTGF5ZXJCcmlkZ2UoY29uZmlnLmRhdGFMYXllckJyaWRnZSk7Cn0KCmV4cG9ydCBmdW5jdGlvbiBpbml0KGNvbmZpZzogQnVuZGxlSW5pdENvbmZpZyk6IE9tbmlndWlkZUluc3RhbmNlIHsKICB2b2lkIHZhbGlkYXRlSW5pdENvbmZpZyhjb25maWcpOwogIHdhcm5JZkV4cGVyaW1lbnRJZ25vcmVkKGNvbmZpZyk7CiAgaWYgKCFjb25maWcud2Vic2l0ZUlkKSB7CiAgICB0aHJvdyBuZXcgRXJyb3IoJ1tPbW5pZ3VpZGVdIHdlYnNpdGVJZCBpcyByZXF1aXJlZCBpbiBjb25maWcnKTsKICB9CgogIC8vIFNldCBjdXJyZW50LXBhZ2Ugb3ZlcnJpZGUgZm9yIG1vY2svZGV2IHN0b3JlcwogIGlmIChjb25maWcuY3VycmVudFBhZ2UpIHsKICAgIHNldEN1cnJlbnRQYWdlT3ZlcnJpZGUoY29uZmlnLmN1cnJlbnRQYWdlKTsKICB9CgogIC8vIEJlZm9yZSBhbnkgd2lkZ2V0OiB0aGVpciBmaXJzdCBBUEkgcmVxdWVzdHMgd2FpdCBicmllZmx5IGZvciB0aGlzIHRva2VuLgogIHN0YXJ0Q29udGV4dFRva2VuKGNvbmZpZy5jb250ZXh0VG9rZW5VcmwsIGNvbmZpZy5hcGlCYXNlVXJsKTsKCiAgLy8gUGFnZSBsZXZlbCwgbm90IHdpZGdldCBsZXZlbC4gVGhlIGJyaWRnZSBmb3J3YXJkcyB0aGUgc3RvcmVmcm9udCdzIG93bgogIC8vIGFuYWx5dGljcyBhcnJheXMsIHdoaWNoIGZpcmUgb24gZXZlcnkgcGFnZSDigJQgaW5jbHVkaW5nIGNhcnQgYW5kIGNoZWNrb3V0LAogIC8vIHdoZXJlIGBkbF9iZWdpbl9jaGVja291dGAgYW5kIGBkbF9wdXJjaGFzZWAgbGl2ZSBhbmQgd2hlcmUgTk8gT21uaWd1aWRlCiAgLy8gd2lkZ2V0IG1vdW50cy4gU3RhcnRpbmcgaXQgZnJvbSBhIG1vdW50ZWQgcHJvdmlkZXIgdGllZCB0aGUgc3RvcmVmcm9udCdzCiAgLy8gbW9zdCB2YWx1YWJsZSBldmVudHMgdG8gd2hldGhlciBhIFBEUC9QTFAgY29udGFpbmVyIGhhcHBlbmVkIHRvIGV4aXN0LgogIHN0YXJ0QnJpZGdlSWZDb25maWd1cmVkKGNvbmZpZyk7CiAgLy8gUGFnZSBsZXZlbCB0b286IGEgdmFyaWFudCBkZWVwIGxpbmsgY2FuIGFycml2ZSBmcm9tIGFueSBvZiBvdXIgc3VyZmFjZXMuCiAgc2V0dXBWYXJpYW50UHJlc2VsZWN0KCk7CiAgc2V0V2hvbGVQcmljZXMoY29uZmlnLnVpPy53aG9sZVByaWNlcyA9PT0gdHJ1ZSk7CiAgY29uZmlndXJlUHJpY2VPdmVycmlkZXMoY29uZmlnLnByaWNlT3ZlcnJpZGVzKTsKICBhcHBseVRva2Vucyhjb25maWcudG9rZW5zKTsKICBhcHBseVVpSTE4bihjb25maWcudWksIGxvY2FsZU1lbW9yeShjb25maWcpKTsKCiAgY29uc3Qgb21uaWd1aWRlQ29uZmlnID0gYnVpbGRDb25maWcoY29uZmlnKTsKICBjb25zdCBwbGF0Zm9ybUFkYXB0ZXIgPSBidWlsZFBsYXRmb3JtQWRhcHRlcihjb25maWcpOwoKICByZXR1cm4gYXV0b0luaXQob21uaWd1aWRlQ29uZmlnLCBwbGF0Zm9ybUFkYXB0ZXIsIG9tbmlndWlkZUNvbmZpZy5mZWF0dXJlcywgY29uZmlnLnNlYXJjaCwgY29uZmlnLnBkcFdpZGdldCwgY29uZmlnLnBscFdpZGdldCwgY29uZmlnLnBscE1hdGNoUmliYm9ucyk7Cn0KCi8qKgogKiBgaW5pdCgpYCBiZWhpbmQgdGhlIHN0b3JlZnJvbnQncyBBL0IgZ2F0ZTogcmVzb2x2ZXMgdGhlIGBleHBlcmltZW50YCBhcm0sCiAqIHB1Ymxpc2hlcyBpdCwgdGhlbiBpbml0aWFsaXNlcywgb3IgcmVzb2x2ZXMgdG8gYG51bGxgIGluIHRoZSBjb250cm9sIGFybQogKiAod2hlcmUgb25seSB0aGUgcGFnZSBhbmFseXRpY3Mgc3RhcnQpLiBTZWUgYHN0YXJ0LnRzYCBhbmQgYGV4cGVyaW1lbnQudHNgLgogKi8KZXhwb3J0IGNvbnN0IHN0YXJ0ID0gY3JlYXRlU3RhcnQoaW5pdCwgc3RhcnRCcmlkZ2VJZkNvbmZpZ3VyZWQpOwoKLy8g4pSA4pSAIFByZXZpZXcgbW9kZSBjb25zb2xlIEFQSSDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIAKLy8gVXNhZ2U6IE9tbmlndWlkZS5zZXRQcmV2aWV3QXBpKCkgICDigJQgc3RhZ2luZyBBUEksIGFmdGVyIHJlbG9hZAovLyAgICAgICAgT21uaWd1aWRlLmNsZWFyUHJldmlld0FwaSgpCi8vICAgICAgICBPbW5pZ3VpZGUuaXNQcmV2aWV3TW9kZSgpCgpleHBvcnQgZnVuY3Rpb24gc2V0UHJldmlld0FwaSgpOiB2b2lkIHsKICBlbmFibGVQcmV2aWV3KCk7CiAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIG5vLWNvbnNvbGUgLS0gaW50ZW50aW9uYWwgdXNlci12aXNpYmxlIGZlZWRiYWNrIGZyb20gT21uaWd1aWRlLnNldFByZXZpZXdBcGkoKSBjYWxsCiAgY29uc29sZS53YXJuKCdbT21uaWd1aWRlXSBQcmV2aWV3IEFQSSBzZXQgdG8gc3RhZ2luZy4gUmVsb2FkIHRoZSBwYWdlIGZvciBjaGFuZ2VzIHRvIHRha2UgZWZmZWN0LicpOwp9CgpleHBvcnQgZnVuY3Rpb24gY2xlYXJQcmV2aWV3QXBpKCk6IHZvaWQgewogIGNsZWFyUHJldmlld0FwaVVybCgpOwogIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBuby1jb25zb2xlIC0tIGludGVudGlvbmFsIHVzZXItdmlzaWJsZSBmZWVkYmFjayBmcm9tIE9tbmlndWlkZS5jbGVhclByZXZpZXdBcGkoKSBjYWxsCiAgY29uc29sZS53YXJuKCdbT21uaWd1aWRlXSBQcmV2aWV3IEFQSSBjbGVhcmVkLiBSZWxvYWQgdGhlIHBhZ2UgdG8gdXNlIHRoZSBkZWZhdWx0IEFQSS4nKTsKfQoKZXhwb3J0IHsgaXNQcmV2aWV3TW9kZSB9OwovKiogUmUtcmVzb2x2ZSBldmVyeSBzaG93biBwcmljZSBhZnRlciB0aGUgaG9zdCdzIGBwcmljZU92ZXJyaWRlcy5jYWNoZUtleSgpYCBjaGFuZ2VkIChTT0ktMzA5OCkuICovCmV4cG9ydCB7IHJlZnJlc2hQcmljZXMgfTsKZXhwb3J0IHsgZ2V0QW5hbHl0aWNzQWRhcHRlckhlYWx0aCB9OwovKiogVGhlIGV4cGVyaW1lbnQgYXJtIGBzdGFydCgpYCByZXNvbHZlZCwgb3IgbnVsbCAoU09JLTMxNDIpLiAqLwpleHBvcnQgeyBnZXRFeHBlcmltZW50QXJtIH07CgovLyDilIDilIAgRGVjbGFyYXRpdmUgYXV0by1pbml0IOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgAovLyBTY2FuIGZvciA8c2NyaXB0IGRhdGEtb21uaWd1aWRlLWNvbmZpZz0nLi4uJz4gYW5kIGNhbGwgaW5pdCgpIGF1dG9tYXRpY2FsbHkuCgpmdW5jdGlvbiBkZWNsYXJhdGl2ZUluaXQoKTogdm9pZCB7CiAgY29uc3Qgc2NyaXB0cyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ3NjcmlwdFtkYXRhLW9tbmlndWlkZS1jb25maWddJyk7CgogIHNjcmlwdHMuZm9yRWFjaCgoc2NyaXB0KSA9PiB7CiAgICBjb25zdCByYXcgPSBzY3JpcHQuZ2V0QXR0cmlidXRlKCdkYXRhLW9tbmlndWlkZS1jb25maWcnKTsKICAgIGlmICghcmF3KSByZXR1cm47CgogICAgdHJ5IHsKICAgICAgY29uc3QgY29uZmlnID0gSlNPTi5wYXJzZShyYXcpIGFzIEJ1bmRsZUluaXRDb25maWc7CiAgICAgIGluaXQoY29uZmlnKTsKICAgIH0gY2F0Y2ggKGUpIHsKICAgICAgbG9nZ2VyLmVycm9yKCdGYWlsZWQgdG8gcGFyc2UgZGF0YS1vbW5pZ3VpZGUtY29uZmlnOicsIGUpOwogICAgfQogIH0pOwp9CgppZiAodHlwZW9mIGRvY3VtZW50ICE9PSAndW5kZWZpbmVkJykgewogIGlmIChkb2N1bWVudC5yZWFkeVN0YXRlID09PSAnbG9hZGluZycpIHsKICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCBkZWNsYXJhdGl2ZUluaXQpOwogIH0gZWxzZSB7CiAgICAvLyBET00gYWxyZWFkeSBsb2FkZWQgKHNjcmlwdCBsb2FkZWQgYXN5bmMvZGVmZXIgb3IgYXQgYm90dG9tKQogICAgZGVjbGFyYXRpdmVJbml0KCk7CiAgfQp9CgovLyDilIDilIAgR2xvYmFsIGV4cG9zdXJlIOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgAovLyBUaGUgVU1EIGJ1aWxkIHNldHMgd2luZG93Lk9tbmlndWlkZSB2aWEgVml0ZSdzIGxpYiB3cmFwcGVyLCBidXQgd2hlbgovLyBpbXBvcnRlZCBhcyBFU00gKGUuZy4gbW9jay1zdG9yZSBkZXYgc2VydmVyKSB3ZSBuZWVkIGFuIGV4cGxpY2l0IGFzc2lnbm1lbnQuCi8vIElNUE9SVEFOVDogT25seSBhc3NpZ24gaWYgT21uaWd1aWRlIGRvZXNuJ3QgYWxyZWFkeSBleGlzdCAoaS5lLiBFU00gbW9kZSkuCi8vIEluIFVNRCBtb2RlIHRoZSB3cmFwcGVyIGFscmVhZHkgcG9wdWxhdGVkIHdpbmRvdy5PbW5pZ3VpZGUgd2l0aCBhbGwgZXhwb3J0czsKLy8gb3ZlcndyaXRpbmcgaXQgaGVyZSB3b3VsZCBsb3NlIHRoZSByZS1leHBvcnRlZCBpbnRlZ3JhdGlvbiBjbGFzc2VzL3V0aWxpdGllcy4KaWYgKHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmICEod2luZG93IGFzIHVua25vd24gYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pWydPbW5pZ3VpZGUnXSkgewogICh3aW5kb3cgYXMgdW5rbm93biBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilbJ09tbmlndWlkZSddID0gewogICAgaW5pdCwKICAgIHN0YXJ0LAogICAgZ2V0VmVyc2lvbiwKICAgIHNldFByZXZpZXdBcGksCiAgICBjbGVhclByZXZpZXdBcGksCiAgICBpc1ByZXZpZXdNb2RlLAogICAgcmVmcmVzaFByaWNlcywKICAgIC8vIFJlYWNoYWJsZSBmcm9tIGEgc3RvcmVmcm9udCBjb25zb2xlIHNvIGEgd2lyaW5nIGF1ZGl0IGRvZXMgbm90IGhhdmUgdG8KICAgIC8vIGNsaWNrIGEgcHJvZHVjdCBhbmQgd2F0Y2ggZm9yIHRoZSB3YXJuaW5nLgogICAgZ2V0QW5hbHl0aWNzQWRhcHRlckhlYWx0aCwKICAgIC8vIFdoaWNoIGV4cGVyaW1lbnQgYXJtIGBzdGFydCgpYCByZXNvbHZlZCAobnVsbCBiZWZvcmUgaXQgZG9lcyksIHJlYWRhYmxlCiAgICAvLyBldmVuIHdoZW4gUG9zdEhvZyBpcyBibG9ja2VkIGFuZCBpdHMgc3VwZXItcHJvcGVydHkgaXMgbm90LgogICAgZ2V0RXhwZXJpbWVudEFybSwKICB9Owp9Cg==", import.meta.url).href;
  reactPromise = import(
    /* @vite-ignore */
    base + "vendor-react.js"
  ).then(() => {
  });
  return reactPromise;
}
const FORM = "form[data-cart-item-add]";
let applied = false;
function norm(text) {
  return (text ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
}
function exact(text) {
  return (text ?? "").normalize("NFC").trim().toLowerCase();
}
function pick(items, texts, want) {
  if (!want.trim()) return void 0;
  const hit = items.find((i) => texts(i).some((t) => exact(t) === exact(want)));
  if (hit) return hit;
  const loose = items.filter((i) => texts(i).some((t) => t && norm(t) === norm(want)));
  return loose.length === 1 ? loose[0] : void 0;
}
function fieldNames(field) {
  var _a;
  const label = field.querySelector(".form-label");
  if (!label) return [];
  const first = ((_a = [...label.childNodes].find((n) => {
    var _a2;
    return (_a2 = n.textContent) == null ? void 0 : _a2.trim();
  })) == null ? void 0 : _a.textContent) ?? "";
  const whole = label.cloneNode(true);
  whole.querySelectorAll("[data-option-value]").forEach((n) => {
    n.remove();
  });
  return [first, whole.textContent ?? ""].map((t) => t.replace(/[:*\s]+$/, "").trim());
}
function radioTexts(field, input) {
  var _a;
  const label = field.querySelector(`label[for="${input.id}"]`);
  return [
    input.dataset["title"],
    (_a = label == null ? void 0 : label.querySelector("[title]")) == null ? void 0 : _a.getAttribute("title"),
    label == null ? void 0 : label.getAttribute("aria-label"),
    label == null ? void 0 : label.textContent
  ].filter((t) => Boolean(t == null ? void 0 : t.trim()));
}
function choose(field, value) {
  const select = field.querySelector("select");
  if (select) {
    const option = pick([...select.options].filter((o) => !o.disabled), (o) => [o.text], value);
    if (!option) return false;
    option.setAttribute("data-default", "");
    select.value = option.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  const radios = [...field.querySelectorAll("input[type=radio]")].filter((i) => !i.disabled);
  const radio = pick(radios, (i) => radioTexts(field, i), value);
  if (!radio) return false;
  radio.setAttribute("data-default", "");
  if (!radio.checked) radio.click();
  return true;
}
function applyVariantParams(search = window.location.search, root = document) {
  const form = root.querySelector(FORM);
  if (!form) return [];
  const params = [...new URLSearchParams(search)];
  const keyOf = ([key]) => [key];
  const set = [];
  for (const field of form.querySelectorAll("[data-product-attribute]")) {
    const [first = "", whole = ""] = fieldNames(field);
    const param = pick(params, keyOf, first) ?? pick(params, keyOf, whole);
    if (param && choose(field, param[1])) set.push(param[0]);
  }
  return set;
}
function setupVariantPreselect() {
  if (typeof window === "undefined" || applied) return;
  applied = true;
  const run = () => {
    applyVariantParams();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
}
const STORAGE_KEY = "ai-debug";
const PREFIX$1 = "[Omniguide]";
let forceEnabled = false;
function isDebugEnabled() {
  var _a;
  if (forceEnabled) return true;
  try {
    if (typeof localStorage !== "undefined" && localStorage.getItem(STORAGE_KEY) === "true") {
      return true;
    }
  } catch {
  }
  try {
    if (typeof window !== "undefined") {
      const hostname = (_a = window.location) == null ? void 0 : _a.hostname;
      if (hostname === "localhost" || hostname === "127.0.0.1") {
        return true;
      }
    }
  } catch {
  }
  return false;
}
const logger = {
  debug(...args) {
    if (isDebugEnabled()) {
      console.log(PREFIX$1, ...args);
    }
  },
  warn(...args) {
    console.warn(PREFIX$1, ...args);
  },
  error(...args) {
    console.error(PREFIX$1, ...args);
  },
  enable() {
    forceEnabled = true;
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
    }
  },
  disable() {
    forceEnabled = false;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
    }
  },
  get enabled() {
    return isDebugEnabled();
  }
};
function createScopedLogger(scope) {
  const scopedPrefix = `${PREFIX$1}:${scope}`;
  return {
    debug(...args) {
      if (isDebugEnabled()) {
        console.log(scopedPrefix, ...args);
      }
    },
    warn(...args) {
      console.warn(scopedPrefix, ...args);
    },
    error(...args) {
      console.error(scopedPrefix, ...args);
    },
    enable: logger.enable,
    disable: logger.disable,
    get enabled() {
      return isDebugEnabled();
    }
  };
}
const PREVIEW_KEY = "omniguide_preview_api";
const PREVIEW_PARAM = "omniguide_preview";
const STAGING_FLAG = "staging";
function getPreviewApiUrl() {
  try {
    return localStorage.getItem(PREVIEW_KEY) === STAGING_FLAG ? API_URLS.STAGING : null;
  } catch {
    return null;
  }
}
function isPreviewMode() {
  return getPreviewApiUrl() !== null;
}
function enablePreview() {
  try {
    localStorage.setItem(PREVIEW_KEY, STAGING_FLAG);
  } catch {
  }
}
function clearPreviewApiUrl() {
  try {
    localStorage.removeItem(PREVIEW_KEY);
  } catch {
  }
}
function initPreviewFromQueryParam() {
  if (typeof window === "undefined") return;
  const val = new URLSearchParams(window.location.search).get(PREVIEW_PARAM);
  if (val === STAGING_FLAG) enablePreview();
  else if (val === "off" || val === "clear") clearPreviewApiUrl();
}
const API_URLS = {
  LOCAL: "http://localhost:8000",
  STAGING: "https://service-staging.omniguide.ai",
  PRODUCTION: "https://verdict.swiftotter.com"
};
const API_ENDPOINTS = {
  SEARCH: "/api/v1/search",
  EVENT: "/api/v1/event",
  CONSENT: "/api/v1/consent",
  FEEDBACK: "/api/v1/feedback",
  CONVERSATIONAL_SEARCH_INIT: "/api/v1/conversational-search/initialize",
  BC_SEARCH_PRODUCTS: "/api/v1/bc-search-products",
  BC_SEARCH_CATEGORIES: "/api/v1/bc-search-categories",
  PRODUCT_QUESTIONS: "/api/v1/product/questions",
  CATEGORY_QUESTIONS: "/api/v1/category/questions",
  TYPEAHEAD_SEARCH: "/api/v1/typeahead/search",
  TYPEAHEAD_NEW_ARRIVALS: "/api/v1/typeahead/new-arrivals"
};
const WS_ENDPOINTS = {
  SEARCH: "/ws/search",
  CATEGORY_RECOMMENDATIONS: "/ws/category-recommendations"
};
const ERROR_MESSAGES = {
  NETWORK: "I'm having trouble connecting to the search service. Please check your internet connection and try again.",
  SERVER: "Our search service is temporarily unavailable. Please try again in a moment.",
  TIMEOUT: "The search is taking longer than expected. Please try again.",
  PARSE: "I encountered an error while processing the results. Please try rephrasing your question.",
  GENERIC: "Something went wrong with your search. Please try again.",
  SESSION_EXPIRED: "Session expired. Please refresh the page.",
  NOT_CONNECTED: "Not connected to the server. Please try again."
};
const TIMEOUTS = {
  API_REQUEST: 1e4,
  WEBSOCKET_CONNECTION: 1e4,
  WEBSOCKET_HEARTBEAT: 5e3
};
const LATENCY = {
  THINKING_THRESHOLD: 3e3,
  RESPONSE_TIMEOUT: 1e4
};
const RECONNECTION = {
  MAX_ATTEMPTS: 5,
  BASE_DELAY: 1e3,
  MAX_BACKOFF_DELAY: 3e4
};
const FLOW_STATES = {
  IDLE: "idle",
  LOADING_FIRST: "loading_first",
  SHOWING_FIRST: "showing_first",
  CONNECTING: "connecting",
  QUESTIONING: "questioning",
  LOADING_RESULTS: "loading_results",
  COMPLETE: "complete",
  ERROR: "error"
};
function isLocalhost() {
  if (typeof window === "undefined") return false;
  return window.location.origin.includes("localhost");
}
function getApiBaseUrl(customUrl) {
  const previewUrl = getPreviewApiUrl();
  if (previewUrl) return previewUrl;
  if (customUrl) return customUrl;
  return isLocalhost() ? API_URLS.LOCAL : API_URLS.PRODUCTION;
}
const log$4 = createScopedLogger("ContextToken");
const CONTEXT_TOKEN_HEADER = "X-Omniguide-Context";
const LEGACY_GROUP_HEADER = "x-customer-group";
const REFRESH_LEAD_MS = 6e4;
const MIN_FETCH_INTERVAL_MS = 5e3;
const RETRY_DELAYS_MS = [5e3, 15e3];
const MAX_RETRY_DELAY_MS = 6e4;
const TOKEN_WAIT_MS = 300;
const TOKEN_FETCH_TIMEOUT_MS = 1e4;
const MAX_LIFETIME_MS = 24 * 60 * 6e4;
let tokenUrl = null;
let apiOrigin = null;
let held = null;
let generation = 0;
let inFlight = null;
let tokenHold = null;
let refetchQueued = false;
let timer = null;
let failures = 0;
let lastFetchAt = Number.NEGATIVE_INFINITY;
let warnedLegacyHeaders = false;
function onVisibilityChange() {
  if (document.visibilityState === "visible") refetch();
}
function onPageShow(event) {
  if (!event.persisted) return;
  forget();
  refetch();
  holdForToken();
}
function startContextToken(url, apiBase) {
  if (tokenUrl) return true;
  const resolved = resolveTokenUrl(url);
  if (!resolved) return false;
  tokenUrl = resolved;
  apiOrigin = originOf(getApiBaseUrl(apiBase));
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pageshow", onPageShow);
  refetch();
  holdForToken();
  return true;
}
function resolveTokenUrl(url) {
  if (!url || typeof window === "undefined") return null;
  const origin = originOf(url);
  if (origin === null) {
    log$4.warn(`Ignoring contextTokenUrl "${url}": not a URL. Token mode stays off.`);
    return null;
  }
  if (origin !== window.location.origin) {
    log$4.warn(
      `Ignoring contextTokenUrl "${url}": it must be on ${window.location.origin}, or the shopper's session cookie is not sent. Token mode stays off.`
    );
    return null;
  }
  return new URL(url, window.location.href).href;
}
function originOf(url) {
  try {
    return new URL(url, window.location.href).origin;
  } catch {
    return null;
  }
}
function holdForToken() {
  const load2 = inFlight;
  if (!load2) return;
  const deadline = new Promise((resolve) => {
    setTimeout(() => resolve(false), TOKEN_WAIT_MS);
  });
  const hold = Promise.race([load2.then(() => true), deadline]).then((landed) => {
    if (!landed) log$4.debug(`No context token within ${TOKEN_WAIT_MS}ms; sending requests as a guest's.`);
    if (tokenHold === hold) tokenHold = null;
  });
  tokenHold = hold;
}
function isContextTokenEnabled() {
  return tokenUrl !== null;
}
function getContextToken() {
  if (!held) return void 0;
  if (Date.now() < held.expiresAt) return held.value;
  held = null;
  if (Date.now() - lastFetchAt >= MIN_FETCH_INTERVAL_MS) refetch();
  return void 0;
}
function pendingContextToken(input, init2) {
  if (!tokenHold || (init2 == null ? void 0 : init2.keepalive) || !isApiRequest(input)) return null;
  return tokenHold;
}
function withContextToken(input, init2) {
  if (!tokenUrl || !isApiRequest(input)) return init2;
  const source = (init2 == null ? void 0 : init2.headers) !== void 0 || !isRequest(input) ? init2 == null ? void 0 : init2.headers : input.headers;
  const headers = {};
  new Headers(source).forEach((value, name) => {
    headers[name] = value;
  });
  return { ...init2, headers: applyContextToken(headers) };
}
function isRequest(input) {
  return typeof Request !== "undefined" && input instanceof Request;
}
function isApiRequest(input) {
  if (apiOrigin === null) return false;
  const url = typeof input === "string" ? input : isRequest(input) ? input.url : input.href;
  return originOf(url) === apiOrigin;
}
function applyContextToken(headers) {
  if (!tokenUrl) return { ...headers };
  const result = {};
  for (const [name, value] of Object.entries(headers)) {
    const lower = name.toLowerCase();
    if (lower === CONTEXT_TOKEN_HEADER.toLowerCase()) continue;
    if (lower === LEGACY_GROUP_HEADER) {
      warnLegacyHeaderOnce(name);
      continue;
    }
    result[name] = value;
  }
  const token = getContextToken();
  if (token) result[CONTEXT_TOKEN_HEADER] = token;
  return result;
}
function warnLegacyHeaderOnce(name) {
  if (warnedLegacyHeaders) return;
  warnedLegacyHeaders = true;
  log$4.warn(`Not sending ${name}: the customer-context token carries the shopper's group.`);
}
function refetch() {
  if (!tokenUrl) return;
  if (inFlight) {
    refetchQueued = true;
    return;
  }
  inFlight = load(tokenUrl).finally(() => {
    inFlight = null;
    if (refetchQueued) {
      refetchQueued = false;
      refetch();
    }
  });
}
async function load(url) {
  const fetchGeneration = ++generation;
  lastFetchAt = Date.now();
  let answer;
  try {
    answer = await fetchToken(url);
  } catch (error) {
    if (fetchGeneration === generation) onFailure(error);
    return;
  }
  if (fetchGeneration === generation) settle$1(answer);
}
async function fetchToken(url) {
  const controller = new AbortController();
  const abortTimer = setTimeout(() => controller.abort(), TOKEN_FETCH_TIMEOUT_MS);
  try {
    const response = await transportFetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/jwt" },
      signal: controller.signal
    });
    const body = response.status === 200 ? (await response.text()).trim() : "";
    return { response, body };
  } finally {
    clearTimeout(abortTimer);
  }
}
function settle$1({ response, body }) {
  if (response.status === 204) return guest();
  if (!response.ok) return onFailure(`HTTP ${response.status}`);
  const lifetime = isJwtResponse(response) ? readLifetimeMs(body) : null;
  if (lifetime === null) {
    log$4.warn("The context token response is not a usable JWT. Sending none.");
    return guest();
  }
  failures = 0;
  held = { value: body, expiresAt: Date.now() + lifetime };
  schedule(lifetime - REFRESH_LEAD_MS);
}
function guest() {
  failures = 0;
  forget();
}
function onFailure(reason) {
  log$4.debug("Could not fetch the context token:", reason);
  if (failures === RETRY_DELAYS_MS.length) {
    log$4.warn(`Could not fetch the context token from ${tokenUrl} (${String(reason)}). Retrying every minute; until then requests carry none.`);
  }
  const delay = RETRY_DELAYS_MS[failures] ?? MAX_RETRY_DELAY_MS;
  failures += 1;
  schedule(delay);
}
function forget() {
  generation += 1;
  held = null;
  clearTimer();
}
function schedule(delayMs) {
  clearTimer();
  timer = setTimeout(refetch, Math.max(delayMs, MIN_FETCH_INTERVAL_MS));
}
function clearTimer() {
  if (timer !== null) clearTimeout(timer);
  timer = null;
}
function isJwtResponse(response) {
  return (response.headers.get("Content-Type") ?? "").toLowerCase().includes("jwt");
}
function readLifetimeMs(jwt) {
  const [, payloadSegment, signature, ...rest] = jwt.split(".");
  if (payloadSegment === void 0 || signature === void 0 || rest.length > 0) return null;
  try {
    const payload = JSON.parse(decodeBase64Url(payloadSegment));
    if (typeof payload !== "object" || payload === null) return null;
    const { iat, exp } = payload;
    if (typeof iat !== "number" || typeof exp !== "number") return null;
    const lifetime = (exp - iat) * 1e3;
    return Number.isFinite(lifetime) && lifetime > 0 ? Math.min(lifetime, MAX_LIFETIME_MS) : null;
  } catch {
    return null;
  }
}
function decodeBase64Url(segment) {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  return atob(base64.padEnd(base64.length + (4 - base64.length % 4) % 4, "="));
}
function __resetContextTokenForTests() {
  if (typeof window !== "undefined") {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pageshow", onPageShow);
  }
  clearTimer();
  tokenUrl = null;
  apiOrigin = null;
  held = null;
  generation += 1;
  inFlight = null;
  tokenHold = null;
  refetchQueued = false;
  failures = 0;
  lastFetchAt = Number.NEGATIVE_INFINITY;
  warnedLegacyHeaders = false;
}
let frame = null;
function pristineFetch() {
  if (typeof document === "undefined" || !document.body) return null;
  if (!(frame == null ? void 0 : frame.isConnected)) {
    frame = document.createElement("iframe");
    frame.hidden = true;
    frame.style.setProperty("display", "none", "important");
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    document.body.appendChild(frame);
  }
  const win = frame.contentWindow;
  return (win == null ? void 0 : win.fetch) ? win.fetch.bind(win) : null;
}
const PAGE_ERRORS = {
  TypeError,
  SyntaxError,
  RangeError
};
function isDomException(err) {
  return Object.prototype.toString.call(err) === "[object DOMException]";
}
function inPageRealm(err) {
  if (typeof err !== "object" || err === null) return err;
  if (err instanceof Error || err instanceof DOMException) return err;
  const { name, message } = err;
  if (typeof name !== "string" || typeof message !== "string") return err;
  if (name === "AbortError" || isDomException(err)) return new DOMException(message, name);
  const Ctor = Object.prototype.hasOwnProperty.call(PAGE_ERRORS, name) && PAGE_ERRORS[name] || Error;
  const copy = Object.assign(new Ctor(message), { cause: err });
  if (copy.name !== name) copy.name = name;
  return copy;
}
function rethrowInPageRealm(err) {
  throw inPageRealm(err);
}
const BODY_READERS = ["json", "text", "arrayBuffer", "blob", "formData", "bytes"];
function pageStream(frameBody) {
  let reader = null;
  const open = () => {
    try {
      return reader ?? (reader = frameBody().getReader());
    } catch (err) {
      return rethrowInPageRealm(err);
    }
  };
  return new ReadableStream(
    {
      async pull(controller) {
        const { value, done } = await open().read().catch(rethrowInPageRealm);
        if (done) controller.close();
        else controller.enqueue(value);
      },
      cancel(reason) {
        return (reader ?? frameBody()).cancel(reason);
      }
    },
    { highWaterMark: 0 }
  );
}
function bodyGetter(res) {
  for (let proto = res; proto; proto = Object.getPrototypeOf(proto)) {
    const desc = Object.getOwnPropertyDescriptor(proto, "body");
    if (desc) return () => desc.get ? desc.get.call(res) : desc.value;
  }
  return () => null;
}
function adoptBody(res) {
  const frameBody = bodyGetter(res);
  let adopted = null;
  Object.defineProperty(res, "body", {
    configurable: true,
    get: () => {
      if (!frameBody()) return null;
      return adopted ?? (adopted = pageStream(() => frameBody()));
    }
  });
}
function isForeignResponse(res) {
  return Object.prototype.toString.call(res) === "[object Response]" && !(res instanceof Response);
}
function adoptResponse(res) {
  if (!isForeignResponse(res)) return res;
  const methods = res;
  for (const method of BODY_READERS) {
    const read = methods[method];
    if (typeof read !== "function") continue;
    Object.defineProperty(res, method, {
      configurable: true,
      value: () => read.call(res).catch(rethrowInPageRealm)
    });
  }
  const clone = res.clone.bind(res);
  Object.defineProperty(res, "clone", { configurable: true, value: () => adoptResponse(clone()) });
  adoptBody(res);
  return res;
}
const transportFetch = (input, init2) => {
  const transport = globalThis.omniguideFetch ?? pristineFetch() ?? globalThis.fetch;
  let pending;
  try {
    pending = transport(input, init2);
  } catch (err) {
    return Promise.reject(inPageRealm(err));
  }
  return Promise.resolve(pending).then(adoptResponse, rethrowInPageRealm);
};
const nativeFetch = (input, init2) => {
  const waiting = pendingContextToken(input, init2);
  if (!waiting) return transportFetch(input, withContextToken(input, init2));
  return waiting.then(() => transportFetch(input, withContextToken(input, init2)));
};
const DEFAULT_STORAGE_KEYS = {
  sessionId: "omniguide_session_id",
  answeredIntents: "omniguideAnsweredIntents"
};
class LocalStorageAdapter {
  constructor() {
    this.available = this.checkAvailability();
  }
  checkAvailability() {
    try {
      const testKey = "__omniguide_storage_test__";
      localStorage.setItem(testKey, "test");
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }
  getItem(key) {
    if (!this.available) {
      return null;
    }
    try {
      return localStorage.getItem(key);
    } catch (error) {
      logger.warn("Failed to read from localStorage:", error);
      return null;
    }
  }
  setItem(key, value) {
    if (!this.available) {
      return;
    }
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      logger.warn("Failed to write to localStorage:", error);
    }
  }
  removeItem(key) {
    if (!this.available) {
      return;
    }
    try {
      localStorage.removeItem(key);
    } catch (error) {
      logger.warn("Failed to remove from localStorage:", error);
    }
  }
}
class MemoryStorageAdapter {
  constructor() {
    this.store = /* @__PURE__ */ new Map();
  }
  getItem(key) {
    return this.store.get(key) ?? null;
  }
  setItem(key, value) {
    this.store.set(key, value);
  }
  removeItem(key) {
    this.store.delete(key);
  }
  clear() {
    this.store.clear();
  }
}
class AnsweredIntentsStorage {
  constructor(storage2, storageKey = DEFAULT_STORAGE_KEYS.answeredIntents) {
    this.storage = storage2;
    this.storageKey = storageKey;
  }
  /**
   * Load answered intents from storage
   */
  load(productTypeId) {
    try {
      const stored = this.storage.getItem(this.storageKey);
      const intents = stored ? JSON.parse(stored) : {};
      for (const intent of Object.values(intents)) {
        if (intent.answerId === "") intent.answerId = null;
      }
      if (productTypeId === void 0) {
        return intents;
      }
      const filtered = {};
      for (const [key, value] of Object.entries(intents)) {
        if (value.productTypeId === productTypeId || value.productTypeId === void 0) {
          filtered[key] = value;
        }
      }
      return filtered;
    } catch (error) {
      logger.warn("Failed to load answered intents:", error);
      return {};
    }
  }
  /**
   * Save answered intents to storage
   */
  save(intents) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(intents));
    } catch (error) {
      logger.warn("Failed to save answered intents:", error);
    }
  }
  /**
   * Add or update an answered intent
   */
  upsert(intent) {
    const intents = this.load();
    intents[intent.questionId] = intent;
    this.save(intents);
  }
  /**
   * Remove specific question answers
   */
  remove(questionIds) {
    const intents = this.load();
    for (const id of questionIds) {
      delete intents[id];
    }
    this.save(intents);
  }
  /**
   * Clear all answered intents
   */
  clear() {
    this.storage.removeItem(this.storageKey);
  }
  /**
   * Convert to API format (numeric IDs without prefixes)
   */
  toApiFormat(productTypeId) {
    const intents = this.load(productTypeId);
    const apiFormat = {};
    for (const [questionId, answer] of Object.entries(intents)) {
      const questionKey = questionId.replace(/^discovery_/, "").replace(/^dynamic_/, "").replace(/^intent_/, "");
      const answerIdStr = String(answer.answerId);
      const numericAnswerId = parseInt(
        answerIdStr.replace(/^discovery_/, "").replace(/^dynamic_/, "").replace(/^intent_/, ""),
        10
      );
      apiFormat[questionKey] = {
        answer_id: isNaN(numericAnswerId) ? answer.answerId : numericAnswerId,
        answer_text: answer.answerText
      };
    }
    return apiFormat;
  }
}
class SessionStorage {
  constructor(storage2, storageKey = DEFAULT_STORAGE_KEYS.sessionId) {
    this.sessionId = null;
    this.storage = storage2;
    this.storageKey = storageKey;
    this.sessionId = this.storage.getItem(this.storageKey);
  }
  /**
   * Get current session ID
   */
  get() {
    return this.sessionId;
  }
  /**
   * Update session ID (called when server provides canonical ID)
   */
  update(newSessionId) {
    if (!newSessionId || typeof newSessionId !== "string") {
      return;
    }
    if (this.sessionId !== newSessionId) {
      this.sessionId = newSessionId;
      this.storage.setItem(this.storageKey, newSessionId);
    }
  }
  /**
   * Clear session ID
   */
  clear() {
    this.sessionId = null;
    this.storage.removeItem(this.storageKey);
  }
}
function isDiscoveryQuestionId(questionId) {
  const idStr = String(questionId);
  return idStr.startsWith("discovery_") || idStr.startsWith("dynamic_");
}
function toDiscoveryId(id) {
  const idStr = String(id);
  if (idStr.startsWith("discovery_") || idStr.startsWith("dynamic_") || idStr.startsWith("intent_")) {
    return idStr;
  }
  return `discovery_${id}`;
}
const SHIPPED_LOCALES = ["en", "es", "fr", "de"];
const OPT_IN_LOCALES = ["fr", "de"];
const DEFAULT_LOCALE = "en";
let state$1 = { messages: {}, overrides: {} };
let configKey = "";
let version = 0;
let snapshot = null;
let snapshotHtmlLang;
let unpublished = false;
const listeners = /* @__PURE__ */ new Set();
function invalidate() {
  version += 1;
  snapshot = null;
  unpublished = true;
}
function publishI18n() {
  if (!unpublished) return;
  unpublished = false;
  for (const listener of [...listeners]) listener();
}
function changed() {
  invalidate();
  publishI18n();
}
const HIDEABLE = /* @__PURE__ */ new Set([
  "search.trending",
  "guide.title",
  "guide.youSaid",
  "guide.basedOn",
  "guide.headline",
  "guide.headlineShort",
  "guide.subtitle",
  "guide.startGuideShort"
]);
const PLURAL_CATEGORIES = ["zero", "one", "two", "few", "many", "other"];
function cleanText(id, value) {
  if (typeof value !== "string") return void 0;
  const trimmed = value.trim();
  return trimmed || HIDEABLE.has(id) ? trimmed : void 0;
}
function cleanForms(id, value) {
  const forms = {};
  for (const category of PLURAL_CATEGORIES) {
    const form = cleanText(id, value[category]);
    if (form !== void 0) forms[category] = form;
  }
  return forms.other === void 0 ? void 0 : forms;
}
function cleanMessage(id, value) {
  if (typeof value === "string") return cleanText(id, value);
  return value && typeof value === "object" ? cleanForms(id, value) : void 0;
}
function cleanOverrides(raw) {
  const out = {};
  for (const [id, value] of Object.entries(raw ?? {})) {
    const message = cleanMessage(id, value);
    if (message !== void 0) out[id] = message;
  }
  return out;
}
function setI18n(settings) {
  stageI18n(settings);
  publishI18n();
}
function stageI18n(settings) {
  const messages = {};
  for (const [tag, entries] of Object.entries(settings.messages ?? {})) {
    if (isLanguageTag(tag)) messages[normalizeTag(tag)] = cleanOverrides(entries);
  }
  const locale = typeof settings.locale === "string" ? settings.locale.trim() || void 0 : void 0;
  const next = { locale, messages, overrides: cleanOverrides(settings.overrides) };
  const key = JSON.stringify(next);
  if (key === configKey) return;
  configKey = key;
  state$1 = { ...state$1, ...next };
  invalidate();
}
const RECOGNIZED_LOCALE_STORAGE_KEY = "aiSearchRecognizedLocale";
function recognizedLocaleKey(config) {
  var _a;
  return ((_a = config.storageKeys) == null ? void 0 : _a.recognizedLocale) ?? `${RECOGNIZED_LOCALE_STORAGE_KEY}_${config.websiteId}`;
}
function readRemembered(memory) {
  var _a;
  try {
    return ((_a = memory.storage.getItem(memory.key)) == null ? void 0 : _a.trim()) || void 0;
  } catch {
    return void 0;
  }
}
function remember(memory, tag) {
  try {
    if (tag) memory.storage.setItem(memory.key, tag);
    else memory.storage.removeItem(memory.key);
  } catch {
  }
}
function setRecognizedLocale(tag, memory) {
  const next = (tag == null ? void 0 : tag.trim()) || void 0;
  if (memory) remember(memory, next);
  if (next === state$1.recognized) return;
  state$1 = { ...state$1, recognized: next };
  changed();
}
function stageRememberedLocale(memory) {
  if (state$1.recognized) return;
  const remembered = readRemembered(memory);
  if (!remembered) return;
  state$1 = { ...state$1, recognized: remembered };
  invalidate();
}
function resetI18n() {
  state$1 = { messages: {}, overrides: {} };
  configKey = "";
  changed();
}
function subscribeI18n(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function htmlLang() {
  var _a, _b;
  if (typeof document === "undefined") return void 0;
  return ((_b = (_a = document.documentElement) == null ? void 0 : _a.getAttribute("lang")) == null ? void 0 : _b.trim()) || void 0;
}
function isLanguageTag(tag) {
  try {
    return Intl.getCanonicalLocales(normalizeTag(tag)).length === 1;
  } catch {
    return false;
  }
}
function normalizeTag(tag) {
  return tag.trim().replace(/_/g, "-").toLowerCase();
}
function primarySubtag(tag) {
  return normalizeTag(tag).split("-")[0] ?? "";
}
function resolveLocale(candidates, available) {
  const requested = candidates.configured ?? candidates.recognized ?? candidates.htmlLang;
  return requested && matchLocale(requested, available) || DEFAULT_LOCALE;
}
function matchLocale(requested, available) {
  const known = available.map(normalizeTag);
  const full = normalizeTag(requested);
  if (known.includes(full)) return full;
  const primary = primarySubtag(requested);
  return known.includes(primary) ? primary : void 0;
}
function availableLocales() {
  return [.../* @__PURE__ */ new Set([...SHIPPED_LOCALES, ...Object.keys(state$1.messages)])];
}
function pageLocales() {
  return availableLocales().filter((tag) => !OPT_IN_LOCALES.includes(tag) || tag in state$1.messages);
}
function getI18nSnapshot() {
  const lang = state$1.locale || state$1.recognized ? void 0 : htmlLang();
  if (snapshot && lang === snapshotHtmlLang) return snapshot;
  if (snapshot) version += 1;
  snapshotHtmlLang = lang;
  snapshot = Object.freeze({
    locale: resolveLocale(
      { configured: state$1.locale, recognized: state$1.recognized, htmlLang: lang },
      lang ? pageLocales() : availableLocales()
    ),
    version
  });
  return snapshot;
}
function getLocale() {
  return getI18nSnapshot().locale;
}
function getStatedLocale() {
  return state$1.locale && isLanguageTag(state$1.locale) ? normalizeTag(state$1.locale) : void 0;
}
function lookupOverride(id, locale, prop) {
  var _a, _b;
  return ((_a = state$1.messages[locale]) == null ? void 0 : _a[id]) ?? ((_b = state$1.messages[primarySubtag(locale)]) == null ? void 0 : _b[id]) ?? prop ?? state$1.overrides[id];
}
function showable(list) {
  return list.filter((item) => typeof item === "string" && item.trim() !== "");
}
function localizedList(value, locale = getLocale()) {
  if (!value) return void 0;
  if (Array.isArray(value)) return showable(value);
  const byLocale = {};
  for (const [tag, list] of Object.entries(value)) {
    if (Array.isArray(list)) byLocale[normalizeTag(tag)] = list;
  }
  const hit = byLocale[normalizeTag(locale)] ?? byLocale[primarySubtag(locale)] ?? byLocale[DEFAULT_LOCALE];
  return hit ? showable(hit) : void 0;
}
function legacyOverrides(ui) {
  const labels = ui == null ? void 0 : ui.labels;
  const pairs = [
    ["search.askAssistant", ui == null ? void 0 : ui.assistantLabel],
    // The category guide's header label (the search panel no longer has a title).
    ["guide.title", ui == null ? void 0 : ui.searchTitle],
    ["search.supportLabel", ui == null ? void 0 : ui.supportLabel],
    ["search.trending", ui == null ? void 0 : ui.searchTrendingLabel],
    ["guide.youSaid", labels == null ? void 0 : labels.youSaid],
    ["guide.basedOn", labels == null ? void 0 : labels.basedOn],
    ["guide.startGuide", labels == null ? void 0 : labels.startGuide],
    ["guide.startGuideShort", labels == null ? void 0 : labels.startGuideShort],
    ["guide.askQuestion", labels == null ? void 0 : labels.askQuestion],
    ["guide.headline", labels == null ? void 0 : labels.guideHeadline],
    ["guide.headlineShort", labels == null ? void 0 : labels.guideHeadlineShort],
    ["guide.subtitle", labels == null ? void 0 : labels.guideSubtitle]
  ];
  const out = {};
  for (const [id, value] of pairs) {
    if (typeof value === "string") out[id] = value;
  }
  return out;
}
function localeMemory(config, storage2 = new LocalStorageAdapter()) {
  return { storage: storage2, key: recognizedLocaleKey(config) };
}
function stageUiI18n(ui, memory) {
  if (memory) stageRememberedLocale(memory);
  stageI18n({
    locale: ui == null ? void 0 : ui.locale,
    messages: ui == null ? void 0 : ui.messages,
    overrides: legacyOverrides(ui)
  });
}
function applyUiI18n(ui, memory) {
  stageUiI18n(ui, memory);
  publishI18n();
}
function formatPrice(value) {
  const numericPrice = toPriceNumber(value);
  if (numericPrice === null) return null;
  const digits = dropsCents(numericPrice) ? 0 : 2;
  return `$${numericPrice.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
function toPriceNumber(value) {
  let numericPrice;
  if (typeof value === "number") {
    numericPrice = value;
  } else if (typeof value === "string" && value !== "") {
    numericPrice = parseFloat(value.replace(/\$|\s|,(?=\d{3}(?!\d))/g, ""));
  } else {
    return null;
  }
  return Number.isFinite(numericPrice) ? numericPrice : null;
}
function currencyMinorUnits(currency) {
  if (!currency) return 2;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}
function isWholeAmount(value, currency) {
  const units = currencyMinorUnits(currency);
  if (units === 0) return true;
  const fixed = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: units,
    maximumFractionDigits: units,
    useGrouping: false
  }).format(value);
  return /\.0+$/.test(fixed);
}
let wholePrices = false;
function setWholePrices(on) {
  wholePrices = on;
}
function dropsCents(value, currency) {
  return wholePrices && isWholeAmount(value, currency);
}
function savePercent(was, now) {
  if (!(was > 0) || !(now < was)) return null;
  const pct = Math.round((was - now) / was * 100);
  return pct > 0 ? pct : null;
}
const log$3 = createScopedLogger("PriceOverrides");
const PREFIX = "omniguide_price_overrides:";
let writeFailureWarned = false;
function resetCacheWarnings() {
  writeFailureWarned = false;
}
function storage() {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch (error) {
    log$3.debug("Session storage is not available; price answers are kept for this page only.", error);
    return null;
  }
}
const positive = (value) => typeof value === "number" && Number.isFinite(value) && value > 0;
function readAnswer(value) {
  if (value === null || value === void 0) return null;
  if (typeof value !== "object") return "invalid";
  const { price, regularPrice, from } = value;
  if (!positive(price)) return "invalid";
  const override = { price };
  if (positive(regularPrice) && regularPrice > price) override.regularPrice = regularPrice;
  if (from === true) override.from = true;
  return override;
}
function loadCached(key) {
  var _a;
  const cached = /* @__PURE__ */ new Map();
  try {
    const parsed = JSON.parse(((_a = storage()) == null ? void 0 : _a.getItem(PREFIX + key)) ?? "{}");
    if (typeof parsed !== "object" || parsed === null) return cached;
    for (const [sku, value] of Object.entries(parsed)) {
      const answer = readAnswer(value);
      if (answer !== "invalid") cached.set(sku, answer);
    }
  } catch (error) {
    log$3.debug("Ignoring an unreadable price cache for", key, error);
  }
  return cached;
}
function saveCached(key, cache) {
  var _a;
  try {
    (_a = storage()) == null ? void 0 : _a.setItem(PREFIX + key, JSON.stringify(Object.fromEntries(cache)));
  } catch (error) {
    if (writeFailureWarned) return;
    writeFailureWarned = true;
    log$3.warn("Could not keep host prices in session storage; each page will ask for them again.", error);
  }
}
function dropAllCached() {
  const store = storage();
  try {
    const keys = Array.from({ length: (store == null ? void 0 : store.length) ?? 0 }, (_, i) => (store == null ? void 0 : store.key(i)) ?? "");
    for (const key of keys) if (key.startsWith(PREFIX)) store == null ? void 0 : store.removeItem(key);
  } catch (error) {
    log$3.debug("Could not drop the cached host prices.", error);
  }
}
const PRICES_REQUESTED_EVENT = "omniguide:prices-requested";
const PRICES_RESOLVED_EVENT = "omniguide:prices-resolved";
function emit(name, detail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}
function emitPricesRequested(detail) {
  emit(PRICES_REQUESTED_EVENT, detail);
}
function emitPricesResolved(detail) {
  if (detail.skus.length > 0) emit(PRICES_RESOLVED_EVENT, detail);
}
const SHARED_STATE_KEY$1 = "__omniguidePriceOverrides__";
function freshState() {
  return {
    config: null,
    key: null,
    generation: 0,
    cache: /* @__PURE__ */ new Map(),
    failed: /* @__PURE__ */ new Set(),
    inFlight: /* @__PURE__ */ new Set(),
    queue: /* @__PURE__ */ new Map(),
    watched: /* @__PURE__ */ new Map(),
    timer: null,
    listeners: /* @__PURE__ */ new Set()
  };
}
function priceState() {
  const container = globalThis;
  let shared = container[SHARED_STATE_KEY$1];
  if (!shared) {
    shared = freshState();
    container[SHARED_STATE_KEY$1] = shared;
  }
  return shared;
}
function notifyPrices() {
  for (const listener of [...priceState().listeners]) listener();
}
function resetPriceState() {
  const s = priceState();
  if (s.timer !== null) clearTimeout(s.timer);
  Object.assign(s, freshState());
}
const log$2 = createScopedLogger("PriceOverrides");
const BATCH_DEBOUNCE_MS = 50;
const BATCH_SIZE = 100;
const RESOLVE_TIMEOUT_MS = 3e3;
function enqueue(item) {
  const s = priceState();
  const { sku } = item;
  if (s.cache.has(sku) || s.inFlight.has(sku) || s.failed.has(sku)) return;
  s.queue.set(sku, item);
  if (s.timer === null) s.timer = setTimeout(flush, BATCH_DEBOUNCE_MS);
}
function flush() {
  const s = priceState();
  s.timer = null;
  const items = [...s.queue.values()];
  s.queue.clear();
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    void resolveChunk(items.slice(i, i + BATCH_SIZE));
  }
}
async function resolveChunk(chunk) {
  const s = priceState();
  const { config, key, generation: generation2 } = s;
  if (config === null || key === null) return;
  const skus = chunk.map((item) => item.sku);
  for (const sku of skus) s.inFlight.add(sku);
  emitPricesRequested({ skus, cacheKey: key });
  try {
    const answer = await withTimeout(Promise.resolve().then(() => config.resolve(chunk)));
    if (s.generation === generation2) settle(skus, key, answer);
  } catch (error) {
    if (s.generation === generation2) fail(skus, key, error);
    else log$2.warn(`Price resolver failed for ${skus.length} SKU(s) asked before the last refresh.`, error);
  }
}
function withTimeout(work) {
  let timer2;
  const timeout = new Promise((_, reject) => {
    timer2 = setTimeout(() => reject(new Error(`no answer within ${RESOLVE_TIMEOUT_MS} ms`)), RESOLVE_TIMEOUT_MS);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer2));
}
function settle(skus, key, answer) {
  if (typeof answer !== "object" || answer === null) {
    fail(skus, key, new Error("the resolver did not return an object"));
    return;
  }
  const answers = answer;
  const invalid = cacheAnswers(skus, answers);
  saveCached(key, priceState().cache);
  emitOutcomes(skus.filter((sku) => !invalid.includes(sku)), key);
  if (invalid.length > 0) fail(invalid, key, invalidAnswer(invalid, answers));
  else notifyPrices();
}
function cacheAnswers(skus, answers) {
  const s = priceState();
  const invalid = [];
  for (const sku of skus) {
    const read = readAnswer(answers[sku]);
    if (read === "invalid") {
      invalid.push(sku);
      continue;
    }
    s.inFlight.delete(sku);
    s.cache.set(sku, read);
  }
  return invalid;
}
function invalidAnswer(skus, answers) {
  const sample = skus.slice(0, 3).map((sku) => `${sku}: ${JSON.stringify(answers[sku])}`).join(", ");
  return new Error(`expected { price: <positive number> } or null, got ${sample}`);
}
function emitOutcomes(skus, key) {
  const { cache } = priceState();
  emitPricesResolved({ skus: skus.filter((sku) => cache.get(sku)), cacheKey: key, outcome: "overridden" });
  emitPricesResolved({ skus: skus.filter((sku) => !cache.get(sku)), cacheKey: key, outcome: "none" });
}
function fail(skus, key, error) {
  const s = priceState();
  for (const sku of skus) {
    s.inFlight.delete(sku);
    s.failed.add(sku);
  }
  log$2.warn(`Price resolver failed for ${skus.length} SKU(s); showing catalog prices.`, error);
  emitPricesResolved({ skus, cacheKey: key, outcome: "failed" });
  notifyPrices();
}
const log$1 = createScopedLogger("PriceOverrides");
const OFF = { status: "off" };
const PENDING = { status: "pending" };
const NONE = { status: "none" };
const FAILED = { status: "failed" };
const overriddenStates = /* @__PURE__ */ new WeakMap();
function configurePriceOverrides(config) {
  if (stagePriceOverrides(config)) notifyPrices();
}
function stagePriceOverrides(config) {
  const s = priceState();
  const next = config ?? null;
  if (s.config === next) return false;
  const wasOn = s.config !== null;
  s.config = next;
  if (wasOn && next !== null && readKey() === s.key) return false;
  reload();
  return true;
}
function publishPriceOverrides() {
  notifyPrices();
}
function refreshPrices() {
  dropAllCached();
  reload();
  notifyPrices();
}
function reload() {
  const s = priceState();
  if (s.timer !== null) clearTimeout(s.timer);
  Object.assign(s, {
    key: readKey(),
    generation: s.generation + 1,
    failed: /* @__PURE__ */ new Set(),
    inFlight: /* @__PURE__ */ new Set(),
    queue: /* @__PURE__ */ new Map(),
    timer: null
  });
  s.cache = s.key === null ? /* @__PURE__ */ new Map() : loadCached(s.key);
  for (const { item } of s.watched.values()) if (s.key !== null) enqueue(item);
}
function readKey() {
  const { config } = priceState();
  if (config === null) return null;
  try {
    const key = config.cacheKey();
    return typeof key === "string" && key !== "" ? key : null;
  } catch (error) {
    log$1.warn("priceOverrides.cacheKey() threw; showing catalog prices.", error);
    return null;
  }
}
function mergeItems(known, seen) {
  const merged = { sku: known.sku };
  const productId = known.productId ?? seen.productId;
  if (productId !== void 0) merged.productId = productId;
  if (known.isRange || seen.isRange) merged.isRange = true;
  return merged;
}
function watchPrice(item) {
  const s = priceState();
  const entry = s.watched.get(item.sku);
  const merged = entry ? mergeItems(entry.item, item) : item;
  s.watched.set(item.sku, { item: merged, count: ((entry == null ? void 0 : entry.count) ?? 0) + 1 });
  if (s.key !== null) enqueue(merged);
  return () => unwatch(item.sku);
}
function unwatch(sku) {
  const entry = priceState().watched.get(sku);
  if (!entry) return;
  entry.count -= 1;
  if (entry.count === 0) priceState().watched.delete(sku);
}
function getPriceState(sku) {
  const s = priceState();
  if (s.config === null || s.key === null || !sku) return OFF;
  const override = s.cache.get(sku);
  if (override) return overriddenState(override);
  if (s.cache.has(sku)) return NONE;
  return s.failed.has(sku) ? FAILED : PENDING;
}
function overriddenState(override) {
  let state2 = overriddenStates.get(override);
  if (!state2) {
    state2 = { status: "overridden", override };
    overriddenStates.set(override, state2);
  }
  return state2;
}
function subscribePriceOverrides(listener) {
  const { listeners: listeners2 } = priceState();
  listeners2.add(listener);
  return () => listeners2.delete(listener);
}
function __resetPriceOverridesForTests() {
  resetPriceState();
  resetCacheWarnings();
}
let arm = null;
function setExperimentArm(value) {
  arm = value ? value : null;
}
function getExperimentArm() {
  return arm;
}
const log = createScopedLogger("analyticsAdapter");
const FAULT_REASON = {
  missing: "no analyticsAdapter is configured",
  invalid: "config.analyticsAdapter has no track() function",
  threw: "config.analyticsAdapter.track() threw"
};
const FAULT_HEADLINE = {
  missing: "Click analytics are not reaching 3rd-party analytics",
  invalid: "Click analytics are not reaching 3rd-party analytics",
  threw: "Click analytics may be reaching 3rd-party analytics only in part"
};
const FAULT_EVENT_LABEL = {
  missing: "First dropped event",
  invalid: "First dropped event",
  threw: "First affected event"
};
const FAULT_GUIDANCE = {
  // Declarative init is a JSON attribute, so it cannot carry a function at all:
  // a storefront set up that way always lands here, and the only way to deliver
  // click analytics is to initialise with a config object instead.
  missing: "Pass config.analyticsAdapter to Omniguide.init() — a declarative data-omniguide-config is JSON and cannot carry a function.",
  invalid: "config.analyticsAdapter must be an object with a track(name, props) function.",
  threw: "Whatever the callback sent before raising did arrive; anything after it did not. Delivery stays partial until the host callback is fixed."
};
const SHARED_STATE_KEY = "__omniguideAnalyticsAdapterHealth__";
function state() {
  const container = globalThis;
  let shared = container[SHARED_STATE_KEY];
  if (!shared) {
    shared = { health: { status: "unknown" }, reportedFaults: /* @__PURE__ */ new Set() };
    container[SHARED_STATE_KEY] = shared;
  }
  return shared;
}
function recordFault(fault, eventName) {
  const s = state();
  if (s.health.status === "unknown" || s.health.status === "ok") {
    s.health = eventName ? { status: fault, eventName } : { status: fault };
    return;
  }
  if (eventName && !s.health.eventName) s.health = { ...s.health, eventName };
}
function reportFault(fault, eventName, error) {
  recordFault(fault, eventName);
  if (state().reportedFaults.has(fault)) return;
  state().reportedFaults.add(fault);
  const first = eventName ? ` ${FAULT_EVENT_LABEL[fault]}: "${eventName}".` : "";
  const message = `${FAULT_HEADLINE[fault]} — ${FAULT_REASON[fault]}. ${FAULT_GUIDANCE[fault]}${first}`;
  if (fault === "threw") log.error(message, error);
  else log.warn(message);
}
function checkAnalyticsAdapter(adapter, eventName) {
  if (!adapter) {
    reportFault("missing", eventName);
    return false;
  }
  if (typeof adapter.track !== "function") {
    reportFault("invalid", eventName);
    return false;
  }
  if (state().health.status === "unknown") state().health = { status: "ok" };
  return true;
}
function reportAnalyticsAdapterThrew(eventName, error) {
  reportFault("threw", eventName, error);
}
function getAnalyticsAdapterHealth() {
  return { ...state().health };
}
function _resetAnalyticsAdapterHealth() {
  state().health = { status: "unknown" };
  state().reportedFaults.clear();
}
const MOUNT = { target: ["string", "object"], position: "string" };
const WIDGET = {
  selector: "string",
  mount: MOUNT,
  rootMargin: "string",
  loadMode: "string"
};
const PDP_WIDGET = { ...WIDGET, openMount: MOUNT };
const INIT_CONFIG_SPEC = {
  websiteId: "string",
  websiteCode: "string",
  dataLayerBridge: { elevar: "boolean", gtm: "boolean", pageView: "boolean" },
  experiment: {
    provider: "string",
    flagKey: "string",
    enabledWhen: "string",
    timeoutMs: "number",
    lateTimeoutMs: "number",
    overrideKey: "string",
    registerProperty: "string"
  },
  apiBaseUrl: "string",
  contextTokenUrl: "string",
  aiSearchStoreUrl: "string",
  platform: "string",
  productSku: "string",
  categoryUrl: "string",
  features: {
    search: "boolean",
    productFit: "boolean",
    categoryGuide: "boolean",
    discoveryQuestions: "boolean",
    productTags: "boolean",
    plpMatchRibbons: "boolean",
    guideResultsDrawer: "boolean",
    questionnaireTeaser: { categoryGuide: "boolean", productFit: "boolean", resetOnCollapse: "boolean", layout: "string" }
  },
  selectors: {
    rootContainer: "string",
    searchExpandButton: "string",
    searchToggles: "string",
    searchInputs: "string",
    searchForms: "string",
    quickSearchResults: "string",
    mobileMenu: "string",
    mobileNav: "string",
    wordpress: { searchButton: "string", searchForms: "string", searchInputs: "string" }
  },
  fallbackImages: { product: "string", blog: "string" },
  ui: {
    searchTitle: "string",
    assistantLabel: "string",
    searchIconUrl: "string",
    supportLabel: "string",
    supportHref: "string",
    formButtons: "object",
    searchExampleQuestions: ["array", "object"],
    locale: "string",
    messages: "object",
    linkColor: "string",
    merchantLogoUrl: "string",
    labels: {
      youSaid: "string",
      basedOn: "string",
      startGuide: "string",
      askQuestion: "string",
      startGuideShort: "string",
      guideHeadline: "string",
      guideHeadlineShort: "string",
      guideSubtitle: "string"
    },
    zeroPriceDisplay: "string",
    mobile: { breakpoint: "number", fullScreen: "boolean", searchWidth: "string" },
    redundantContentUrls: "array",
    search: { relatedContentFirstForQuestions: "boolean" },
    inlineSearchTarget: "string",
    wholePrices: "boolean",
    searchTrending: "boolean",
    searchTrendingLabel: "string",
    currency: "string",
    searchPopularTerms: ["array", "object"],
    searchSheetLogo: { selector: "string", src: "string", alt: "string", href: "string" }
  },
  callbacks: {
    isFeatureEnabled: "function",
    waitForFeatureFlags: "function",
    onOpenSupport: "function",
    onModalOpen: "function",
    onModalClose: "function"
  },
  analyticsAdapter: { track: "function" },
  consent: {
    enabled: "boolean",
    reader: "string",
    getConsentScopes: "function",
    cookieName: "string",
    magentoCookieName: "string",
    magentoWebsiteId: ["string", "number"],
    privacyPolicyUrl: "string"
  },
  storageKeys: {
    sessionId: "string",
    answeredIntents: "string",
    conversationId: "string",
    productAnsweredIntents: "string",
    productResultsCollapsed: "string",
    recognizedLocale: "string"
  },
  connectionTimeout: "number",
  currentPage: "string",
  productHydrationEndpoint: "string",
  categoryHydrationEndpoint: "string",
  search: {
    trigger: "string",
    replace: { selector: "string", strategy: "string" },
    renderTrigger: "function",
    icon: "string",
    loadMode: "string",
    onOpen: "function",
    onClose: "function"
  },
  pdpWidget: PDP_WIDGET,
  plpWidget: WIDGET,
  plpMatchRibbons: {
    gridSelector: "string",
    cardSelector: "string",
    skuSelector: "string",
    skuPrefix: "string",
    skuAttr: "string",
    products: "array",
    reorder: "boolean"
  },
  tokens: "object",
  priceOverrides: { resolve: "function", cacheKey: "function" }
};
const NULLABLE = /* @__PURE__ */ new Set(["search.replace", "experiment.flagKey"]);
const OPEN = /* @__PURE__ */ new Set(["analyticsAdapter"]);
const REMOVED = {
  "features.conversationalCategoryGuide": "the category guide is always conversational; the multi-step form was removed",
  "storageKeys.resultsCollapsed": "category results no longer collapse; the guide minimizes to its banner instead",
  "features.pdpMatchBadge": "the PDP match badge was removed (SOI-2945)",
  pdpMatchBadge: "the PDP match badge was removed (SOI-2945)",
  "plpMatchRibbons.topPickThreshold": "a PLP ribbon shows the backend rank only (SOI-2945)",
  ...Object.fromEntries([
    "ui.searchSheet",
    "ui.typeahead",
    "ui.searchResultsModal",
    "ui.anchoredSearch",
    "ui.searchAnchorSelector",
    "ui.anchorMatchWidth",
    "ui.searchSubtitle",
    "features.hideMobileAskBox",
    "fallbackImages.category"
  ].map((key) => [key, "search is always the full-width sheet (SOI-2438)"]))
};
function kindOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  const type = typeof value;
  return type === "string" || type === "number" || type === "boolean" || type === "function" ? type : "object";
}
function isLeaf(node) {
  return typeof node === "string" || Array.isArray(node);
}
function acceptedKinds(node) {
  if (!isLeaf(node)) return ["object"];
  return typeof node === "string" ? [node] : node;
}
function checkValue(value, node, path) {
  if (value === void 0 || value === null && NULLABLE.has(path)) return;
  const kind = kindOf(value);
  const kinds = acceptedKinds(node);
  if (!kinds.includes(kind)) {
    logger.warn(`Config "${path}" should be ${kinds.join(" or ")}, got ${kind}.`);
    return;
  }
  if (!isLeaf(node)) checkSection(value, node, path);
}
function checkSection(value, spec, path) {
  for (const [key, node] of Object.entries(spec)) checkValue(value[key], node, join(path, key));
  if (OPEN.has(path)) return;
  for (const key of Object.keys(value)) {
    if (!Object.prototype.hasOwnProperty.call(spec, key)) warnUnknown(join(path, key));
  }
}
function warnUnknown(path) {
  const removed = REMOVED[path];
  logger.warn(removed ? `Config "${path}" is no longer supported: ${removed}. It has no effect; remove it.` : `Unknown config key "${path}": it has no effect. Check the spelling.`);
}
function join(path, key) {
  return path ? `${path}.${key}` : key;
}
function checkListItems(list, path) {
  list.forEach((item, index) => {
    if (typeof item !== "string" || !item.trim()) {
      logger.warn(`Config "${path}[${index}]" should be a non-empty string; it is left out.`);
    }
  });
}
function checkLocalizedList(value, path) {
  if (value === void 0 || value === null) return;
  if (Array.isArray(value)) return checkListItems(value, path);
  if (kindOf(value) !== "object") return;
  for (const [locale, list] of Object.entries(value)) {
    if (Array.isArray(list)) checkListItems(list, `${path}.${locale}`);
    else logger.warn(`Config "${path}.${locale}" should be an array of strings.`);
  }
}
function isPresentObject(value) {
  return value !== void 0 && value !== null && kindOf(value) === "object";
}
function checkLocale(locale, messages) {
  if (typeof locale !== "string" || !locale.trim()) return;
  const known = [...SHIPPED_LOCALES, ...isPresentObject(messages) ? Object.keys(messages) : []].map(normalizeTag);
  if (matchLocale(locale, known)) return;
  logger.warn(`Config "ui.locale" is "${locale}", which has no messages (${known.join(", ")}): the UI shows English.`);
}
function checkLocalization(ui) {
  if (!ui || kindOf(ui) !== "object") return;
  checkLocalizedList(ui.searchExampleQuestions, "ui.searchExampleQuestions");
  checkLocalizedList(ui.searchPopularTerms, "ui.searchPopularTerms");
  checkLocale(ui.locale, ui.messages);
}
function checkMessagesLater(ui) {
  const messages = isPresentObject(ui) ? ui["messages"] : void 0;
  if (!isPresentObject(messages)) return Promise.resolve();
  return import("./shared-Dq7KbLFO.js").then(({ checkMessages }) => checkMessages(messages)).catch((error) => logger.error("Could not validate the init config:", error));
}
function validateInitConfig(config) {
  try {
    checkValue(config, INIT_CONFIG_SPEC, "");
    checkLocalization(config.ui);
    return checkMessagesLater(config.ui);
  } catch (error) {
    logger.error("Could not validate the init config:", error);
    return Promise.resolve();
  }
}
function getPostHog() {
  if (typeof window === "undefined") return null;
  try {
    const candidate = window["posthog"];
    if (!candidate || typeof candidate !== "object") return null;
    return candidate;
  } catch (error) {
    logger.warn("could not read window.posthog; treating PostHog as absent:", error);
    return null;
  }
}
const EXPERIMENT_DEFAULTS = {
  provider: "posthog",
  enabledWhen: "test",
  timeoutMs: 2500,
  lateTimeoutMs: 1e4,
  overrideKey: "og_ab_force",
  registerProperty: "omniguide_ai_arm"
};
const warnedOnce = /* @__PURE__ */ new Set();
function warnOnce(key, message) {
  if (warnedOnce.has(key)) return;
  warnedOnce.add(key);
  logger.warn(message);
}
function readForcedArm(overrideKey = EXPERIMENT_DEFAULTS.overrideKey) {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(overrideKey);
    return value === "on" || value === "off" ? value : null;
  } catch (error) {
    logger.warn(`could not read localStorage["${overrideKey}"]; treating it as no override:`, error);
    return null;
  }
}
function readOnFeatureFlags() {
  try {
    const posthog = getPostHog();
    if (posthog && typeof posthog.onFeatureFlags === "function") {
      return posthog.onFeatureFlags.bind(posthog);
    }
  } catch (error) {
    logger.warn("could not read posthog.onFeatureFlags; treating PostHog as absent:", error);
  }
  return null;
}
function isPostHogLoaded() {
  var _a;
  try {
    return ((_a = getPostHog()) == null ? void 0 : _a.__loaded) === true;
  } catch (error) {
    logger.warn("could not read posthog.__loaded; treating PostHog as not loaded:", error);
    return false;
  }
}
function waitForFlags(timeoutMs) {
  const subscribe = readOnFeatureFlags();
  if (!subscribe) return Promise.resolve("unavailable");
  return new Promise((resolve) => {
    const subscription = createSubscription(resolve);
    subscription.arm(setTimeout(() => {
      subscription.settle("timeout");
    }, timeoutMs));
    try {
      subscription.hold(subscribe(() => {
        subscription.settle("ready");
      }));
    } catch (error) {
      logger.warn("posthog.onFeatureFlags threw; deciding the arm now:", error);
      subscription.settle("unavailable");
    }
  });
}
function createSubscription(resolve) {
  let settled = false;
  let timer2;
  let unsubscribe;
  const release = () => {
    clearTimeout(timer2);
    if (unsubscribe) callUnsubscribe(unsubscribe);
    unsubscribe = void 0;
  };
  return {
    arm(t) {
      timer2 = t;
    },
    hold(result) {
      if (typeof result === "function") unsubscribe = result;
      if (settled) release();
    },
    settle(outcome) {
      if (settled) return;
      settled = true;
      release();
      resolve(outcome);
    }
  };
}
function callUnsubscribe(unsubscribe) {
  try {
    unsubscribe();
  } catch (error) {
    logger.warn("could not unsubscribe from posthog.onFeatureFlags:", error);
  }
}
function resolveExperimentArm(config = {}) {
  const forced = readForcedArm(config.overrideKey ?? EXPERIMENT_DEFAULTS.overrideKey);
  if (forced) return { enabled: forced === "on", arm: `forced_${forced}` };
  const provider = config.provider ?? EXPERIMENT_DEFAULTS.provider;
  if (provider !== EXPERIMENT_DEFAULTS.provider) {
    warnOnce("provider", `experiment.provider "${String(provider)}" is not supported; failing open and running the SDK for everyone.`);
    return { enabled: true, arm: "provider_unsupported" };
  }
  if (!config.flagKey) return { enabled: true, arm: "no_experiment" };
  const lookup = lookUpFlag(config.flagKey);
  return "arm" in lookup ? lookup : armFromVariant(lookup.variant, config.flagKey, config.enabledWhen);
}
function lookUpFlag(flagKey) {
  try {
    const posthog = getPostHog();
    if (!posthog || typeof posthog.getFeatureFlag !== "function") {
      return { enabled: true, arm: "posthog_absent" };
    }
    return { variant: posthog.getFeatureFlag(flagKey) };
  } catch (error) {
    logger.warn("feature-flag lookup failed; failing open:", error);
    return { enabled: true, arm: "flag_error" };
  }
}
function armFromVariant(variant, flagKey, enabledWhen) {
  if (variant === void 0 || variant === null) return { enabled: true, arm: "flag_unresolved" };
  if (variant === true) return { enabled: true, arm: "true" };
  if (variant === false) return { enabled: false, arm: "false" };
  if (typeof variant !== "string") {
    logger.warn(
      `feature flag "${flagKey}" resolved to a ${typeof variant}, not a string or boolean; failing open and running the SDK.`
    );
    return { enabled: true, arm: "flag_shape_unexpected" };
  }
  return { enabled: variant === (enabledWhen ?? EXPERIMENT_DEFAULTS.enabledWhen), arm: variant };
}
function registerExperimentArm(arm2, registerProperty = EXPERIMENT_DEFAULTS.registerProperty) {
  setExperimentArm(arm2);
  try {
    const posthog = getPostHog();
    if (posthog && typeof posthog.register === "function") {
      posthog.register({ [registerProperty]: arm2 });
    }
  } catch (error) {
    logger.warn("could not register the experiment arm with PostHog:", error);
  }
}
async function resolveExperiment(config) {
  if (!(config == null ? void 0 : config.flagKey)) return resolveExperimentArm(config);
  const wait = await waitForFlags(config.timeoutMs ?? EXPERIMENT_DEFAULTS.timeoutMs);
  let decision = resolveExperimentArm(config);
  if (wait === "timeout" && decision.arm === "flag_unresolved") decision = await resolveLateFlag(config);
  warnIfFailedOpenUnseen(decision, config.flagKey);
  return decision;
}
async function resolveLateFlag(config) {
  if (!isPostHogLoaded()) return { enabled: true, arm: "posthog_absent" };
  registerExperimentArm("flag_unresolved", config.registerProperty);
  await waitForFlags(config.lateTimeoutMs ?? EXPERIMENT_DEFAULTS.lateTimeoutMs);
  return resolveExperimentArm(config);
}
function warnIfFailedOpenUnseen(decision, flagKey) {
  if (decision.arm !== "posthog_absent" && decision.arm !== "flag_unresolved") return;
  warnOnce(
    decision.arm,
    `experiment flag "${flagKey}" could not be read (arm ${decision.arm}); failing open and running the SDK.`
  );
}
function domReady() {
  if (typeof document === "undefined") return Promise.resolve();
  if (document.readyState !== "loading") return Promise.resolve();
  return new Promise((resolve) => {
    document.addEventListener("DOMContentLoaded", () => {
      resolve();
    }, { once: true });
  });
}
function warnIfGlobalMissing() {
  if (typeof window === "undefined") return;
  const global = window["Omniguide"];
  if (!global || typeof global["init"] !== "function") {
    logger.warn(
      "window.Omniguide.init is not present. The SDK is starting from a direct module reference; check the CDN script tag if you expected the global."
    );
  }
}
function startControlArmAnalytics(config, startPageAnalytics) {
  if (!config.websiteId) return;
  try {
    startPageAnalytics(config);
  } catch (error) {
    logger.warn("could not start page analytics for the control arm:", error);
  }
}
function warnNotInitialising(config, arm2) {
  var _a;
  const key = ((_a = config.experiment) == null ? void 0 : _a.overrideKey) ?? EXPERIMENT_DEFAULTS.overrideKey;
  logger.warn(
    `Omniguide is not initialising: experiment arm "${arm2}" is not the enabled arm. Set localStorage["${key}"] = "on" to override.`
  );
}
function warnIfExperimentIgnored(config) {
  var _a;
  if (!((_a = config.experiment) == null ? void 0 : _a.flagKey) || getExperimentArm() !== null) return;
  logger.warn(
    'Config "experiment" is applied only by Omniguide.start(); init() runs the SDK for every visitor. Call Omniguide.start() to run the A/B test.'
  );
}
function createStart(init2, startPageAnalytics) {
  let started = null;
  return function start2(config) {
    if (started) {
      logger.warn("Omniguide.start() was called more than once; returning the first call's result.");
      return started;
    }
    started = gateThenInit(config, init2, startPageAnalytics);
    return started;
  };
}
async function gateThenInit(config, init2, startPageAnalytics) {
  var _a;
  try {
    await domReady();
    warnIfGlobalMissing();
    const decision = await resolveExperiment(config.experiment);
    registerExperimentArm(decision.arm, (_a = config.experiment) == null ? void 0 : _a.registerProperty);
    if (!decision.enabled) {
      startControlArmAnalytics(config, startPageAnalytics);
      warnNotInitialising(config, decision.arm);
      return null;
    }
  } catch (error) {
    logger.warn("the experiment gate failed; initialising anyway (fail open):", error);
    registerGateError(config);
  }
  return init2(config);
}
function registerGateError(config) {
  var _a;
  try {
    registerExperimentArm("gate_error", (_a = config.experiment) == null ? void 0 : _a.registerProperty);
  } catch (error) {
    logger.warn("could not read experiment.registerProperty; registering gate_error under the default:", error);
    registerExperimentArm("gate_error");
  }
}
const propertyName = (key) => key.startsWith("--") ? key : `--${key}`;
function applyTokens(tokens) {
  if (!tokens || typeof document === "undefined") return;
  const root = document.documentElement.style;
  for (const [key, value] of Object.entries(tokens)) root.setProperty(propertyName(key), value);
}
function removeTokens(tokens) {
  if (!tokens || typeof document === "undefined") return;
  const root = document.documentElement.style;
  for (const key of Object.keys(tokens)) root.removeProperty(propertyName(key));
}
initPreviewFromQueryParam();
function resolveBase() {
  try {
    const url = new URL(import.meta.url);
    return url.href.substring(0, url.href.lastIndexOf("/") + 1);
  } catch {
    return "./";
  }
}
const loadSearchModule = () => import("./omniguide-search-DiJ8lgf8.js").then((n) => n.s);
const loadProductFitModule = () => import("./omniguide-product-fit-CiTwxGgE.js");
const loadCategoryGuideModule = () => import("./omniguide-category-guide-BWbptS1z.js");
const CSS_ASSETS = {
  tokens: "omniguide-tokens.css",
  sheet: "omniguide.css"
};
let currentConfig = null;
let searchIntegration = null;
let searchChunkPromise = null;
let triggerResult = null;
let productFitIntegration = null;
let categoryGuideIntegration = null;
const SPINNER_ID = "omniguide-loading-spinner";
function showSearchSpinner() {
  if (document.getElementById(SPINNER_ID)) return;
  const overlay = document.createElement("div");
  overlay.id = SPINNER_ID;
  overlay.style.cssText = `
    position:fixed;top:0;left:0;right:0;bottom:0;
    z-index:10001;
    display:flex;align-items:center;justify-content:center;
    background:rgba(0,0,0,0.3);
  `;
  overlay.innerHTML = `
    <div style="
      width:40px;height:40px;
      border:3px solid rgba(255,255,255,0.3);
      border-top-color:#fff;
      border-radius:50%;
      animation:omniguide-spin 0.8s linear infinite;
    "></div>
    <style>@keyframes omniguide-spin{to{transform:rotate(360deg)}}</style>
  `;
  document.body.appendChild(overlay);
}
function hideSearchSpinner() {
  var _a;
  (_a = document.getElementById(SPINNER_ID)) == null ? void 0 : _a.remove();
}
function observeVisibility(el, rootMargin, onVisible) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          io.disconnect();
          onVisible();
          return;
        }
      }
    },
    { rootMargin }
  );
  io.observe(el);
  return io;
}
function getSearchChunk() {
  if (!searchChunkPromise) {
    searchChunkPromise = loadSearchModule();
  }
  return searchChunkPromise;
}
async function handleOpenSearch(query, source, base, ask = false) {
  var _a, _b;
  const open = (integration) => ask && integration.askAssistant ? integration.askAssistant(query, source) : integration.openSearch(query, source);
  if (searchIntegration) {
    open(searchIntegration);
    return;
  }
  const spinnerTimeout = window.setTimeout(() => showSearchSpinner(), 150);
  try {
    const [mod] = await Promise.all([
      getSearchChunk(),
      loadCss(base + CSS_ASSETS.sheet),
      ensureReact()
    ]);
    clearTimeout(spinnerTimeout);
    hideSearchSpinner();
    const omniguideConfig = mod.buildConfig(currentConfig);
    const platformAdapter = mod.buildPlatformAdapter(currentConfig);
    const integration = new mod.BCSearchIntegration({
      config: omniguideConfig,
      platformAdapter,
      skipDomSetup: true
    });
    searchIntegration = integration;
    integration.init();
    open(integration);
    (_b = (_a = currentConfig == null ? void 0 : currentConfig.search) == null ? void 0 : _a.onOpen) == null ? void 0 : _b.call(_a, source);
  } catch (e) {
    clearTimeout(spinnerTimeout);
    hideSearchSpinner();
    console.error("[Omniguide] Failed to load search:", e);
  }
}
async function mountProductFit(config, base) {
  var _a, _b;
  try {
    const [mod] = await Promise.all([
      loadProductFitModule(),
      loadCss(base + CSS_ASSETS.sheet),
      ensureReact()
    ]);
    const omniguideConfig = mod.buildConfig(config);
    const platformAdapter = mod.buildPlatformAdapter(config);
    productFitIntegration = new mod.BCProductFitIntegration({
      config: omniguideConfig,
      platformAdapter,
      mount: (_a = config.pdpWidget) == null ? void 0 : _a.mount,
      openMount: (_b = config.pdpWidget) == null ? void 0 : _b.openMount
    });
    productFitIntegration.init();
  } catch (e) {
    console.error("[Omniguide] Failed to load product fit:", e);
  }
}
async function mountCategoryGuide(config, base) {
  var _a;
  try {
    const [mod] = await Promise.all([
      loadCategoryGuideModule(),
      loadCss(base + CSS_ASSETS.sheet),
      ensureReact()
    ]);
    const omniguideConfig = mod.buildConfig(config);
    const platformAdapter = mod.buildPlatformAdapter(config);
    categoryGuideIntegration = new mod.BCCategoryGuideIntegration({
      config: omniguideConfig,
      platformAdapter,
      mount: (_a = config.plpWidget) == null ? void 0 : _a.mount
    });
    categoryGuideIntegration.init();
  } catch (e) {
    console.error("[Omniguide] Failed to load category guide:", e);
  }
}
function resolveObserveTarget(mount, selector, defaultSelector) {
  if (mount) {
    return mount.target instanceof HTMLElement ? mount.target : document.querySelector(mount.target);
  }
  return document.querySelector(selector ?? defaultSelector);
}
function startBridgeIfConfigured(config) {
  const bridge = config.dataLayerBridge;
  if (!bridge) return;
  void import("./shared-Dz2eWGiQ.js").then((mod) => {
    var _a;
    if (!mod.isDataLayerBridgeEnabled(bridge)) return;
    try {
      mod.ensurePageEventService({
        apiBaseUrl: mod.getApiBaseUrl(config.apiBaseUrl),
        websiteId: config.websiteId,
        consent: config.consent,
        sessionStorageKey: (_a = config.storageKeys) == null ? void 0 : _a.sessionId
      });
    } catch (error) {
      console.error("[Omniguide] Could not create the page EventService:", error);
    }
    mod.startDataLayerBridge(bridge);
  }).catch((error) => {
    console.warn("[Omniguide] Could not start the dataLayer bridge:", error);
  });
}
function init(config) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
  void validateInitConfig(config);
  warnIfExperimentIgnored(config);
  if (!config.websiteId) {
    throw new Error("[Omniguide] websiteId is required in config");
  }
  startContextToken(config.contextTokenUrl, config.apiBaseUrl);
  startBridgeIfConfigured(config);
  setupVariantPreselect();
  setWholePrices(((_a = config.ui) == null ? void 0 : _a.wholePrices) === true);
  configurePriceOverrides(config.priceOverrides);
  applyUiI18n(config.ui, localeMemory(config));
  currentConfig = config;
  const base = resolveBase();
  const features = { search: true, productFit: true, categoryGuide: true, ...config.features };
  applyTokens(config.tokens);
  loadCss(base + CSS_ASSETS.tokens);
  if (features.search && ((_b = config.search) == null ? void 0 : _b.replace) !== null) {
    triggerResult = setupSearchTrigger(
      {
        replace: (_c = config.search) == null ? void 0 : _c.replace,
        renderTrigger: (_d = config.search) == null ? void 0 : _d.renderTrigger,
        icon: (_e = config.search) == null ? void 0 : _e.icon,
        selectors: config.selectors,
        websiteId: config.websiteId,
        ui: config.ui
      },
      (query, source) => handleOpenSearch(query, source, base)
    );
    const loadMode = ((_f = config.search) == null ? void 0 : _f.loadMode) ?? "intent";
    if (loadMode === "intent" && triggerResult) {
      triggerResult.addIntentListeners(() => {
        getSearchChunk();
        prefetchCss(base + CSS_ASSETS.sheet);
      });
    } else if (loadMode === "idle") {
      const schedule2 = window.requestIdleCallback ?? ((cb) => window.setTimeout(cb, 2e3));
      schedule2(() => {
        getSearchChunk();
        prefetchCss(base + CSS_ASSETS.sheet);
      });
    }
  }
  const observers = [];
  if (features.productFit) {
    const pdpObserveEl = resolveObserveTarget((_g = config.pdpWidget) == null ? void 0 : _g.mount, (_h = config.pdpWidget) == null ? void 0 : _h.selector, "[data-omniguide-pdp], #product-recommendations-root");
    if (pdpObserveEl) {
      const loadMode = ((_i = config.pdpWidget) == null ? void 0 : _i.loadMode) ?? "visible";
      if (loadMode === "immediate") {
        mountProductFit(config, base);
      } else {
        const io = observeVisibility(pdpObserveEl, ((_j = config.pdpWidget) == null ? void 0 : _j.rootMargin) ?? "600px", () => {
          mountProductFit(config, base);
        });
        observers.push(io);
      }
    }
  }
  if (features.categoryGuide) {
    const plpObserveEl = resolveObserveTarget((_k = config.plpWidget) == null ? void 0 : _k.mount, (_l = config.plpWidget) == null ? void 0 : _l.selector, "[data-omniguide-plp], #category-recommendations-root");
    if (plpObserveEl) {
      const loadMode = ((_m = config.plpWidget) == null ? void 0 : _m.loadMode) ?? "visible";
      if (loadMode === "immediate") {
        mountCategoryGuide(config, base);
      } else {
        const io = observeVisibility(plpObserveEl, ((_n = config.plpWidget) == null ? void 0 : _n.rootMargin) ?? "600px", () => {
          mountCategoryGuide(config, base);
        });
        observers.push(io);
      }
    }
  }
  const instance = {
    search: null,
    // Set lazily when search chunk loads
    productFit: null,
    categoryGuide: null,
    openSearch: (query) => handleOpenSearch(query ?? "", "api", base),
    askAssistant: (query, source) => handleOpenSearch(query ?? "", source ?? "api", base, true),
    destroy() {
      triggerResult == null ? void 0 : triggerResult.destroy();
      searchIntegration == null ? void 0 : searchIntegration.destroy();
      productFitIntegration == null ? void 0 : productFitIntegration.destroy();
      categoryGuideIntegration == null ? void 0 : categoryGuideIntegration.destroy();
      for (const io of observers) io.disconnect();
      removeTokens(config.tokens);
      searchIntegration = null;
      searchChunkPromise = null;
      productFitIntegration = null;
      categoryGuideIntegration = null;
      triggerResult = null;
      currentConfig = null;
    }
  };
  return instance;
}
const start = createStart(init, startBridgeIfConfigured);
function getVersion() {
  return "0.20.0";
}
function setPreviewApi() {
  enablePreview();
  console.info("[Omniguide] Preview API set to staging. Reload the page for changes to take effect.");
}
function clearPreviewApi() {
  clearPreviewApiUrl();
  console.info("[Omniguide] Preview API cleared. Reload the page to use the default API.");
}
if (typeof window !== "undefined") {
  window["Omniguide"] = {
    init,
    start,
    getVersion,
    setPreviewApi,
    clearPreviewApi,
    isPreviewMode,
    refreshPrices,
    // Reachable from a storefront console so a wiring audit does not have to
    // click a product and watch for the warning. Reports 'unknown' until a
    // feature actually mounts — on this entry they mount lazily.
    getAnalyticsAdapterHealth,
    // Which experiment arm `start()` resolved (null before it does), readable
    // even when PostHog is blocked and its super-property is not.
    getExperimentArm
  };
}
function declarativeInit() {
  const scripts = document.querySelectorAll("script[data-omniguide-config]");
  scripts.forEach((script) => {
    const raw = script.getAttribute("data-omniguide-config");
    if (!raw) return;
    try {
      const config = JSON.parse(raw);
      init(config);
    } catch (e) {
      console.error("[Omniguide] Failed to parse data-omniguide-config:", e);
    }
  });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", declarativeInit);
  } else {
    declarativeInit();
  }
}
export {
  enablePreview as $,
  API_ENDPOINTS as A,
  checkAnalyticsAdapter as B,
  reportAnalyticsAdapterThrew as C,
  DEFAULT_STORAGE_KEYS as D,
  ERROR_MESSAGES as E,
  FLOW_STATES as F,
  getApiBaseUrl as G,
  recognizedLocaleKey as H,
  API_URLS as I,
  CONTEXT_TOKEN_HEADER as J,
  LATENCY as K,
  LocalStorageAdapter as L,
  MemoryStorageAdapter as M,
  PRICES_RESOLVED_EVENT as N,
  OPT_IN_LOCALES as O,
  PRICES_REQUESTED_EVENT as P,
  RECONNECTION as Q,
  RECOGNIZED_LOCALE_STORAGE_KEY as R,
  SHIPPED_LOCALES as S,
  SessionStorage as T,
  TIMEOUTS as U,
  __resetPriceOverridesForTests as V,
  WS_ENDPOINTS as W,
  _resetAnalyticsAdapterHealth as X,
  availableLocales as Y,
  currencyMinorUnits as Z,
  __resetContextTokenForTests as _,
  localeMemory as a,
  getAnalyticsAdapterHealth as a0,
  getContextToken as a1,
  getExperimentArm as a2,
  getLocale as a3,
  initPreviewFromQueryParam as a4,
  isContextTokenEnabled as a5,
  isDiscoveryQuestionId as a6,
  isLanguageTag as a7,
  isLocalhost as a8,
  isWholeAmount as a9,
  legacyOverrides as aa,
  matchLocale as ab,
  normalizeTag as ac,
  primarySubtag as ad,
  publishI18n as ae,
  refreshPrices as af,
  resetI18n as ag,
  resolveLocale as ah,
  setExperimentArm as ai,
  setI18n as aj,
  startContextToken as ak,
  toDiscoveryId as al,
  withContextToken as am,
  cleanMessage as an,
  lookupOverride as ao,
  DEFAULT_LOCALE as ap,
  getVersion as aq,
  init as ar,
  start as as,
  AnsweredIntentsStorage as b,
  createScopedLogger as c,
  getPreviewApiUrl as d,
  dropsCents as e,
  formatPrice as f,
  getStatedLocale as g,
  subscribeI18n as h,
  getI18nSnapshot as i,
  subscribePriceOverrides as j,
  savePercent as k,
  logger as l,
  getPriceState as m,
  nativeFetch as n,
  localizedList as o,
  clearPreviewApiUrl as p,
  setWholePrices as q,
  isPreviewMode as r,
  setRecognizedLocale as s,
  toPriceNumber as t,
  stageUiI18n as u,
  applyUiI18n as v,
  watchPrice as w,
  stagePriceOverrides as x,
  configurePriceOverrides as y,
  publishPriceOverrides as z
};
