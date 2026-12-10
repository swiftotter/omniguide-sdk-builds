import { useState, useEffect } from "react";
import { l as getFeatureStatus, o as onFeatureStatusChange } from "./shared-DJuHxEEu.js";
import { ai as _buildAdapterPayload } from "./shared-W2q-yQgh.js";
import { j as checkAnalyticsAdapter, k as isAnalyticsAdapterReady, m as reportAnalyticsAdapterThrew } from "./shared-5diNkFZl.js";
function useFeatureStatus(websiteId) {
  const [status, setStatus] = useState(
    () => getFeatureStatus(websiteId)
  );
  useEffect(() => {
    const current = getFeatureStatus(websiteId);
    if (current !== null) {
      setStatus(current);
    }
    return onFeatureStatusChange(websiteId, (next) => {
      setStatus((prev) => (prev == null ? void 0 : prev.aiDisabled) === next.aiDisabled ? prev : next);
    });
  }, [websiteId]);
  return status;
}
function watchFeatureStatus(websiteId, container) {
  const applyVisibility = (aiDisabled) => {
    container.style.display = aiDisabled ? "none" : "";
  };
  const current = getFeatureStatus(websiteId);
  if (current) {
    applyVisibility(current.aiDisabled);
  }
  const unsubscribe = onFeatureStatusChange(websiteId, (status) => {
    applyVisibility(status.aiDisabled);
  });
  return { unsubscribe };
}
const WIDGET_VIEWED_EVENT = "omniguide_widget_viewed";
const VISIBLE_SHARE = 0.5;
const THRESHOLDS = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
const SHARED_KEY = "__omniguideViewedSurfaces";
const shared = globalThis;
const viewedSurfaces = shared[SHARED_KEY] ?? (shared[SHARED_KEY] = /* @__PURE__ */ new Set());
function isSeen(e) {
  const { width, height } = e.boundingClientRect;
  if (!e.isIntersecting || width === 0 || height === 0) return false;
  return e.intersectionRatio >= VISIBLE_SHARE || e.intersectionRect.height >= window.innerHeight * VISIBLE_SHARE;
}
const DWELL_MS = 1e3;
const READY_RETRY_MS = 500;
const watchedSurfaces = /* @__PURE__ */ new Map();
function reportWhenViewed(container, surface, adapter, websiteId) {
  const prior = watchedSurfaces.get(surface);
  if (prior && !prior.container.isConnected) prior.stop();
  if (viewedSurfaces.has(surface) || watchedSurfaces.has(surface)) return () => {
  };
  if (typeof IntersectionObserver === "undefined") return () => {
  };
  if (!checkAnalyticsAdapter(adapter)) return () => {
  };
  return watch(container, surface, websiteId, {
    ready: () => isAnalyticsAdapterReady(adapter),
    send: () => sendViewed(adapter, surface, websiteId)
  });
}
function sendViewed(adapter, surface, websiteId) {
  if (viewedSurfaces.has(surface)) return;
  viewedSurfaces.add(surface);
  try {
    adapter.track(WIDGET_VIEWED_EVENT, _buildAdapterPayload(websiteId, { surface, website_id: websiteId }));
  } catch (error) {
    reportAnalyticsAdapterThrew(WIDGET_VIEWED_EVENT, error);
  }
}
function watch(container, surface, websiteId, delivery) {
  let dwell = null;
  const cancel = () => {
    if (dwell !== null) clearTimeout(dwell);
    dwell = null;
  };
  const qualify = () => {
    if (!delivery.ready()) {
      dwell = setTimeout(qualify, READY_RETRY_MS);
      return;
    }
    dwell = null;
    stop();
    delivery.send();
  };
  const io = new IntersectionObserver((entries) => {
    const status = getFeatureStatus(websiteId);
    if (!status || status.aiDisabled || !entries.some(isSeen)) return cancel();
    dwell ?? (dwell = setTimeout(qualify, DWELL_MS));
  }, { threshold: THRESHOLDS });
  const rearm = () => {
    io.unobserve(container);
    io.observe(container);
  };
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(rearm);
  const unsubscribe = onFeatureStatusChange(websiteId, rearm);
  const stop = () => {
    cancel();
    io.disconnect();
    ro == null ? void 0 : ro.disconnect();
    unsubscribe();
    watchedSurfaces.delete(surface);
  };
  watchedSurfaces.set(surface, { container, stop });
  io.observe(container);
  ro == null ? void 0 : ro.observe(container);
  return stop;
}
const SETTLE_MS = 200;
const SAFETY_MS = 4e3;
function adjustContainerHeight(container, delayMs = 100) {
  let released = false;
  let startTimer = null;
  let settleTimer = null;
  let safetyTimer = null;
  let observer = null;
  let resizeObserver = null;
  const disconnectObservers = () => {
    observer == null ? void 0 : observer.disconnect();
    observer = null;
    resizeObserver == null ? void 0 : resizeObserver.disconnect();
    resizeObserver = null;
  };
  const release = () => {
    if (released) return;
    released = true;
    disconnectObservers();
    if (settleTimer !== null) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (safetyTimer !== null) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    container.style.minHeight = "auto";
  };
  const scheduleSettle = () => {
    if (settleTimer !== null) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = null;
      release();
    }, SETTLE_MS);
  };
  const watch2 = (content) => {
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(scheduleSettle);
      resizeObserver.observe(content);
    }
    scheduleSettle();
  };
  const start = () => {
    const existing = container.firstElementChild;
    if (existing) {
      watch2(existing);
      return;
    }
    observer = new MutationObserver(() => {
      const content = container.firstElementChild;
      if (!content) return;
      observer == null ? void 0 : observer.disconnect();
      observer = null;
      watch2(content);
    });
    observer.observe(container, { childList: true });
  };
  startTimer = setTimeout(() => {
    startTimer = null;
    start();
  }, delayMs);
  safetyTimer = setTimeout(() => {
    safetyTimer = null;
    release();
  }, SAFETY_MS);
  return function cancel() {
    if (startTimer !== null) {
      clearTimeout(startTimer);
      startTimer = null;
    }
    if (settleTimer !== null) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    if (safetyTimer !== null) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    disconnectObservers();
  };
}
export {
  adjustContainerHeight as a,
  reportWhenViewed as r,
  useFeatureStatus as u,
  watchFeatureStatus as w
};
