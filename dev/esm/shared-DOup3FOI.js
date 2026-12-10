import { l as logger, k as isAnalyticsAdapterReady } from "./shared-Df5AmVt-.js";
import { r as resolveAnalyticsAdapter } from "./shared-CRPZXXYa.js";
import { c as createPurchaseLedger, e as isPurchaseEventName, p as parseEntry, S as SDK_ORIGIN_MARKER } from "./shared-GAaWn5Ks.js";
const EVENT_PARAMS = [
  "currency",
  "value",
  "transaction_id",
  "tax",
  "shipping",
  "coupon",
  "payment_type",
  "shipping_tier",
  "affiliation",
  "search_term",
  "item_list_id",
  "item_list_name",
  "creative_name",
  "creative_slot",
  "promotion_id",
  "promotion_name"
];
const ITEM_PARAMS = [
  "item_id",
  "item_name",
  "affiliation",
  "coupon",
  "discount",
  "index",
  "item_brand",
  "item_category",
  "item_category2",
  "item_category3",
  "item_category4",
  "item_category5",
  "item_list_id",
  "item_list_name",
  "item_variant",
  "location_id",
  "price",
  "quantity",
  "creative_name",
  "creative_slot",
  "promotion_id",
  "promotion_name"
];
const MAX_ITEMS = 200;
function isObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function isScalar(value) {
  return typeof value === "string" || typeof value === "boolean" || typeof value === "number" && Number.isFinite(value);
}
function pick(source, allowed) {
  const out = {};
  for (const key of allowed) {
    if (isScalar(source[key])) out[key] = source[key];
  }
  return out;
}
function pickItems(value) {
  if (!Array.isArray(value)) return null;
  return value.slice(0, MAX_ITEMS).filter(isObject).map((item) => pick(item, ITEM_PARAMS));
}
function pickLevel(source) {
  const out = pick(source, EVENT_PARAMS);
  const items = pickItems(source["items"]);
  if (items) out["items"] = items;
  return out;
}
function ecommerceProperties(payload) {
  const out = pickLevel(payload);
  const nested = isObject(payload["ecommerce"]) ? pickLevel(payload["ecommerce"]) : {};
  if (Object.keys(nested).length) out["ecommerce"] = nested;
  return out;
}
const MAX_ARRAY_ITEMS = 1e3;
function readDataLayer() {
  try {
    const dataLayer = window["dataLayer"];
    return Array.isArray(dataLayer) ? dataLayer : null;
  } catch {
    return null;
  }
}
let warnedTruncated = false;
function _resetSnapshotWarning() {
  warnedTruncated = false;
}
function snapshot(dataLayer) {
  const length = readLength(dataLayer);
  const start = Math.max(0, length - MAX_ARRAY_ITEMS);
  if (start > 0) warnTruncatedOnce(start);
  const items = [];
  for (let i = start; i < length; i++) items.push(readIndex(dataLayer, i));
  return items;
}
function readLength(dataLayer) {
  try {
    const raw = Number(dataLayer.length);
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}
function warnTruncatedOnce(skipped) {
  if (warnedTruncated) return;
  warnedTruncated = true;
  logger.warn(`window.dataLayer holds more than ${MAX_ARRAY_ITEMS} entries; ecommerce analytics reads the newest ${MAX_ARRAY_ITEMS} (${skipped} older skipped this tick).`);
}
function readIndex(dataLayer, i) {
  try {
    return dataLayer[i];
  } catch {
    return void 0;
  }
}
const DEFAULT_ECOMMERCE_EVENT_MAP = Object.freeze({
  purchase: "eCommerce Purchase",
  add_to_cart: "eCommerce Add To Cart",
  remove_from_cart: "eCommerce Remove From Cart",
  begin_checkout: "eCommerce Begin Checkout",
  view_item: "eCommerce View Item",
  view_item_list: "eCommerce View Item List",
  view_cart: "eCommerce View Cart",
  search: "eCommerce Search",
  add_to_wishlist: "eCommerce Add To Wishlist"
});
const DEFAULT_POLL_INTERVAL_MS = 1e3;
const DEFAULT_DEDUPE_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
const MAX_TRACKED_PURCHASES = 50;
const MAX_FORWARDS_PER_TICK = 50;
const PURCHASE_DEDUPE_STORAGE_KEY = "omniguide_ecom_purchases";
const NOT_A_PURCHASE = { forward: true, txId: null };
const SHARED_STATE_KEY = "__omniguideEcommerceForwarder__";
function state() {
  const container = globalThis;
  return container[SHARED_STATE_KEY] ?? (container[SHARED_STATE_KEY] = {
    forwarded: /* @__PURE__ */ new WeakSet(),
    pollTimer: null,
    runningWebsiteId: "",
    ledgers: /* @__PURE__ */ new Map()
  });
}
function purchaseStorageKey(websiteId) {
  return websiteId ? `${PURCHASE_DEDUPE_STORAGE_KEY}:${websiteId}` : PURCHASE_DEDUPE_STORAGE_KEY;
}
function _resetEcommerceAnalytics() {
  const s = state();
  if (s.pollTimer !== null) clearInterval(s.pollTimer);
  s.pollTimer = null;
  s.runningWebsiteId = "";
  s.forwarded = /* @__PURE__ */ new WeakSet();
  s.ledgers = /* @__PURE__ */ new Map();
  _resetSnapshotWarning();
}
function startEcommerceAnalytics(adapter, config = {}, websiteId = "") {
  if (config.enabled === false || typeof window === "undefined") return () => {
  };
  const s = state();
  if (s.pollTimer !== null) {
    warnAlreadyRunning(websiteId);
    return () => {
    };
  }
  const settings = toSettings(config, websiteId);
  s.runningWebsiteId = websiteId;
  const tick = () => {
    if (isAnalyticsAdapterReady(adapter)) drain(adapter, settings);
  };
  tick();
  s.pollTimer = setInterval(tick, config.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS);
  return stopPoller;
}
function stopPoller() {
  const s = state();
  if (s.pollTimer === null) return;
  clearInterval(s.pollTimer);
  s.pollTimer = null;
  s.runningWebsiteId = "";
}
function toSettings(config, websiteId) {
  const eventMap = config.eventMap ?? { ...DEFAULT_ECOMMERCE_EVENT_MAP };
  return { eventMap, purchaseNames: purchaseNamesOf(eventMap), ledger: ledgerFor(websiteId, config) };
}
function purchaseNamesOf(eventMap) {
  const names = Object.entries(eventMap).filter(([name, mapped]) => isPurchaseEventName(name) && typeof mapped === "string" && mapped).map(([, mapped]) => mapped);
  return new Set(names);
}
function ledgerFor(websiteId, config) {
  const storageKey = purchaseStorageKey(websiteId);
  const maxAgeMs = config.dedupeTtlMs ?? DEFAULT_DEDUPE_TTL_MS;
  const { ledgers } = state();
  const id = `${storageKey}|${maxAgeMs}`;
  let ledger = ledgers.get(id);
  if (!ledger) {
    ledger = createPurchaseLedger({ storageKey, maxAgeMs, maxTracked: MAX_TRACKED_PURCHASES });
    ledgers.set(id, ledger);
  }
  return ledger;
}
function warnAlreadyRunning(websiteId) {
  const { runningWebsiteId } = state();
  if (websiteId === runningWebsiteId) return;
  logger.warn(
    `ecommerce analytics is already running for "${runningWebsiteId}"; events for "${websiteId}" will not be forwarded. One page forwards for one website.`
  );
}
function drain(adapter, settings) {
  const dataLayer = readDataLayer();
  if (!dataLayer) return;
  const { forwarded } = state();
  let budget = MAX_FORWARDS_PER_TICK;
  for (const entry of snapshot(dataLayer)) {
    if (budget <= 0) return;
    if (!entry || typeof entry !== "object" || forwarded.has(entry)) continue;
    forwarded.add(entry);
    if (consider(entry, adapter, settings)) budget--;
  }
}
function consider(entry, adapter, settings) {
  try {
    const parsed = parseEntry(entry);
    const mapped = parsed && mappedName(parsed.name, settings);
    if (!parsed || !mapped) return false;
    const claim = isPurchase(parsed, mapped, settings) ? settings.ledger.screen(parsed) : NOT_A_PURCHASE;
    if (!claim.forward) return false;
    if (forward(adapter, mapped, parsed) && claim.txId) settings.ledger.record(claim.txId);
    return true;
  } catch (error) {
    logger.warn("could not forward an ecommerce event:", error);
    return false;
  }
}
function mappedName(name, settings) {
  if (!Object.prototype.hasOwnProperty.call(settings.eventMap, name)) return null;
  const mapped = settings.eventMap[name];
  return typeof mapped === "string" && mapped ? mapped : null;
}
function isPurchase(parsed, mapped, settings) {
  return isPurchaseEventName(parsed.name) || settings.purchaseNames.has(mapped);
}
function forward(adapter, mapped, parsed) {
  try {
    const delivered = adapter.track(mapped, { ...ecommerceProperties(parsed.payload), [SDK_ORIGIN_MARKER]: true });
    return delivered !== false;
  } catch (error) {
    logger.warn("the analytics adapter threw while forwarding an ecommerce event:", error);
    return false;
  }
}
function startEcommerceAnalyticsIfConfigured(config) {
  if (!config.ecommerceAnalytics || !config.websiteId) return;
  try {
    const adapter = resolveAnalyticsAdapter(config);
    if (!adapter) {
      logger.warn("ecommerceAnalytics is set but no analytics adapter is: set `analytics: { posthog: true }` or `analyticsAdapter`.");
      return;
    }
    startEcommerceAnalytics(adapter, config.ecommerceAnalytics, config.websiteId);
  } catch (error) {
    logger.error("could not start the ecommerce analytics forwarder:", error);
  }
}
export {
  DEFAULT_ECOMMERCE_EVENT_MAP,
  PURCHASE_DEDUPE_STORAGE_KEY,
  _resetEcommerceAnalytics,
  purchaseStorageKey,
  startEcommerceAnalytics,
  startEcommerceAnalyticsIfConfigured
};
