import { c as createScopedLogger } from "./shared-Df5AmVt-.js";
const SAFE_PROTOCOLS = ["http:", "https:"];
function defaultBase() {
  return typeof window !== "undefined" && window.location ? window.location.origin : void 0;
}
function sanitizeUrl(raw) {
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.origin + url.pathname;
  } catch {
    return raw;
  }
}
function isSafeNavigationUrl(url, base = defaultBase()) {
  if (!url || typeof url !== "string") return false;
  try {
    const resolved = url.startsWith("http://") || url.startsWith("https://") ? new URL(url) : new URL(url, base);
    return SAFE_PROTOCOLS.includes(resolved.protocol);
  } catch {
    return false;
  }
}
function safeHref(url, base = defaultBase()) {
  if (!url) return void 0;
  return isSafeNavigationUrl(url, base) ? url : void 0;
}
const log$2 = createScopedLogger("EventRegistry");
let instance = null;
let consentInstance = null;
const registrationListeners = /* @__PURE__ */ new Set();
function registerEventService(service) {
  instance = service;
  if (!service) return;
  for (const listener of [...registrationListeners]) {
    try {
      listener(service);
    } catch (error) {
      log$2.error("An EventService registration listener threw:", error);
    }
  }
}
function onEventServiceRegistered(listener) {
  registrationListeners.add(listener);
  return () => {
    registrationListeners.delete(listener);
  };
}
function getEventService() {
  return instance;
}
function trackEvent(eventName, data = {}) {
  if (!instance) return;
  instance.track(eventName, data);
}
function updateEventContext(updates) {
  if (!instance) return;
  instance.updateContext(updates);
}
function registerConsentService(service) {
  consentInstance = service;
}
function getConsentService() {
  return consentInstance;
}
function getConsentState() {
  if (!consentInstance) return null;
  return consentInstance.getState();
}
const log$1 = createScopedLogger("PurchaseLedger");
const PURCHASE_EVENTS = /* @__PURE__ */ new Set(["purchase", "dl_purchase"]);
function isPurchaseEventName(name) {
  return PURCHASE_EVENTS.has(name.toLowerCase());
}
const TRANSACTION_ID_PATHS = [
  ["ecommerce", "transaction_id"],
  ["ecommerce", "purchase", "actionField", "id"],
  ["ecommerce", "order_id"],
  ["transaction_id"],
  ["transactionId"],
  ["order_id"],
  ["orderId"]
];
const PURCHASE_CONTENT_PATHS = [
  ["value"],
  ["ecommerce", "value"],
  ["ecommerce", "purchase", "actionField", "revenue"],
  ["items"],
  ["ecommerce", "items"],
  ["ecommerce", "purchase", "products"]
];
function readPath(payload, path) {
  let cursor = payload;
  for (const key of path) {
    if (!cursor || typeof cursor !== "object") return void 0;
    try {
      cursor = cursor[key];
    } catch {
      return void 0;
    }
  }
  return cursor;
}
function transactionIdOf(payload) {
  for (const path of TRANSACTION_ID_PATHS) {
    const value = readPath(payload, path);
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}
function purchaseHasContent(payload) {
  return PURCHASE_CONTENT_PATHS.some((path) => {
    const value = readPath(payload, path);
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "number") return Number.isFinite(value);
    if (typeof value === "string") return value.trim().length > 0;
    return false;
  });
}
function purchaseStore() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
function createPurchaseLedger(options) {
  let counted = /* @__PURE__ */ new Map();
  const cutoff = () => Date.now() - options.maxAgeMs;
  function load() {
    const store = purchaseStore();
    if (!store) return null;
    try {
      const stored = store.getItem(options.storageKey);
      const fresh = /* @__PURE__ */ Object.create(null);
      if (!stored) return fresh;
      const parsed = JSON.parse(stored);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      for (const [id, at] of Object.entries(parsed)) {
        if (typeof at === "number" && at > cutoff()) fresh[id] = at;
      }
      return fresh;
    } catch (error) {
      log$1.warn("Could not read the sent-purchase record:", error);
      return null;
    }
  }
  function alreadyCounted(txId) {
    const countedAt = counted.get(txId);
    if (countedAt !== void 0 && countedAt > cutoff()) return true;
    const record2 = load();
    return record2 !== null && Object.prototype.hasOwnProperty.call(record2, txId);
  }
  function persist(txId) {
    const store = purchaseStore();
    const record2 = load();
    if (!store || record2 === null) return;
    record2[txId] = Date.now();
    const newestFirst = Object.entries(record2).sort(([, a], [, b]) => b - a).slice(0, options.maxTracked);
    try {
      store.setItem(options.storageKey, JSON.stringify(Object.fromEntries(newestFirst)));
    } catch (error) {
      log$1.warn("Could not persist the sent-purchase record:", error);
    }
  }
  function record(txId) {
    for (const [id, at] of counted) {
      if (at <= cutoff()) counted.delete(id);
    }
    counted.set(txId, Date.now());
    persist(txId);
  }
  function screen(entry) {
    const txId = transactionIdOf(entry.payload);
    if (!txId) return screenWithoutId(entry);
    if (alreadyCounted(txId)) {
      log$1.debug(`Order ${txId} was already sent; skipping this ${entry.name}`);
      return { forward: false, txId: null };
    }
    return { forward: true, txId };
  }
  function reset() {
    var _a;
    counted = /* @__PURE__ */ new Map();
    try {
      (_a = purchaseStore()) == null ? void 0 : _a.removeItem(options.storageKey);
    } catch {
    }
  }
  return { screen, record, reset };
}
function screenWithoutId(entry) {
  if (!entry.lossy && !purchaseHasContent(entry.payload)) {
    log$1.warn(`Refusing an empty ${entry.name} entry: no transaction id, value or items`);
    return { forward: false, txId: null };
  }
  if (entry.lossy) {
    log$1.warn(`Sending a ${entry.name} whose payload could not be fully read; it looks empty but may not be.`);
  }
  log$1.warn(`Sending a ${entry.name} with no recognised transaction id; it cannot be de-duplicated.`);
  return { forward: true, txId: null };
}
const log = createScopedLogger("DataLayerBridge");
const POLL_INTERVAL_MS = 1e3;
const SOURCES = {
  elevar: { key: "ElevarDataLayer" },
  // The filter is the GTM source's, not the bridge's: an Elevar store that
  // ever names an event `gtm.something` must still be forwarded.
  gtm: { key: "dataLayer", skip: (name) => name.startsWith("gtm.") }
};
let forwarded = /* @__PURE__ */ new WeakSet();
const MAX_FORWARDS_PER_TICK = 50;
const MAX_ARRAY_ITEMS = 1e3;
let pageViewSent = false;
let refCount = 0;
let intervalId = null;
let stopLifecycleListeners = null;
let activeConfig = null;
const MAX_IDLE_TICKS = 60;
let idleTicks = 0;
let awaitingRegistration = null;
const ENVELOPE_KEYS = ["event", "timestamp", "message_id", "conversation_id", "experiment_arm"];
const SDK_ORIGIN_MARKER = "omniguide_sdk";
const BLOCKED_EVENTS = /* @__PURE__ */ new Set(["dl_user_data"]);
const BLOCKED_KEYS = ["user_properties", "customer", "user_data"];
const DROPPED_KEYS = [...ENVELOPE_KEYS, ...BLOCKED_KEYS, SDK_ORIGIN_MARKER];
function stripDroppedKeys(payload, report, ancestors = /* @__PURE__ */ new Set()) {
  return stripValue(payload, ancestors, report, {
    left: MAX_WALK_NODES,
    depth: 0,
    warned: false
  });
}
const OPAQUE = [Date, RegExp, Map, Set, WeakMap, WeakSet];
const MAX_WALK_NODES = 5e3;
const MAX_WALK_DEPTH = 12;
function isHostObject(value) {
  try {
    const node = value;
    if (typeof node.nodeType === "number" && typeof node.nodeName === "string") return true;
  } catch {
  }
  try {
    if (typeof Node !== "undefined" && value instanceof Node) return true;
  } catch {
  }
  try {
    if (typeof Window !== "undefined" && value instanceof Window) return true;
  } catch {
  }
  return false;
}
function stripValue(value, ancestors, report, walk) {
  if (!value || typeof value !== "object") return value;
  if (OPAQUE.some((ctor) => value instanceof ctor)) return value;
  if (isHostObject(value)) return void 0;
  if (ancestors.has(value)) return void 0;
  if (walk.depth >= MAX_WALK_DEPTH || walk.left <= 0) {
    report.lossy = true;
    if (!walk.warned) {
      walk.warned = true;
      const bound = walk.depth >= MAX_WALK_DEPTH ? `nesting deeper than ${MAX_WALK_DEPTH}` : `more than ${MAX_WALK_NODES} objects and arrays`;
      log.warn(`dataLayer entry: payload has ${bound}; forwarding it truncated.`);
    }
    return void 0;
  }
  walk.left--;
  ancestors.add(value);
  walk.depth++;
  try {
    if (Array.isArray(value)) {
      const items = [];
      let length = 0;
      try {
        const raw = Number(value.length);
        if (!Number.isFinite(raw) || raw < 0) {
          throw new RangeError(`unusable array length: ${String(value.length)}`);
        }
        const wanted = Math.floor(raw);
        length = Math.min(wanted, MAX_ARRAY_ITEMS);
        if (length < wanted) {
          report.lossy = true;
          log.warn(`dataLayer entry: array reports ${wanted} items; walking the first ${MAX_ARRAY_ITEMS}.`);
        }
      } catch (error) {
        report.lossy = true;
        log.warn("dataLayer entry: array length could not be read; forwarding without it:", error);
        return items;
      }
      for (let i = 0; i < length; i++) {
        if (walk.left <= 0) {
          report.lossy = true;
          break;
        }
        try {
          items.push(stripValue(value[i], ancestors, report, walk));
        } catch (error) {
          report.lossy = true;
          log.warn(`dataLayer entry: index ${i} could not be read; forwarding without it:`, error);
          items.push(void 0);
        }
      }
      return items;
    }
    const out = {};
    let keys;
    try {
      keys = Object.keys(value);
    } catch (error) {
      report.lossy = true;
      log.warn("dataLayer entry: its keys could not be listed; forwarding with an empty payload:", error);
      return out;
    }
    for (const key of keys) {
      if (DROPPED_KEYS.includes(key)) continue;
      try {
        out[key] = stripValue(value[key], ancestors, report, walk);
      } catch (error) {
        report.lossy = true;
        log.warn(`dataLayer entry: key "${key}" could not be read; forwarding without it:`, error);
      }
    }
    return out;
  } finally {
    ancestors.delete(value);
    walk.depth--;
  }
}
function safeRead(source, key, report) {
  try {
    return source[key];
  } catch (error) {
    report.lossy = true;
    log.warn(`dataLayer entry: key "${key}" could not be read:`, error);
    return void 0;
  }
}
function safeStrip(source, report) {
  try {
    return stripDroppedKeys(source, report);
  } catch (error) {
    report.lossy = true;
    log.warn("dataLayer entry: its payload could not be walked; forwarding with an empty payload:", error);
    return {};
  }
}
function parseEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const e = entry;
  const report = { lossy: false };
  if (safeRead(e, SDK_ORIGIN_MARKER, report)) return null;
  const named = safeRead(e, "event", report);
  if (typeof named === "string" && named) {
    if (BLOCKED_EVENTS.has(named)) return null;
    return { name: named, payload: safeStrip(e, report), lossy: report.lossy };
  }
  const gtagVerb = safeRead(e, "0", report);
  const gtagName = safeRead(e, "1", report);
  if (gtagVerb === "event" && typeof gtagName === "string" && gtagName) {
    if (BLOCKED_EVENTS.has(gtagName)) return null;
    const params = safeRead(e, "2", report);
    if (params && typeof params === "object" && safeRead(params, SDK_ORIGIN_MARKER, report)) return null;
    const payload = params && typeof params === "object" ? safeStrip(params, report) : {};
    return { name: gtagName, payload, lossy: report.lossy };
  }
  return null;
}
function detachPayload(payload) {
  try {
    return structuredClone(payload);
  } catch (error) {
    log.warn("structuredClone failed; forwarding the vendor object by reference:", error);
    return payload;
  }
}
function readArray(key) {
  const value = window[key];
  return Array.isArray(value) ? value : [];
}
function activeSources() {
  const specs = [];
  if (activeConfig == null ? void 0 : activeConfig.elevar) specs.push(SOURCES.elevar);
  if (activeConfig == null ? void 0 : activeConfig.gtm) specs.push(SOURCES.gtm);
  return specs;
}
function emitPageViewOnce(service) {
  if (!(activeConfig == null ? void 0 : activeConfig.pageView) || pageViewSent) return;
  try {
    service.track("page_view", {
      // Sanitised like every other analytics URL in the SDK: a shopper can
      // land on a path carrying a reset token or a session id in the query,
      // and page_location would otherwise ship it verbatim.
      page_location: sanitizeUrl(window.location.href),
      page_path: window.location.pathname,
      page_title: document.title
    });
    pageViewSent = true;
  } catch (error) {
    log.error("page_view could not be forwarded; continuing with sources:", error);
  }
}
const PURCHASE_MAX_TRACKED = 50;
const purchases = createPurchaseLedger({
  storageKey: "omniguide_purchases_seen",
  maxAgeMs: 24 * 60 * 60 * 1e3,
  maxTracked: PURCHASE_MAX_TRACKED
});
function screenPurchase(parsed) {
  if (!isPurchaseEventName(parsed.name)) return { forward: true, txId: null };
  return purchases.screen(parsed);
}
const DEDUPE_WINDOW_MS = POLL_INTERVAL_MS;
const DEDUPE_MAX_TRACKED = 50;
let recentEvents = /* @__PURE__ */ new Map();
function foldEventName(name) {
  const lower = name.toLowerCase();
  return lower.replace(/[^\p{L}\p{N}]+/gu, "") || lower;
}
const PER_PUSH_KEYS = /* @__PURE__ */ new Set(["event_id", "eventId", "eventCallback", "eventTimeout"]);
function isPerPushNoise(key) {
  return key.startsWith("gtm.") || PER_PUSH_KEYS.has(key);
}
function stableStringify(value) {
  if (typeof value === "function" || typeof value === "symbol") {
    throw new TypeError("a function or symbol value is not keyable");
  }
  if (!value || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (OPAQUE.some((ctor) => value instanceof ctor)) throw new TypeError("opaque value is not keyable");
  if (Array.isArray(value)) return `[${Array.from(value, stableStringify).join(",")}]`;
  const entries = Object.entries(value).filter(([key, child]) => child !== void 0 && !isPerPushNoise(key)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}
function dedupeKeyOf(parsed) {
  try {
    return `${foldEventName(parsed.name)}\0${stableStringify(parsed.payload)}`;
  } catch (error) {
    log.warn(`Forwarding ${parsed.name} unguarded; its payload could not be keyed:`, error);
    return null;
  }
}
function isOpen(occurrence, now) {
  return occurrence.at <= now && now - occurrence.at <= DEDUPE_WINDOW_MS;
}
function openOccurrences(key) {
  const held = recentEvents.get(key);
  if (!held) return [];
  const now = Date.now();
  const open = held.filter((occurrence) => isOpen(occurrence, now));
  if (open.length) recentEvents.set(key, open);
  else recentEvents.delete(key);
  return open;
}
function isAliasOfForwarded(key, name) {
  const waiting = openOccurrences(key).find((occurrence) => !occurrence.names.has(name));
  if (!waiting) return false;
  waiting.names.add(name);
  return true;
}
function markRecentlyForwarded(key, name) {
  const now = Date.now();
  for (const [seen, held] of recentEvents) {
    if (!held.some((occurrence) => isOpen(occurrence, now))) recentEvents.delete(seen);
  }
  const open = openOccurrences(key);
  open.push({ at: now, names: /* @__PURE__ */ new Set([name]) });
  recentEvents.delete(key);
  while (recentEvents.size >= DEDUPE_MAX_TRACKED) {
    const oldest = recentEvents.keys().next().value;
    if (oldest === void 0) break;
    recentEvents.delete(oldest);
  }
  recentEvents.set(key, open.slice(-10));
}
function screenEntry(parsed) {
  const order = screenPurchase(parsed);
  if (!order.forward) return { ...order, dedupeKey: null };
  if (parsed.lossy) {
    log.warn(
      `Forwarding ${parsed.name} without de-duplication: part of the entry could not be read, so it cannot be compared to another.`
    );
    return { ...order, dedupeKey: null };
  }
  const dedupeKey = dedupeKeyOf(parsed);
  if (dedupeKey !== null && isAliasOfForwarded(dedupeKey, parsed.name)) {
    log.debug(`Skipping ${parsed.name}: another spelling of it was just forwarded`);
    return { forward: false, txId: null, dedupeKey: null };
  }
  return { ...order, dedupeKey };
}
function drainSource(spec, service, budget) {
  var _a;
  let left = budget;
  for (const entry of readArray(spec.key)) {
    if (left <= 0) return 0;
    if (!entry || typeof entry !== "object") continue;
    if (forwarded.has(entry)) continue;
    forwarded.add(entry);
    try {
      const parsed = parseEntry(entry);
      if (!parsed) continue;
      if ((_a = spec.skip) == null ? void 0 : _a.call(spec, parsed.name)) continue;
      const claim = screenEntry(parsed);
      if (!claim.forward) continue;
      left--;
      service.track(parsed.name, detachPayload(parsed.payload));
      if (claim.txId) purchases.record(claim.txId);
      if (claim.dedupeKey) markRecentlyForwarded(claim.dedupeKey, parsed.name);
    } catch (error) {
      log.error(`Skipping unforwardable entry on ${spec.key}:`, error);
    }
  }
  return left;
}
function drain(unbounded = false) {
  const service = getEventService();
  if (!service) return;
  emitPageViewOnce(service);
  let budget = unbounded ? Number.POSITIVE_INFINITY : MAX_FORWARDS_PER_TICK;
  for (const spec of activeSources()) {
    budget = drainSource(spec, service, budget);
    if (budget <= 0) return;
  }
}
function tick(unbounded = false) {
  try {
    drain(unbounded);
  } catch (error) {
    log.error("Drain failed:", error);
  }
  if (getEventService()) {
    idleTicks = 0;
    return;
  }
  if (++idleTicks >= MAX_IDLE_TICKS) standDown();
}
function standDown() {
  clearPolling();
  log.debug(`No EventService after ${MAX_IDLE_TICKS} ticks; polling paused until one registers.`);
  awaitingRegistration ?? (awaitingRegistration = onEventServiceRegistered(() => {
    startPolling();
  }));
}
function startPolling() {
  idleTicks = 0;
  if (intervalId !== null || refCount <= 0) return;
  stopLifecycleListeners = listenForPageEnd();
  intervalId = window.setInterval(tick, POLL_INTERVAL_MS);
  tick();
}
function finalDrain() {
  tick(true);
  beaconFinalDrain();
}
function listenForPageEnd() {
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") finalDrain();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", finalDrain);
  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", finalDrain);
  };
}
function beaconFinalDrain() {
  const service = getEventService();
  if (!service) return;
  try {
    service.sendBeacon();
  } catch (error) {
    log.error("Could not beacon the final drain:", error);
  }
}
function clearPolling() {
  if (intervalId !== null) window.clearInterval(intervalId);
  if (stopLifecycleListeners) stopLifecycleListeners();
  intervalId = null;
  stopLifecycleListeners = null;
}
function stopPolling() {
  clearPolling();
  if (awaitingRegistration) awaitingRegistration();
  awaitingRegistration = null;
  idleTicks = 0;
  activeConfig = null;
}
function isDataLayerBridgeEnabled(config) {
  return Boolean(config && (config.elevar || config.gtm || config.pageView));
}
function startDataLayerBridge(config) {
  if (typeof window === "undefined") return () => {
  };
  if (!isDataLayerBridgeEnabled(config)) return () => {
  };
  activeConfig ?? (activeConfig = config);
  refCount++;
  startPolling();
  let detached = false;
  return () => {
    if (detached) return;
    detached = true;
    refCount--;
    if (refCount <= 0) {
      refCount = 0;
      stopPolling();
    }
  };
}
export {
  SDK_ORIGIN_MARKER as S,
  sanitizeUrl as a,
  getConsentState as b,
  createPurchaseLedger as c,
  getEventService as d,
  isPurchaseEventName as e,
  isSafeNavigationUrl as f,
  getConsentService as g,
  registerEventService as h,
  isDataLayerBridgeEnabled as i,
  startDataLayerBridge as j,
  parseEntry as p,
  registerConsentService as r,
  safeHref as s,
  trackEvent as t,
  updateEventContext as u
};
