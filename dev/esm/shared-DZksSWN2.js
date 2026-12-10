import React, { Component, useSyncExternalStore, useEffect, memo, useRef, useMemo, useState, useId, useLayoutEffect, useContext, createContext, useCallback } from "react";
import { g as getConsentService, s as safeHref, a as sanitizeUrl, S as SDK_ORIGIN_MARKER } from "./shared-GAaWn5Ks.js";
import { n as nativeFetch, c as createScopedLogger, o as getPreviewApiUrl, l as logger, q as formatPrice, t as dropsCents, u as subscribeI18n, v as getI18nSnapshot, w as toPriceNumber, x as subscribePriceOverrides, y as watchPrice, z as savePercent, B as getPriceState, C as localizedList, E as clearPreviewApiUrl, L as LocalStorageAdapter, b as localeMemory, G as setWholePrices, H as setCurrentPageSuffix, D as DEFAULT_STORAGE_KEYS, I as isPreviewMode, J as stageUiI18n, K as applyUiI18n, M as stagePriceOverrides, N as configurePriceOverrides, O as publishPriceOverrides, P as addPageUrlSuffix, F as FLOW_STATES, a as getCurrentPage, Q as ERROR_MESSAGES, j as checkAnalyticsAdapter, m as reportAnalyticsAdapterThrew, R as getApiBaseUrl, S as productFitOverride, T as resolveProductSku } from "./shared-Df5AmVt-.js";
import { p as shownSku, q as createPlatformAdapter, u as bigCommerceSearchPage, B as BIGCOMMERCE_HYDRATION_SOURCE, v as formatPriceParts, w as resolvePriceFormat, k as translate, x as translateWithProp, y as capturePageContext, z as platformRegistry, A as ensurePageEventService, C as createFeedbackAPI, D as getSessionId, N as NullPlatformAdapter, m as markdownOf, E as onFactsCleared, h as heldGear, F as notifyFactsCleared, G as normalizeRecommendedProducts, c as normalizeQuestions, e as emitRecommendations, T as TYPEAHEAD_MAX_FILTERS, H as quotesRange, I as displayPriceRange, J as TYPEAHEAD_SECTION_ORDER, K as fetchTypeaheadSearch, L as isRankingDebug, M as fetchTypeaheadNewArrivals, O as TYPEAHEAD_MIN_QUERY_LENGTH, P as extractSkusFromMarkdown, Q as createResponseTimer, s as setSessionId, S as answerChoiceFrom, U as ChatStream, V as resolveHydrationSource, g as getConversationId, W as getSessionStart, X as filterEmptyContent, Y as filterRedundantContent, Z as setConversationId, t as transformSummary, r as resolveSearchPage } from "./shared-Cs94q6nX.js";
import { e as en } from "./shared-D3SoCkhe.js";
import { jsxs, Fragment, jsx } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { r as resolveAnalyticsAdapter } from "./shared-CRPZXXYa.js";
const log$c = createScopedLogger("directGraphQL");
const PRODUCT_BATCH_SIZE = 20;
const CATEGORY_BATCH_SIZE = 8;
const PRODUCT_FRAGMENT = `
  fragment ProductFields on Product {
    entityId
    sku
    name
    path
    defaultImage {
      url640wide: url(width: 640)
      altText
    }
    prices {
      price { value }
      retailPrice { value }
    }
    brand {
      name
    }
  }
`;
const CATEGORY_FRAGMENT = `
  fragment CategoryFields on Category {
    entityId
    name
    path
    description
    defaultImage {
      url640wide: url(width: 640)
    }
  }
`;
async function postGraphQL(query, options) {
  var _a;
  const endpoint = options.endpoint ?? "/graphql";
  const token = options.getToken();
  if (!token) {
    log$c.warn("no storefront token; direct GraphQL request skipped");
    return null;
  }
  try {
    const response = await nativeFetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ query })
    });
    if (!response.ok) {
      log$c.warn("direct GraphQL HTTP", response.status, endpoint);
      return null;
    }
    const json = await response.json();
    if ((_a = json.errors) == null ? void 0 : _a.length) {
      log$c.warn("direct GraphQL errors", json.errors.map((e) => e.message));
    }
    return json;
  } catch (error) {
    log$c.warn("direct GraphQL request failed", endpoint, error);
    return null;
  }
}
function escapeGraphQLString(value) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
function buildProductsQuery(skus) {
  const aliases = skus.map((sku, i) => `sku_${i}: product(sku: "${escapeGraphQLString(sku)}") { ...ProductFields }`).join("\n");
  return `query ProductsBySkus { site { ${aliases} } } ${PRODUCT_FRAGMENT}`;
}
function buildCategoriesQuery(ids) {
  const aliases = ids.map((id, i) => `cat_${i}: category(entityId: ${id}) { ...CategoryFields }`).join("\n");
  return `query CategoriesByIds { site { ${aliases} } } ${CATEGORY_FRAGMENT}`;
}
function transformProductNode(node) {
  var _a, _b, _c, _d, _e, _f, _g;
  const path = node.path;
  const priceValue = (_b = (_a = node.prices) == null ? void 0 : _a.price) == null ? void 0 : _b.value;
  const retailValue = (_d = (_c = node.prices) == null ? void 0 : _c.retailPrice) == null ? void 0 : _d.value;
  const price = priceValue !== void 0 || retailValue !== void 0 ? {
    ...priceValue !== void 0 ? { value: priceValue } : {},
    ...retailValue !== void 0 ? { retailPrice: { value: retailValue } } : {}
  } : void 0;
  return {
    entityId: node.entityId,
    sku: node.sku,
    name: node.name,
    path,
    url: path,
    price,
    imageUrl: (_e = node.defaultImage) == null ? void 0 : _e.url640wide,
    imageAlt: (_f = node.defaultImage) == null ? void 0 : _f.altText,
    brand: (_g = node.brand) == null ? void 0 : _g.name
  };
}
function transformCategoryNode(node) {
  var _a;
  return {
    entityId: node.entityId,
    name: node.name,
    path: node.path,
    description: node.description,
    defaultImage: ((_a = node.defaultImage) == null ? void 0 : _a.url640wide) || ""
  };
}
async function fetchProductsDirectGraphQL(skus, options) {
  var _a;
  if (!skus || skus.length === 0) return [];
  const unique = Array.from(new Set(skus));
  const out = [];
  for (let start = 0; start < unique.length; start += PRODUCT_BATCH_SIZE) {
    const batch = unique.slice(start, start + PRODUCT_BATCH_SIZE);
    const query = buildProductsQuery(batch);
    const result = await postGraphQL(query, options);
    const site = ((_a = result == null ? void 0 : result.data) == null ? void 0 : _a.site) ?? {};
    for (let i = 0; i < batch.length; i++) {
      const node = site[`sku_${i}`];
      if (node) out.push(transformProductNode(node));
    }
  }
  return out;
}
async function fetchCategoriesDirectGraphQL(ids, options) {
  var _a;
  if (!ids || ids.length === 0) return [];
  const unique = Array.from(new Set(ids));
  const out = [];
  for (let start = 0; start < unique.length; start += CATEGORY_BATCH_SIZE) {
    const batch = unique.slice(start, start + CATEGORY_BATCH_SIZE);
    const query = buildCategoriesQuery(batch);
    const result = await postGraphQL(query, options);
    const site = ((_a = result == null ? void 0 : result.data) == null ? void 0 : _a.site) ?? {};
    for (let i = 0; i < batch.length; i++) {
      const node = site[`cat_${i}`];
      if (node) out.push(transformCategoryNode(node));
    }
  }
  return out;
}
const log$b = createScopedLogger("bcHydration");
const PRODUCT_HYDRATE_KEYS$1 = [
  "entityId",
  "name",
  "display_name",
  "product_line",
  "sku",
  "path",
  "url",
  "imageUrl",
  "brandId",
  "brand",
  "defaultImage",
  "images"
];
const CATEGORY_HYDRATE_KEYS$1 = [
  "entityId",
  "name",
  "path",
  "url",
  "imageUrl",
  "description"
];
function hydrationEndpoint(path) {
  return `/api/v1${path}`;
}
function productHydrationUrl(config) {
  return config.source.products ? hydrationEndpoint(config.source.products) : null;
}
function categoryHydrationUrl(config) {
  return config.source.categories ? hydrationEndpoint(config.source.categories) : null;
}
function mergeEntityData$1(original, fetched, hydrateKeys) {
  if (!fetched) return original;
  if (!original) return fetched;
  const merged = { ...original };
  for (const key of hydrateKeys) {
    const originalValue = merged[key];
    const fetchedValue = fetched[key];
    const isOriginalEmpty = originalValue === null || originalValue === void 0 || typeof originalValue === "string" && originalValue.trim() === "" || typeof originalValue === "object" && originalValue !== null && Object.keys(originalValue).length === 0;
    if (isOriginalEmpty && fetchedValue !== void 0 && fetchedValue !== null) {
      merged[key] = fetchedValue;
    }
  }
  return merged;
}
const inFlightRequests = /* @__PURE__ */ new Map();
function buildRequestKey(url, websiteId, idKey, entityIds, hasToken, mode) {
  const sortedIds = [...entityIds].map(String).sort().join(",");
  return `${mode}|${url}|${websiteId}|${idKey}|${sortedIds}|${hasToken ? "tok" : "notok"}`;
}
async function fetchDataByIds(config, entityIds, endpoint, idKey, entityKey, directFetcher) {
  var _a;
  if (!entityIds || entityIds.length === 0) return [];
  const direct = config.directGraphQL;
  const useDirect = !!((direct == null ? void 0 : direct.enabled) && directFetcher && config.source.bigCommerceStorefront);
  const proxyUrl = `${config.apiBaseUrl}${endpoint}`;
  const directToken = useDirect ? direct.getToken() ?? null : null;
  const graphqlToken = useDirect ? directToken : ((_a = config.getGraphQLToken) == null ? void 0 : _a.call(config)) ?? null;
  const url = useDirect ? direct.endpoint ?? "/graphql" : proxyUrl;
  const key = buildRequestKey(
    url,
    config.websiteId,
    idKey,
    entityIds,
    !!graphqlToken,
    useDirect ? "direct" : "proxy"
  );
  const existing = inFlightRequests.get(key);
  if (existing) return existing;
  const promise = (async () => {
    if (useDirect) {
      try {
        return await directFetcher(entityIds, {
          endpoint: direct.endpoint,
          getToken: direct.getToken
        });
      } catch (error) {
        log$b.warn("fetchDataByIds: direct request failed", endpoint, error);
        return [];
      }
    }
    try {
      const headers = {
        "Content-Type": "application/json"
      };
      if (graphqlToken) {
        headers["X-Storefront-Token"] = graphqlToken;
      }
      const response = await nativeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          [idKey]: entityIds,
          website_code: config.websiteId,
          graphql_token: graphqlToken
        })
      });
      if (!response.ok) {
        log$b.warn("fetchDataByIds: HTTP", response.status, endpoint);
        return [];
      }
      const data = await response.json();
      return (data == null ? void 0 : data[entityKey]) || [];
    } catch (error) {
      log$b.warn("fetchDataByIds: request failed", endpoint, error);
      return [];
    }
  })();
  const tracked = promise.finally(() => {
    if (inFlightRequests.get(key) === tracked) {
      inFlightRequests.delete(key);
    }
  });
  inFlightRequests.set(key, tracked);
  return tracked;
}
function fillCardFields(merged, original, fetched) {
  const defaultImage = fetched["defaultImage"];
  merged["image_url"] || (merged["image_url"] = fetched["imageUrl"] || (defaultImage == null ? void 0 : defaultImage["url"]));
  if (original["image_url"]) merged["imageUrl"] = original["image_url"];
  merged["url"] || (merged["url"] = fetched["path"]);
  const brand = fetched["brand"];
  const brandName = typeof brand === "object" && brand !== null ? brand["name"] : brand;
  if (!merged["product_line"] && typeof brandName === "string") merged["product_line"] = brandName;
}
function applyBCPrice(merged, fetched) {
  var _a;
  const raw = fetched["price"];
  if (typeof raw !== "object" || raw === null) {
    if (raw !== void 0 && raw !== null) replacePrice(merged, raw);
    return;
  }
  const price = raw;
  if (price.value === void 0 || price.value === null) return;
  replacePrice(merged, price.value);
  merged["retail_price"] = ((_a = price.retailPrice) == null ? void 0 : _a.value) || void 0;
}
function replacePrice(merged, value) {
  merged["price"] = value;
  merged["currency"] = void 0;
}
function applyBCProduct(merged, original, fetched) {
  fillCardFields(merged, original, fetched);
  applyBCPrice(merged, fetched);
  return merged;
}
async function hydrateProducts(config, products) {
  if (!products || products.length === 0) return [];
  const endpoint = productHydrationUrl(config);
  const skusToFetch = products.map(shownSku).filter((sku) => Boolean(sku));
  if (!endpoint || skusToFetch.length === 0) return products;
  const fetchedProducts = await fetchDataByIds(
    config,
    skusToFetch,
    endpoint,
    "skus",
    "products",
    (ids, options) => fetchProductsDirectGraphQL(ids.map(String), options)
  );
  const fetchedMap = /* @__PURE__ */ new Map();
  for (const product of fetchedProducts) {
    if (product.sku) {
      fetchedMap.set(product.sku, product);
    }
  }
  return products.map((original) => {
    const sku = shownSku(original);
    const fetched = sku ? fetchedMap.get(sku) : void 0;
    const merged = mergeEntityData$1(original, fetched ?? null, PRODUCT_HYDRATE_KEYS$1);
    return fetched ? applyBCProduct(merged, original, fetched) : merged;
  });
}
async function hydrateCategories(config, categories) {
  if (!categories || categories.length === 0) return [];
  const endpoint = categoryHydrationUrl(config);
  if (!endpoint) return categories;
  const categoryIds = categories.map((c) => parseInt(String(c["id"] || c["entityId"]), 10)).filter(Boolean);
  if (categoryIds.length === 0) return [];
  const fetchedCategories = await fetchDataByIds(
    config,
    categoryIds,
    endpoint,
    "category_ids",
    "categories",
    (ids, options) => fetchCategoriesDirectGraphQL(
      ids.map((id) => typeof id === "number" ? id : parseInt(String(id), 10)),
      options
    )
  );
  const fetchedMap = /* @__PURE__ */ new Map();
  for (const category of fetchedCategories) {
    if (category.entityId) {
      fetchedMap.set(category.entityId, category);
    }
  }
  return categories.map((original) => {
    const id = parseInt(String(original["id"] || original["entityId"]), 10);
    const fetched = id ? fetchedMap.get(id) : void 0;
    return mergeEntityData$1(original, fetched ?? null, CATEGORY_HYDRATE_KEYS$1);
  });
}
async function hydrateAlternativeProduct(config, alternative) {
  if (!alternative) return null;
  try {
    const hydrated = await hydrateProducts(config, [alternative]);
    return hydrated[0] || alternative;
  } catch {
    return alternative;
  }
}
async function hydrateCurrentProduct(config, currentProduct) {
  if (!currentProduct) return null;
  try {
    const hydrated = await hydrateProducts(config, [currentProduct]);
    return hydrated[0] || currentProduct;
  } catch {
    return currentProduct;
  }
}
const BOOTSTRAP_CALL = /stencilBootstrap\s*\(\s*(['"])(?:\\.|(?!\1)[^\\])*\1\s*,\s*/y;
const BOOTSTRAP_NAME = "stencilBootstrap";
const TOKEN_PATTERNS = [
  /\\"token\\"\s*:\s*\\"([\w.-]+)\\"/,
  /"token"\s*:\s*"([\w.-]+)"/
];
const JWT_SHAPE = /^[\w-]+\.[\w-]+\.[\w-]+$/;
function contextArgument(text2, from) {
  const opener = text2[from];
  if (opener === '"' || opener === "'") {
    for (let i = from + 1; i < text2.length; i++) {
      if (text2[i] === "\\") {
        i++;
        continue;
      }
      if (text2[i] === opener) return text2.slice(from + 1, i);
    }
    return null;
  }
  if (opener === "{") {
    let depth = 0;
    let quote = null;
    for (let i = from; i < text2.length; i++) {
      const c = text2[i];
      if (c === "\\") {
        i++;
        continue;
      }
      if (quote) {
        if (c === quote) quote = null;
        continue;
      }
      if (c === '"' || c === "'") {
        quote = c;
        continue;
      }
      if (c === "{") depth++;
      else if (c === "}" && --depth === 0) return text2.slice(from, i + 1);
    }
    return null;
  }
  return null;
}
function executableOccurrences(text2) {
  const found = [];
  let quote = null;
  let lineComment = false;
  let blockComment = false;
  for (let i = 0; i < text2.length; i++) {
    const c = text2[i];
    const next = text2[i + 1];
    if (lineComment) {
      if (c === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (c === "*" && next === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === "/" && next === "/") {
      lineComment = true;
      i++;
      continue;
    }
    if (c === "/" && next === "*") {
      blockComment = true;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      continue;
    }
    if (text2.startsWith(BOOTSTRAP_NAME, i)) found.push(i);
  }
  return found;
}
function tokenFromBootstrapCall(text2) {
  var _a;
  for (const at of executableOccurrences(text2)) {
    BOOTSTRAP_CALL.lastIndex = at;
    const call = BOOTSTRAP_CALL.exec(text2);
    if (!call) continue;
    const context = contextArgument(text2, at + call[0].length);
    if (!context) continue;
    for (const pattern of TOKEN_PATTERNS) {
      const token = (_a = context.match(pattern)) == null ? void 0 : _a[1];
      if (token && JWT_SHAPE.test(token)) return token;
    }
  }
  return null;
}
function readStencilContextToken(doc) {
  const target2 = typeof document !== "undefined" ? document : null;
  if (!target2) return null;
  for (const script of Array.from(target2.querySelectorAll("script:not([src])"))) {
    const text2 = script.textContent;
    if (!text2) continue;
    const token = tokenFromBootstrapCall(text2);
    if (token) return token;
  }
  return null;
}
const log$a = createScopedLogger("BigCommerceAdapter");
const PRODUCT_HYDRATE_KEYS = [
  "entityId",
  "name",
  "display_name",
  "product_line",
  "sku",
  "path",
  "url",
  "imageUrl",
  "brandId",
  "brand"
];
const CATEGORY_HYDRATE_KEYS = [
  "entityId",
  "name",
  "path",
  "url",
  "imageUrl",
  "description"
];
function mergeEntityData(original, fetched, hydrateKeys) {
  if (!fetched) return original;
  const merged = { ...original };
  for (const key of hydrateKeys) {
    const originalValue = merged[key];
    const fetchedValue = fetched[key];
    const isOriginalEmpty = originalValue === null || originalValue === void 0 || typeof originalValue === "string" && originalValue.trim() === "" || typeof originalValue === "object" && Object.keys(originalValue).length === 0;
    if (isOriginalEmpty && fetchedValue !== void 0 && fetchedValue !== null) {
      merged[key] = fetchedValue;
    }
  }
  return merged;
}
function bigCommerceHydrationSource(config) {
  return {
    ...BIGCOMMERCE_HYDRATION_SOURCE,
    products: config.productHydrationEndpoint || BIGCOMMERCE_HYDRATION_SOURCE.products,
    categories: config.categoryHydrationEndpoint || BIGCOMMERCE_HYDRATION_SOURCE.categories
  };
}
function createBigCommerceAdapter(config) {
  var _a;
  const source = bigCommerceHydrationSource(config);
  const productEndpoint = hydrationEndpoint(source.products);
  const categoryEndpoint = hydrationEndpoint(source.categories);
  const getEffectiveApiBaseUrl = () => getPreviewApiUrl() ?? config.apiBaseUrl;
  const usable2 = (value) => typeof value === "string" && value.trim() !== "" ? value : null;
  const getStorefrontToken = () => {
    var _a2;
    if (typeof window === "undefined") return null;
    return usable2((_a2 = window.storeConfig) == null ? void 0 : _a2.storefrontToken) ?? readStencilContextToken();
  };
  const getGraphQLToken = () => {
    if (typeof window === "undefined") return null;
    return usable2(window.graphQLToken) ?? getStorefrontToken();
  };
  const directGraphQLOptions = ((_a = config.directGraphQL) == null ? void 0 : _a.enabled) ? {
    endpoint: config.directGraphQL.endpoint,
    getToken: config.directGraphQL.getToken ?? getGraphQLToken
  } : null;
  const adapter = createPlatformAdapter({
    getPlatformName: () => "bigcommerce",
    getHydrationSource: () => source,
    getSearchPage: () => bigCommerceSearchPage,
    isInitialized: () => getStorefrontToken() !== null,
    getCredentials: () => {
      var _a2;
      return {
        storefrontToken: getStorefrontToken(),
        storeHash: typeof window !== "undefined" ? ((_a2 = window.storeConfig) == null ? void 0 : _a2.storeHash) ?? null : null,
        graphQLToken: getGraphQLToken()
      };
    },
    getProductSku: () => {
      var _a2, _b;
      if (config.productSku) return config.productSku;
      if (typeof window === "undefined") return null;
      try {
        return ((_b = (_a2 = window.BCData) == null ? void 0 : _a2.product_attributes) == null ? void 0 : _b.sku) ?? null;
      } catch (e) {
        log$a.warn("Failed to get product SKU from BCData:", e);
        return null;
      }
    },
    hydrateProducts: async (products) => {
      if (!products || products.length === 0) {
        return [];
      }
      const skusToFetch = products.map((p) => p.sku).filter((sku) => !!sku);
      if (skusToFetch.length === 0) {
        return products;
      }
      let fetchedProducts = [];
      if (directGraphQLOptions) {
        try {
          fetchedProducts = await fetchProductsDirectGraphQL(skusToFetch, directGraphQLOptions);
        } catch (error) {
          log$a.error("Direct GraphQL product hydration failed:", error);
          return products;
        }
      } else {
        const graphqlToken = getGraphQLToken();
        try {
          const headers = {
            "Content-Type": "application/json"
          };
          if (graphqlToken) {
            headers["X-Storefront-Token"] = graphqlToken;
          }
          const response = await nativeFetch(`${getEffectiveApiBaseUrl()}${productEndpoint}`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              skus: skusToFetch,
              website_code: config.websiteId,
              graphql_token: graphqlToken
            })
          });
          if (!response.ok) {
            log$a.error("Product hydration failed:", response.status);
            return products;
          }
          const data = await response.json();
          fetchedProducts = (data == null ? void 0 : data.products) ?? [];
        } catch (error) {
          log$a.error("Failed to hydrate products:", error);
          return products;
        }
      }
      const fetchedMap = /* @__PURE__ */ new Map();
      for (const product of fetchedProducts) {
        if (product.sku) {
          fetchedMap.set(product.sku, product);
        }
      }
      return products.map((original) => {
        const fetched = original.sku ? fetchedMap.get(original.sku) : void 0;
        const merged = mergeEntityData(original, fetched, PRODUCT_HYDRATE_KEYS);
        return fetched ? applyBCProduct(merged, original, fetched) : merged;
      });
    },
    hydrateCategories: async (categories) => {
      if (!categories || categories.length === 0) {
        return [];
      }
      const categoryIds = categories.map((c) => {
        const id = c.entityId ?? c.id;
        return typeof id === "string" ? parseInt(id, 10) : id;
      }).filter((id) => !!id && !isNaN(id));
      if (categoryIds.length === 0) {
        return categories;
      }
      let fetchedCategories = [];
      if (directGraphQLOptions) {
        try {
          fetchedCategories = await fetchCategoriesDirectGraphQL(categoryIds, directGraphQLOptions);
        } catch (error) {
          log$a.error("Direct GraphQL category hydration failed:", error);
          return categories;
        }
      } else {
        const graphqlToken = getGraphQLToken();
        try {
          const headers = {
            "Content-Type": "application/json"
          };
          if (graphqlToken) {
            headers["X-Storefront-Token"] = graphqlToken;
          }
          const response = await nativeFetch(`${getEffectiveApiBaseUrl()}${categoryEndpoint}`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              category_ids: categoryIds,
              website_code: config.websiteId,
              graphql_token: graphqlToken
            })
          });
          if (!response.ok) {
            log$a.error("Category hydration failed:", response.status);
            return categories;
          }
          const data = await response.json();
          fetchedCategories = (data == null ? void 0 : data.categories) ?? [];
        } catch (error) {
          log$a.error("Failed to hydrate categories:", error);
          return categories;
        }
      }
      const fetchedMap = /* @__PURE__ */ new Map();
      for (const category of fetchedCategories) {
        if (category.entityId) {
          fetchedMap.set(category.entityId, category);
        }
      }
      return categories.map((original) => {
        const id = original.entityId ?? original.id;
        const numericId = typeof id === "string" ? parseInt(id, 10) : id;
        const fetched = numericId ? fetchedMap.get(numericId) : void 0;
        return mergeEntityData(original, fetched, CATEGORY_HYDRATE_KEYS);
      });
    }
  });
  return adapter;
}
class OmniguideErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    var _a, _b;
    logger.error("Component error:", error, errorInfo);
    (_b = (_a = this.props).onError) == null ? void 0 : _b.call(_a, error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      const { fallback } = this.props;
      const { error } = this.state;
      if (fallback !== void 0) {
        if (typeof fallback === "function") {
          return error ? fallback(error) : null;
        }
        return fallback;
      }
      return null;
    }
    return this.props.children;
  }
}
const log$9 = createScopedLogger("PriceDisplay");
let currencyFallbackWarned = false;
function warnCurrencyFallbackOnce() {
  if (currencyFallbackWarned)
    return;
  currencyFallbackWarned = true;
  log$9.warn("Rendering price without a currency token — backend price omitted `currency` and no consumer fallback was set. Fix preferred: backend team should add `currency` to every price object. Stopgap for single-currency stores: pass `defaultCurrency` to CarouselContainer / `currency` to renderProductList.");
}
function bareDecimal(value, locale) {
  warnCurrencyFallbackOnce();
  const digits = dropsCents(value) ? 0 : 2;
  try {
    const amount = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
    return { leadingCurrency: null, amount, trailingCurrency: null };
  } catch {
    return { leadingCurrency: null, amount: value.toFixed(digits), trailingCurrency: null };
  }
}
function priceParts(value, options = {}) {
  if (!Number.isFinite(value))
    return null;
  const { currency, locale = "en-US", priceFormat } = options;
  if (currency)
    return formatPriceParts(value, currency, locale, resolvePriceFormat(currency, priceFormat));
  if (options.bareDecimal)
    return bareDecimal(value, locale);
  const dollars = formatPrice(value);
  return dollars === null ? null : { leadingCurrency: null, amount: dollars, trailingCurrency: null };
}
function PriceAmount({ value, ...options }) {
  const parts = priceParts(value, options);
  if (!parts)
    return null;
  return jsxs(Fragment, { children: [parts.leadingCurrency !== null ? jsx("span", { className: "omniguide-price__currency", children: parts.leadingCurrency }) : null, jsx("span", { className: "omniguide-price__amount", children: parts.amount }), parts.trailingCurrency !== null ? jsx("span", { className: "omniguide-price__currency", children: parts.trailingCurrency }) : null] });
}
function useUiLocale() {
  return useSyncExternalStore(subscribeI18n, getI18nSnapshot, getI18nSnapshot).locale;
}
function classNames(role, pending2, className) {
  return ["omniguide-price", `omniguide-price--${role}`, pending2 ? "omniguide-price--pending" : "", className ?? ""].filter(Boolean).join(" ");
}
function LoadingLabel() {
  const locale = useUiLocale();
  return jsx("span", { className: "omniguide-price__sr omniguide-sr-only", children: translate("price.loading", void 0, locale) });
}
function PendingAmount({ amount, format, quiet }) {
  return jsxs(Fragment, { children: [quiet ? null : jsx(LoadingLabel, {}), jsx("span", { "aria-hidden": "true", children: jsx(PriceAmount, { value: amount, ...format }) })] });
}
function Price({ value, role, sku, pending: pending2 = false, format, className, quiet = false }) {
  const amount = toPriceNumber(value);
  if (amount === null)
    return null;
  return jsx("span", { className: classNames(role, pending2, className), "data-omniguide-sku": sku || void 0, "data-omniguide-price-role": role, "aria-busy": pending2 || void 0, children: pending2 ? jsx(PendingAmount, { amount, format, quiet }) : jsx(PriceAmount, { value: amount, ...format }) });
}
function StruckPrice({ value, role, label: label2, sku, pending: pending2 = false, format, className }) {
  if (toPriceNumber(value) === null)
    return null;
  const classes = ["omniguide-price-struck", pending2 ? "omniguide-price-struck--pending" : "", className ?? ""].filter(Boolean).join(" ");
  return jsxs("s", { className: classes, "aria-hidden": pending2 || void 0, children: [jsxs("span", { className: "omniguide-price__sr omniguide-sr-only", children: [label2, " "] }), jsx(Price, { value, role, sku, pending: pending2, format, quiet: true })] });
}
function rich(template, parts) {
  return template.split(/(\{\w+\})/g).map((piece, i) => {
    var _a;
    const name = (_a = /^\{(\w+)\}$/.exec(piece)) == null ? void 0 : _a[1];
    const node = name !== void 0 && Object.prototype.hasOwnProperty.call(parts, name) ? parts[name] : piece;
    return React.createElement(React.Fragment, { key: i }, node);
  });
}
function OverriddenPrice(props) {
  const { override, sku, format, currentClassName, wasClassName } = props;
  const locale = useUiLocale();
  const role = override.from ? "min" : "current";
  const price = jsx(Price, { value: override.price, role, sku, format, className: currentClassName });
  return jsxs(Fragment, { children: [override.from ? rich(translate("price.from", void 0, locale), { price }) : price, override.regularPrice !== void 0 ? jsxs(Fragment, { children: [" ", jsx(StruckPrice, { value: override.regularPrice, role: "was", label: translate("price.was", void 0, locale), sku, format, className: wasClassName })] }) : null] });
}
function requestItem(sku, productId, isRange) {
  const item = { sku };
  if (productId !== null && productId !== void 0 && productId !== "")
    item.productId = String(productId);
  if (isRange)
    item.isRange = true;
  return item;
}
function discountPercent(state, catalog) {
  if (state.status === "pending")
    return null;
  if (state.status === "overridden") {
    const { price, regularPrice } = state.override;
    return regularPrice === void 0 ? null : savePercent(regularPrice, price);
  }
  return catalog ? savePercent(catalog.was, catalog.now) : null;
}
function usePriceOverride({ sku, productId, isRange = false }) {
  const snapshot = () => getPriceState(sku);
  const state = useSyncExternalStore(subscribePriceOverrides, snapshot, snapshot);
  useEffect(() => {
    if (!sku)
      return void 0;
    return watchPrice(requestItem(sku, productId, isRange));
  }, [sku, productId, isRange]);
  return state;
}
function PriceRange({ range, sku, pending: pending2 = false, format, className }) {
  const locale = useUiLocale();
  const at = (value, role, cls) => jsx(Price, { value, role, sku, pending: pending2, format, className: cls, quiet: role !== "current" });
  if (range.from === range.to)
    return at(range.from, "current", className);
  const words = rich(translate("price.range", void 0, locale), { from: at(range.from, "min"), to: at(range.to, "max") });
  if (!pending2)
    return jsx(Fragment, { children: words });
  return jsxs(Fragment, { children: [jsx(LoadingLabel, {}), jsx("span", { "aria-hidden": "true", children: words })] });
}
const DARK_TEXT = "#111827";
const LIGHT_TEXT = "#ffffff";
const CROSSOVER = 0.179;
function parseRgb(color) {
  var _a;
  const value = color.trim().toLowerCase();
  const hex = (_a = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)) == null ? void 0 : _a[1];
  if (hex) {
    const digits = hex.length <= 4 ? hex.slice(0, 3).replace(/./g, "$&$&") : hex.slice(0, 6);
    return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(value);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : void 0;
}
const resolved = /* @__PURE__ */ new Map();
function browserColor(color) {
  if (typeof document === "undefined" || !document.body)
    return color;
  let value = resolved.get(color);
  if (value === void 0) {
    const probe = document.createElement("span");
    probe.style.color = color;
    document.body.appendChild(probe);
    value = getComputedStyle(probe).color || color;
    probe.remove();
    resolved.set(color, value);
  }
  return value;
}
function channel(value) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
function flagTextColor(background) {
  const rgb = background ? parseRgb(background) ?? parseRgb(browserColor(background)) : void 0;
  if (!rgb)
    return void 0;
  const luminance = 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  return luminance > CROSSOVER ? DARK_TEXT : LIGHT_TEXT;
}
const STYLE_VARIABLES = {
  background: "--omniguide-flag-default-bg",
  color: "--omniguide-flag-default-fg",
  border: "--omniguide-flag-default-border",
  "border-radius": "--omniguide-flag-default-radius",
  "font-weight": "--omniguide-flag-default-font-weight",
  "font-size": "--omniguide-flag-default-font-size",
  "text-transform": "--omniguide-flag-default-text-transform",
  "letter-spacing": "--omniguide-flag-default-letter-spacing",
  padding: "--omniguide-flag-default-padding"
};
const UNSAFE = /url\(|src\(|image-set\(|image\(|cross-fade\(|element\(|paint\(|expression\(|attr\(|[\\;{}<>"'!&]|\/\*/i;
function usable(property, value) {
  if (typeof value !== "string")
    return void 0;
  const text2 = value.trim();
  if (!text2 || UNSAFE.test(text2))
    return void 0;
  if (typeof CSS !== "undefined" && !CSS.supports(property, text2))
    return void 0;
  return text2;
}
function styleEntries(style) {
  if (!style || typeof style !== "object" || Array.isArray(style))
    return [];
  return Object.entries(style).flatMap(([property, value]) => {
    const text2 = Object.prototype.hasOwnProperty.call(STYLE_VARIABLES, property) ? usable(property, value) : void 0;
    return text2 ? [[property, text2]] : [];
  });
}
function flagLook(flag) {
  const entries2 = new Map(styleEntries(flag == null ? void 0 : flag.style));
  const background = entries2.get("background") ?? usable("color", flag == null ? void 0 : flag.color);
  const solid = background ? usable("color", background) : void 0;
  const text2 = entries2.get("color") ?? (solid ? flagTextColor(solid) : void 0);
  if (background)
    entries2.set("background", background);
  if (text2)
    entries2.set("color", text2);
  if (entries2.size === 0)
    return { style: void 0, filled: false };
  const style = Object.fromEntries([...entries2].map(([p, v]) => [STYLE_VARIABLES[p], v]));
  return { style, filled: Boolean(solid) };
}
function flagClassName(key, filled) {
  const typeSlug = (typeof key === "string" ? key : "").toLowerCase().replace(/[_\s]+/g, "-").replace(/^recommended$/, "top-pick").replace(/^runnerup$/, "runner-up");
  return [
    "omniguide-product-tile__flag",
    typeSlug && `omniguide-product-tile__flag--${typeSlug}`,
    filled && "omniguide-product-tile__flag--has-color"
  ].filter(Boolean).join(" ");
}
function FlagChip({ flag }) {
  const look = flagLook(flag);
  return jsxs("li", { className: flagClassName(flag == null ? void 0 : flag.key, look.filled), style: look.style, children: [(flag == null ? void 0 : flag.icon_url) ? jsx("img", { className: "omniguide-product-tile__flag-icon", src: flag.icon_url, alt: "", "aria-hidden": "true", loading: "lazy", decoding: "async" }) : null, jsx("span", { className: "omniguide-product-tile__flag-label", children: (flag == null ? void 0 : flag.label) ?? (flag == null ? void 0 : flag.key) ?? "" })] });
}
function renderableFlags(flags, max = 4) {
  if (!Array.isArray(flags))
    return [];
  return flags.filter((f) => {
    const text2 = (f == null ? void 0 : f.label) ?? (f == null ? void 0 : f.key);
    return typeof text2 === "string" && text2.trim() !== "";
  }).slice(0, max);
}
function FlagBadgesImpl(props) {
  const { flags, max = 4, listClassName = "omniguide-product-tile__flags" } = props;
  const renderable = renderableFlags(flags, max);
  if (renderable.length === 0)
    return null;
  return jsx("ul", { className: listClassName, children: renderable.map((flag, idx) => jsx(FlagChip, { flag }, (flag == null ? void 0 : flag.key) ?? `flag-${String(idx)}`)) });
}
const FlagBadges = memo(FlagBadgesImpl);
FlagBadges.displayName = "FlagBadges";
const ID = "omniguide-announcer";
const HIDDEN = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
let pending;
const slots = /* @__PURE__ */ new Map();
function region() {
  const modals = [...document.querySelectorAll('[aria-modal="true"]')];
  const host = modals.filter((m) => m.getClientRects().length).pop() ?? document.body;
  let el = document.getElementById(ID);
  if (!el) {
    el = document.createElement("div");
    el.id = ID;
    el.setAttribute("role", "status");
    el.style.cssText = HIDDEN;
    slots.clear();
  }
  if (el.parentElement !== host)
    host.append(el);
  return el;
}
const said$1 = (text2) => (text2 ?? "").replace(/\s+/g, " ").trim();
function landedOn(line, focusedThen, page) {
  const focused = page.activeElement;
  return !!focused && focused !== page.body && focused !== focusedThen && said$1(focused.textContent) === said$1(line);
}
function fill(el) {
  el.textContent = "";
  clearTimeout(pending);
  pending = setTimeout(() => {
    const lines = [...slots.values()].filter(({ line, focused }) => !landedOn(line, focused, el.ownerDocument)).map(({ line }) => line);
    el.textContent = lines.map((line, i) => i === lines.length - 1 || /[.!?…:]$/.test(line) ? line : `${line}.`).join(" ");
    slots.clear();
  }, 100);
}
function announce(message, source = message) {
  const el = region();
  slots.delete(source);
  slots.set(source, { line: message, focused: document.activeElement });
  fill(el);
}
function withdraw(source) {
  if (slots.delete(source))
    fill(region());
}
function useAnnounce(message, arrival) {
  const source = useRef({}).current;
  useEffect(() => {
    if (!message)
      return;
    announce(message, source);
    return () => withdraw(source);
  }, [message, arrival, source]);
}
const LANDING = "[data-focus-landing]";
const SCOPE = "[data-focus-scope]";
function useFocusHandoff(containerRef) {
  const lastFocused = useRef(null);
  const observed = useRef(null);
  const observer = useRef(null);
  useEffect(() => {
    const track = (event) => {
      const container = containerRef.current;
      const inside = !!container && owns(container, event.target);
      if (event.type === "focusin")
        lastFocused.current = inside ? event.target : null;
      else if (!inside)
        lastFocused.current = null;
    };
    document.addEventListener("focusin", track);
    document.addEventListener("pointerdown", track);
    return () => {
      var _a;
      document.removeEventListener("focusin", track);
      document.removeEventListener("pointerdown", track);
      (_a = observer.current) == null ? void 0 : _a.disconnect();
      observed.current = null;
    };
  }, [containerRef]);
  useEffect(() => {
    var _a;
    const container = containerRef.current;
    if (container === observed.current)
      return;
    (_a = observer.current) == null ? void 0 : _a.disconnect();
    observed.current = container;
    if (!container)
      return;
    observer.current = new MutationObserver(() => handOff(container, lastFocused));
    observer.current.observe(container, { childList: true, subtree: true, attributes: true });
  });
}
function handOff(container, lastFocused) {
  const active = document.activeElement;
  if (!lastFocused.current || lastFocused.current.isConnected)
    return;
  if (active && active !== document.body)
    return;
  for (const candidate of container.querySelectorAll(LANDING)) {
    if (!owns(container, candidate))
      continue;
    candidate.focus({ preventScroll: true });
    if (document.activeElement === candidate)
      return;
  }
}
function owns(container, el) {
  var _a;
  const scope = (_a = el.closest) == null ? void 0 : _a.call(el, SCOPE);
  return container.contains(el) && (!scope || scope === container || !container.contains(scope));
}
function useT() {
  const snapshot = useSyncExternalStore(subscribeI18n, getI18nSnapshot, getI18nSnapshot);
  return useMemo(() => {
    const { locale } = snapshot;
    const withProp = (id, prop, vars) => translateWithProp(id, prop, vars, locale);
    return Object.assign((id, vars) => withProp(id, void 0, vars), { locale, withProp });
  }, [snapshot]);
}
function useLocalizedList(value) {
  const { locale } = useSyncExternalStore(subscribeI18n, getI18nSnapshot, getI18nSnapshot);
  return useMemo(() => localizedList(value, locale), [value, locale]);
}
const DiscoveryOptionButton = memo(function DiscoveryOptionButton2({ answer, isSelected, onSelect }) {
  const { name, canonicalValue } = answer;
  const twoNames = typeof name === "string" && typeof canonicalValue === "string";
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-dq__option",
      "aria-pressed": isSelected,
      "aria-label": twoNames ? answer.text : void 0,
      onClick: () => onSelect(answer)
    },
    twoNames ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__option-name" }, name), /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__option-catalog", "aria-hidden": "true" }, canonicalValue)) : answer.text
  );
});
const STAR_PATH_D = "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";
const StarIcon = ({ filled, half }) => {
  if (half) {
    return /* @__PURE__ */ React.createElement(
      "svg",
      {
        className: "omniguide-pr-star-rating__icon omniguide-pr-star-rating__icon--half",
        viewBox: "0 0 20 20",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React.createElement("path", { className: "omniguide-pr-star-rating__icon-bg", d: STAR_PATH_D }),
      /* @__PURE__ */ React.createElement("path", { className: "omniguide-pr-star-rating__icon-fill-half", d: STAR_PATH_D })
    );
  }
  const className = `omniguide-pr-star-rating__icon ${filled ? "omniguide-pr-star-rating__icon--filled" : "omniguide-pr-star-rating__icon--empty"}`;
  return /* @__PURE__ */ React.createElement(
    "svg",
    {
      className,
      viewBox: "0 0 20 20",
      fill: "currentColor",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ React.createElement("path", { d: STAR_PATH_D })
  );
};
const DiscoveryStarRating = memo(function DiscoveryStarRating2({
  rating = 0,
  maxStars = 5,
  reviewCount = 0
}) {
  const t = useT();
  const stars = [];
  const normalizedRating = Math.min(Math.max(rating, 0), maxStars);
  for (let i = 1; i <= maxStars; i++) {
    if (i <= Math.floor(normalizedRating)) {
      stars.push(/* @__PURE__ */ React.createElement(StarIcon, { key: i, filled: true }));
    } else if (i === Math.ceil(normalizedRating) && normalizedRating % 1 >= 0.25) {
      stars.push(/* @__PURE__ */ React.createElement(StarIcon, { key: i, half: true }));
    } else {
      stars.push(/* @__PURE__ */ React.createElement(StarIcon, { key: i, filled: false }));
    }
  }
  const rating5 = maxStars > 0 ? Number((normalizedRating / maxStars * 5).toFixed(1)) : 0;
  const ariaLabel = reviewCount > 0 ? t("sheet.ratingWithCount", { rating: rating5, count: reviewCount }) : t("sheet.rating", { rating: rating5 });
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-star-rating", role: "img", "aria-label": ariaLabel }, stars, reviewCount > 0 && ` (${reviewCount})`);
});
const TAG_TYPES = {
  TOP_PICK: "top-pick",
  RUNNER_UP: "runner-up",
  BAD_FIT: "bad-fit"
};
const TopPickIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 20 20", fill: "currentColor" }, /* @__PURE__ */ React.createElement("path", { d: "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" }));
const RunnerUpIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 20 20", fill: "currentColor" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z", clipRule: "evenodd" }));
const BadFitIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 20 20", fill: "currentColor" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z", clipRule: "evenodd" }));
const TAG_CONFIG = {
  [TAG_TYPES.TOP_PICK]: { label: "tag.topPick", icon: TopPickIcon },
  [TAG_TYPES.RUNNER_UP]: { label: "tag.runnerUp", icon: RunnerUpIcon },
  [TAG_TYPES.BAD_FIT]: { label: "tag.badFit", icon: BadFitIcon }
};
function normalizeTagType(tag) {
  if (!tag) return null;
  if (typeof tag === "object") {
    if (tag.type) {
      const typeNormalized = tag.type.toLowerCase().replace(/[_\s]/g, "-");
      if (typeNormalized === "recommended") return TAG_TYPES.TOP_PICK;
      if (typeNormalized === "runner-up" || typeNormalized === "runnerup") return TAG_TYPES.RUNNER_UP;
      if (typeNormalized === "bad-fit" || typeNormalized === "badfit") return TAG_TYPES.BAD_FIT;
    }
    if (tag.value) {
      return normalizeTagType(tag.value);
    }
    return null;
  }
  if (typeof tag === "string") {
    const normalized = tag.toLowerCase().replace(/[_\s]/g, "-");
    if (normalized === "recommended") return TAG_TYPES.TOP_PICK;
    if (normalized === "runner-up" || normalized === "runnerup") return TAG_TYPES.RUNNER_UP;
    if (normalized === "bad-fit" || normalized === "badfit") return TAG_TYPES.BAD_FIT;
    if (normalized.includes("top-pick") || normalized.includes("toppick")) return TAG_TYPES.TOP_PICK;
    if (normalized.includes("runner-up") || normalized.includes("runnerup")) return TAG_TYPES.RUNNER_UP;
    if (normalized.includes("bad-fit") || normalized.includes("badfit")) return TAG_TYPES.BAD_FIT;
    return null;
  }
  return null;
}
function localizedTagValue(tag, fallback) {
  if (!tag || typeof tag !== "object" || !tag.type) return null;
  const tagType = normalizeTagType({ type: tag.type });
  if (tagType === null) return null;
  const value = typeof tag.value === "string" ? tag.value.trim() : "";
  const defaults = [fallback, en[TAG_CONFIG[tagType].label]].map((label2) => label2.toLowerCase());
  return value && !defaults.includes(value.toLowerCase()) ? value : null;
}
function tagLabel(tag, tagType, t = translate) {
  const fallback = t(TAG_CONFIG[tagType].label);
  return localizedTagValue(tag, fallback) ?? fallback;
}
const ProductTag = memo(function ProductTag2({
  tag,
  classPrefix = "omniguide-product-tag",
  className = ""
}) {
  const t = useT();
  const tagType = normalizeTagType(tag);
  if (!tagType || !TAG_CONFIG[tagType]) {
    return null;
  }
  const config = TAG_CONFIG[tagType];
  const IconComponent = config.icon;
  const tagClassName = [
    classPrefix,
    `${classPrefix}--${tagType}`,
    className
  ].filter(Boolean).join(" ");
  return /* @__PURE__ */ React.createElement("span", { className: tagClassName }, IconComponent && /* @__PURE__ */ React.createElement(IconComponent, null), /* @__PURE__ */ React.createElement("span", null, tagLabel(tag, tagType, t)));
});
const CheckIcon$2 = () => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    fillRule: "evenodd",
    d: "M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z",
    clipRule: "evenodd"
  }
));
const XIcon = () => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 16 16", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M12 4L4 12M4 4L12 12",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
));
const RefreshIcon$1 = () => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M4 4V9H4.582M4.582 9C5.24585 7.35812 6.43568 5.9829 7.96503 5.08985C9.49438 4.1968 11.2768 3.8364 13.033 4.06513C14.7891 4.29386 16.4198 5.09878 17.6694 6.35377C18.919 7.60875 19.7168 9.24285 19.938 11M4.582 9H9M20 20V15H19.418M19.418 15C18.7542 16.6419 17.5643 18.0171 16.035 18.9101C14.5056 19.8032 12.7232 20.1636 10.967 19.9349C9.21089 19.7061 7.58016 18.9012 6.33058 17.6462C5.081 16.3912 4.28325 14.7571 4.062 13M19.418 15H15",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
));
const StartOverIcon = () => /* @__PURE__ */ React.createElement("svg", { xmlns: "http://www.w3.org/2000/svg", width: "16", height: "17", viewBox: "0 0 16 17", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { d: "M3.19036 4.95812L5.3033 7.07108L4.12479 8.24958L0 4.12479L4.12479 0L5.3033 1.17852L3.19036 3.29146H9.16667C12.8486 3.29146 15.8333 6.27623 15.8333 9.95817C15.8333 13.64 12.8486 16.6248 9.16667 16.6248H1.66667V14.9582H9.16667C11.9281 14.9582 14.1667 12.7196 14.1667 9.95817C14.1667 7.1967 11.9281 4.95812 9.16667 4.95812H3.19036Z", fill: "currentColor" }));
const CollapseIcon = () => /* @__PURE__ */ React.createElement(
  "svg",
  {
    width: "20",
    height: "20",
    viewBox: "0 0 20 20",
    fill: "currentColor",
    "aria-hidden": "true",
    focusable: "false"
  },
  /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z", clipRule: "evenodd" })
);
const ExpandIcon = () => /* @__PURE__ */ React.createElement(
  "svg",
  {
    width: "20",
    height: "20",
    viewBox: "0 0 20 20",
    fill: "currentColor",
    "aria-hidden": "true",
    focusable: "false"
  },
  /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z", clipRule: "evenodd" })
);
const ErrorIcon$1 = () => /* @__PURE__ */ React.createElement("svg", { width: "24", height: "24", viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z", clipRule: "evenodd" }));
const ChevronIcon$1 = ({ isExpanded }) => /* @__PURE__ */ React.createElement(
  "svg",
  {
    width: "16",
    height: "16",
    viewBox: "0 0 20 20",
    fill: "currentColor",
    style: {
      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
      transition: "transform 0.2s ease"
    }
  },
  /* @__PURE__ */ React.createElement(
    "path",
    {
      fillRule: "evenodd",
      d: "M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z",
      clipRule: "evenodd"
    }
  )
);
const ReviewInsightsPanel = memo(function ReviewInsightsPanel2({ summary, likes, onClose }) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-review-insights__panel" }, onClose && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-pr-review-insights__close",
      "aria-label": t("reviews.close"),
      onClick: (e) => {
        e.stopPropagation();
        onClose();
      }
    },
    /* @__PURE__ */ React.createElement(XIcon, null)
  ), summary && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-review-insights__section" }, /* @__PURE__ */ React.createElement("h5", { className: "omniguide-pr-review-insights__title" }, t("reviews.customersSay")), /* @__PURE__ */ React.createElement("p", { className: "omniguide-pr-review-insights__summary" }, summary)), likes && likes.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-review-insights__section" }, /* @__PURE__ */ React.createElement("h5", { className: "omniguide-pr-review-insights__title" }, t("reviews.customersLike")), /* @__PURE__ */ React.createElement("ul", { className: "omniguide-pr-review-insights__likes-list" }, likes.map((like) => /* @__PURE__ */ React.createElement("li", { key: like, className: "omniguide-pr-review-insights__like-item" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-review-insights__like-bullet" }, "•"), /* @__PURE__ */ React.createElement("span", null, like))))));
});
const ReviewInsightsToggle = memo(function ReviewInsightsToggle2({
  rating = 0,
  reviewCount = 0,
  summary,
  likes,
  className,
  productName,
  productSku,
  onToggle,
  expanded,
  onExpandedChange
}) {
  const t = useT();
  const [ownExpanded, setOwnExpanded] = useState(false);
  const isControlled = expanded !== void 0;
  const isExpanded = isControlled ? expanded : ownExpanded;
  const hasInsights = summary || likes && likes.length > 0;
  const buttonRef = useRef(null);
  const wasExpanded = useRef(isExpanded);
  useEffect(() => {
    var _a;
    if (wasExpanded.current && !isExpanded && document.activeElement === document.body) (_a = buttonRef.current) == null ? void 0 : _a.focus();
    wasExpanded.current = isExpanded;
  }, [isExpanded]);
  const setExpanded = (next) => {
    onToggle == null ? void 0 : onToggle({ productName, productSku, action: next ? "expand" : "collapse" });
    if (isControlled) onExpandedChange == null ? void 0 : onExpandedChange(next);
    else setOwnExpanded(next);
  };
  const handleToggle = (e) => {
    e.stopPropagation();
    setExpanded(!isExpanded);
  };
  return /* @__PURE__ */ React.createElement("div", { className: `omniguide-pr-review-insights ${className || ""}` }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-review-insights__rating-row" }, /* @__PURE__ */ React.createElement(DiscoveryStarRating, { rating, reviewCount }), hasInsights && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      ref: buttonRef,
      onClick: handleToggle,
      className: "omniguide-pr-review-insights__chevron-btn",
      "aria-label": isExpanded ? t("reviews.hide") : t("reviews.show"),
      "aria-expanded": isExpanded
    },
    /* @__PURE__ */ React.createElement(ChevronIcon$1, { isExpanded })
  )), !isControlled && isExpanded && hasInsights && /* @__PURE__ */ React.createElement(ReviewInsightsPanel, { summary, likes, onClose: () => setExpanded(false) }));
});
function filterChoices(choices, query) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return choices;
  return choices.filter((choice) => choice.value.toLowerCase().includes(trimmed));
}
function choicePopularity(choice) {
  const count = choice.productCount;
  return typeof count === "number" && Number.isFinite(count) ? count : null;
}
function hasRankingSignal(choices) {
  const seen = /* @__PURE__ */ new Set();
  for (const choice of choices) {
    const count = choicePopularity(choice);
    if (count !== null) seen.add(count);
    if (seen.size > 1) return true;
  }
  return false;
}
function rankByPopularity(choices) {
  const counted = choices.filter((choice) => choicePopularity(choice) !== null);
  const uncounted = choices.filter((choice) => choicePopularity(choice) === null);
  counted.sort((a, b) => choicePopularity(b) - choicePopularity(a));
  return [...counted, ...uncounted];
}
function windowWithSelected(matches, max, selectedValue) {
  const head = matches.slice(0, max);
  if (!selectedValue || head.some((choice) => choice.value === selectedValue)) return head;
  const chosen = matches.find((choice) => choice.value === selectedValue);
  if (!chosen) return head;
  return [...head.slice(0, Math.max(0, max - 1)), chosen];
}
function SearchIcon() {
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("circle", { cx: "7", cy: "7", r: "4.6" }), /* @__PURE__ */ React.createElement("path", { d: "M11 11l3.6 3.6", strokeLinecap: "round" }));
}
function ClearIcon() {
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M3 3l8 8M11 3l-8 8" }));
}
function CheckIcon$1() {
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M3.5 8.5l3 3 6-7" }));
}
function useChoiceFilter(questionId, choices, quickPicks, maxResults, selectedValue) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    setQuery("");
    setExpanded(false);
  }, [questionId, choices]);
  const isFiltering = query.trim().length > 0;
  const pool = useMemo(() => {
    if (isFiltering || quickPicks.length === 0) return choices;
    const picked = new Set(quickPicks.map((choice) => choice.id));
    return choices.filter((choice) => !picked.has(choice.id));
  }, [choices, quickPicks, isFiltering]);
  const matches = useMemo(() => filterChoices(pool, query), [pool, query]);
  const shown = useMemo(
    () => expanded ? matches : windowWithSelected(matches, maxResults, selectedValue),
    [matches, expanded, maxResults, selectedValue]
  );
  return {
    query,
    onQueryChange: (next) => {
      setQuery(next);
      setExpanded(false);
    },
    isFiltering,
    matchCount: matches.length,
    shown,
    canExpand: matches.length > shown.length || expanded,
    expanded,
    onToggleExpanded: () => setExpanded((value) => !value)
  };
}
function QuickPickRow({
  picks,
  labelled: labelled2,
  selectedValue,
  ariaLabel,
  onSelectChoice
}) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-cfq__popular" }, labelled2 && /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-cfq__popular-label" }, t("options.popular")), /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "omniguide-pr-cfq__choices",
      role: "group",
      "aria-label": ariaLabel
    },
    picks.map((choice) => /* @__PURE__ */ React.createElement(
      DiscoveryOptionButton,
      {
        key: choice.id,
        answer: { id: choice.id, text: choice.value, name: choice.name, canonicalValue: choice.canonicalValue },
        isSelected: selectedValue === choice.value,
        onSelect: () => onSelectChoice(choice)
      }
    ))
  ));
}
function OptionGrid({
  id,
  options,
  selectedValue,
  ariaLabel,
  onSelectChoice
}) {
  return /* @__PURE__ */ React.createElement("div", { id, className: "omniguide-pr-cfq__grid", role: "group", "aria-label": ariaLabel }, options.map((choice) => {
    const current = selectedValue === choice.value;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: choice.id,
        type: "button",
        className: current ? "omniguide-pr-cfq__opt omniguide-pr-cfq__opt--current" : "omniguide-pr-cfq__opt",
        "aria-pressed": current,
        onClick: () => onSelectChoice(choice)
      },
      /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-cfq__opt-name" }, choice.value),
      current && /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-cfq__opt-check", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(CheckIcon$1, null))
    );
  }));
}
function FilterField({
  inputId,
  resultsId,
  query,
  placeholder,
  label: label2,
  status,
  onQueryChange
}) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-cfq__bar" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-cfq__field" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-cfq__field-icon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(SearchIcon, null)), /* @__PURE__ */ React.createElement(
    "input",
    {
      id: inputId,
      type: "text",
      className: "omniguide-pr-cfq__filter-input",
      value: query,
      onChange: (e) => onQueryChange(e.target.value),
      placeholder,
      autoComplete: "off",
      "aria-controls": resultsId,
      "aria-label": label2
    }
  ), query.length > 0 && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-pr-cfq__clear",
      "aria-label": t("options.clearSearch"),
      onClick: () => onQueryChange("")
    },
    /* @__PURE__ */ React.createElement(ClearIcon, null)
  )), /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-cfq__meta", "aria-live": "polite" }, status && /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-cfq__count" }, status)));
}
function InlineFilterPills({
  questionId,
  choices,
  onSelectChoice,
  selectedValue,
  topCount,
  maxResults,
  placeholder,
  filterLabel,
  ariaLabel
}) {
  const t = useT();
  const inputId = `omniguide-cfq-filter-${questionId}`;
  const resultsId = `${inputId}-results`;
  const hasHiddenChoices = choices.length > topCount;
  const ranked = useMemo(() => hasRankingSignal(choices), [choices]);
  const quickPicks = useMemo(
    () => (ranked && hasHiddenChoices ? rankByPopularity(choices) : choices).slice(0, topCount),
    [choices, ranked, hasHiddenChoices, topCount]
  );
  const filter = useChoiceFilter(questionId, choices, quickPicks, maxResults, selectedValue);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-cfq" }, /* @__PURE__ */ React.createElement(
    QuickPickRow,
    {
      picks: quickPicks,
      labelled: hasHiddenChoices && ranked,
      selectedValue,
      ariaLabel: ariaLabel ? t("options.quickPicksFor", { question: ariaLabel }) : t("options.quickPicks"),
      onSelectChoice
    }
  ), hasHiddenChoices && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    FilterField,
    {
      inputId,
      resultsId,
      query: filter.query,
      placeholder: placeholder ?? t("options.search", { count: choices.length }),
      label: filterLabel,
      status: filterStatus(filter, choices.length, t),
      onQueryChange: filter.onQueryChange
    }
  ), filter.matchCount > 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    OptionGrid,
    {
      id: resultsId,
      options: filter.shown,
      selectedValue,
      ariaLabel: gridLabel(ariaLabel, filter.isFiltering, t),
      onSelectChoice
    }
  ), filter.canExpand && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-pr-cfq__more",
      onClick: filter.onToggleExpanded
    },
    filter.expanded ? t("options.showFewer") : t("options.showAll", { count: filter.matchCount })
  )) : (
    // Carries the id the filter input points at, so
    // `aria-controls` resolves in the empty state too.
    /* @__PURE__ */ React.createElement("div", { id: resultsId, className: "omniguide-pr-cfq__empty" }, t("options.noneMatch", { query: filter.query.trim() }))
  )));
}
function filterStatus(filter, total, t) {
  if (filter.isFiltering) return t("options.matchCount", { count: filter.matchCount, total });
  return filter.expanded ? t("options.showingAll", { count: filter.matchCount }) : "";
}
function gridLabel(ariaLabel, isFiltering, t) {
  if (isFiltering) return ariaLabel ? t("options.filteredFor", { question: ariaLabel }) : t("options.filtered");
  return ariaLabel ? t("options.moreFor", { question: ariaLabel }) : t("options.more");
}
function SearchableDropdown({
  questionId,
  choices,
  onSelectChoice,
  selectedValue,
  placeholder,
  ariaLabel
}) {
  const t = useT();
  const restored = useMemo(
    () => selectedValue && choices.some((choice) => choice.value === selectedValue) ? selectedValue : "",
    [choices, selectedValue]
  );
  const [query, setQuery] = useState(restored);
  const [isOpen, setIsOpen] = useState(!restored);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const listboxId = `omniguide-autocomplete-listbox-${questionId}`;
  useEffect(() => {
    setQuery(restored);
    setIsOpen(!restored);
    setHighlightedIndex(0);
  }, [questionId, restored, choices]);
  const results = useMemo(() => filterChoices(choices, query), [choices, query]);
  useEffect(() => {
    setHighlightedIndex((i) => i >= results.length ? 0 : i);
  }, [results.length]);
  const showList = isOpen && results.length > 0;
  const noMatches = Boolean(isOpen && query.trim() && results.length === 0);
  useAnnounce(noMatches ? t("options.noMatches") : null);
  const handleSelect = (choice) => {
    setQuery(choice.value);
    setIsOpen(false);
    onSelectChoice(choice);
  };
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      const step = e.key === "ArrowDown" ? 1 : -1;
      setHighlightedIndex((i) => Math.min(Math.max(i + step, 0), results.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!showList) return;
      const choice = results[highlightedIndex];
      if (choice) handleSelect(choice);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-autocomplete omniguide-pr-autocomplete--searchable-dropdown" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      className: "omniguide-pr-autocomplete__input",
      value: query,
      onChange: (e) => {
        setQuery(e.target.value);
        setIsOpen(true);
        setHighlightedIndex(0);
      },
      onFocus: () => setIsOpen(true),
      onKeyDown: handleKeyDown,
      placeholder,
      role: "combobox",
      "aria-label": ariaLabel,
      "aria-expanded": showList,
      "aria-controls": listboxId,
      "aria-autocomplete": "list",
      "aria-activedescendant": showList && results[highlightedIndex] ? `${listboxId}-option-${results[highlightedIndex].id}` : void 0
    }
  ), showList && /* @__PURE__ */ React.createElement("ul", { id: listboxId, role: "listbox", className: "omniguide-pr-autocomplete__list" }, results.map((choice, index) => /* @__PURE__ */ React.createElement(
    "li",
    {
      key: choice.id,
      id: `${listboxId}-option-${choice.id}`,
      role: "option",
      "aria-selected": index === highlightedIndex,
      className: index === highlightedIndex ? "omniguide-pr-autocomplete__option omniguide-pr-autocomplete__option--highlighted" : "omniguide-pr-autocomplete__option",
      onMouseDown: (e) => e.preventDefault(),
      onClick: () => handleSelect(choice),
      onMouseEnter: () => setHighlightedIndex(index)
    },
    choice.value
  ))), noMatches && /* @__PURE__ */ React.createElement("div", { id: listboxId, className: "omniguide-pr-autocomplete__no-results" }, t("options.noMatches")));
}
function DiscoveryAutocomplete({
  questionId,
  choices,
  onSelectChoice,
  selectedValue = null,
  topCount = 5,
  maxResults = 12,
  placeholder,
  filterLabel,
  ariaLabel,
  renderHint = "autocomplete"
}) {
  const t = useT();
  if (renderHint === "searchable_dropdown") {
    return /* @__PURE__ */ React.createElement(
      SearchableDropdown,
      {
        questionId,
        choices,
        onSelectChoice,
        selectedValue,
        placeholder: placeholder ?? t("options.filterPlaceholder"),
        ariaLabel
      }
    );
  }
  return /* @__PURE__ */ React.createElement(
    InlineFilterPills,
    {
      questionId,
      choices,
      onSelectChoice,
      selectedValue,
      topCount,
      maxResults,
      placeholder,
      filterLabel: filterLabel ?? t("options.filterLabel"),
      ariaLabel
    }
  );
}
const answerKey = (answer) => answer.id ?? answer.text;
function OtherField({ onSubmit, onClose, onEdit, processing, maxLength }) {
  const t = useT();
  const [text2, setText] = useState("");
  const submit = () => text2.trim() && !processing && onSubmit(text2.trim());
  const onKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
    if (e.key === "Escape") onClose();
  };
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__other" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      autoFocus: true,
      className: "omniguide-dq__other-input",
      value: text2,
      onChange: (e) => {
        setText(e.target.value);
        onEdit == null ? void 0 : onEdit();
      },
      onKeyDown,
      placeholder: t("intent.other"),
      maxLength,
      disabled: processing,
      "aria-label": t("intent.other")
    }
  ), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__send", onClick: submit, disabled: !text2.trim() || processing }, t("common.send")));
}
function DiscoveryQuestionStep({
  question,
  onSelectAnswer,
  onSelectChoice,
  onOtherSubmit,
  isOtherProcessing = false,
  otherError = null,
  clarificationPrompt = null,
  onClearOtherError,
  maxOtherLength = 50
}) {
  var _a;
  const t = useT();
  const [picked, setPicked] = useState(null);
  const [otherOpen, setOtherOpen] = useState(false);
  useEffect(() => {
    setPicked(null);
    setOtherOpen(false);
  }, [question.id]);
  const renderHint = question.answerRenderHint ?? "choice";
  if (renderHint !== "choice" && onSelectChoice && ((_a = question.answerChoices) == null ? void 0 : _a.length)) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__options" }, /* @__PURE__ */ React.createElement(
      DiscoveryAutocomplete,
      {
        questionId: question.id,
        choices: question.answerChoices,
        onSelectChoice,
        selectedValue: null,
        ariaLabel: question.question,
        renderHint: renderHint === "searchable_dropdown" ? "searchable_dropdown" : "autocomplete"
      }
    ));
  }
  const pick = (answer) => {
    setPicked(answerKey(answer));
    onSelectAnswer(answer);
  };
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__options", role: "group", "aria-label": question.question }, question.answers.map((answer) => /* @__PURE__ */ React.createElement(DiscoveryOptionButton, { key: answerKey(answer), answer, isSelected: picked === answerKey(answer), onSelect: pick })), onOtherSubmit && (otherOpen ? /* @__PURE__ */ React.createElement(
    OtherField,
    {
      onSubmit: (text2) => onOtherSubmit(question.id, text2),
      onClose: () => {
        setOtherOpen(false);
        onClearOtherError == null ? void 0 : onClearOtherError();
      },
      onEdit: otherError ? onClearOtherError : void 0,
      processing: isOtherProcessing,
      maxLength: maxOtherLength
    }
  ) : /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__option omniguide-dq__option--other", onClick: () => setOtherOpen(true) }, t("intent.other"), "…")), clarificationPrompt && /* @__PURE__ */ React.createElement("p", { className: "omniguide-dq__note" }, clarificationPrompt), otherError && /* @__PURE__ */ React.createElement("p", { className: "omniguide-dq__note omniguide-dq__note--error", role: "alert" }, otherError.message));
}
function labelled(summary, answer) {
  return typeof summary === "string" && summary.trim() ? translate("chat.pickLabelled", { label: summary.trim(), answer }) : answer;
}
function discoveryAnswer(question, answerText, answerId, options = {}) {
  var _a;
  if ((_a = options.answers) == null ? void 0 : _a.length) {
    const picks = options.answers;
    return {
      metadata: { discovery_answer_ids: picks.map((a) => a.answerId) },
      intents: Object.fromEntries(picks.map((a) => [a.questionId, {
        question_id: a.questionId,
        answer_id: a.answerId,
        answer_text: a.answerText,
        is_other: false
      }])),
      tracked: picks.map((a) => ({ questionId: a.questionId, questionText: a.questionText, answer: a.answerText })),
      shown: picks.some((a) => a.summary) ? joined(picks) : answerText
    };
  }
  return single(question, answerText, answerId, options);
}
function joined(picks) {
  return picks.map((a) => labelled(a.summary, a.answerText)).reduce((said2, pick) => translate("chat.picksJoined", { picks: said2, pick }));
}
function single(question, answerText, answerId, options) {
  const questionId = question["question_id"] ?? question["id"];
  const metadata = { discovery_question_id: questionId };
  if (answerId != null) metadata["discovery_answer_id"] = answerId;
  if (options.isOtherAnswer) {
    metadata["is_other_answer"] = true;
    metadata["other_answer_text"] = options.otherAnswerText || answerText;
  }
  const intent = {
    question_id: questionId,
    answer_id: answerId ?? null,
    answer_text: answerText,
    is_other: options.isOtherAnswer ?? false,
    other_text: options.otherAnswerText
  };
  return {
    metadata,
    intents: questionId ? { [String(questionId)]: intent } : {},
    tracked: [{ questionId, questionText: (question["question_text"] ?? question["question"]) || "", answer: answerText }],
    shown: options.isOtherAnswer ? answerText : labelled(question["question_summary"] ?? question["summary"], answerText)
  };
}
const AIIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "20", height: "24", viewBox: "0 0 20 24", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M9.9053 2.33347C6.87579 2.33351 4.0579 4.2161 2.89846 7.01495C1.73921 9.81387 2.40038 13.1374 4.54251 15.2796C6.68479 17.4215 10.0084 18.0818 12.8072 16.9225C15.6057 15.7629 17.4886 12.9461 17.4886 9.9168H19.822C19.822 13.0057 18.3397 15.9094 15.9551 17.7633C15.4571 18.1505 15.4825 18.9831 16.0087 19.331C17.5342 20.3398 18.7955 21.7162 19.667 23.3335H16.9042C15.3078 21.2085 12.7666 19.8335 9.90416 19.8335C7.0417 19.8335 4.50051 21.2084 2.90416 23.3335H0.141301C1.01161 21.7185 2.2713 20.3442 3.79397 19.3356C4.32198 18.9857 4.34423 18.1467 3.84182 17.761C3.51005 17.5065 3.19253 17.2291 2.89277 16.9293C0.083256 14.1197 -0.777662 9.79259 0.742864 6.12172C2.26348 2.45101 5.93208 0.000177863 9.9053 0.000137573V2.33347Z",
    fill: "currentColor"
  }
), /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M12.593 0.0502678C13.1243 -0.0167857 13.6839 -0.0167262 14.2154 0.0502678C14.3017 4.62302 15.1984 5.51921 19.7707 5.60561C19.8378 6.13712 19.8377 6.69646 19.7707 7.228C15.1986 7.31439 14.3017 8.21126 14.2154 12.7833C13.6838 12.8504 13.1245 12.8504 12.593 12.7833C12.5066 8.21101 11.6104 7.3143 7.03762 7.228C6.97064 6.69651 6.97054 6.13706 7.03762 5.60561C11.6106 5.5193 12.5067 4.62327 12.593 0.0502678Z",
    fill: "currentColor"
  }
));
const CloseIcon$1 = () => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 14 14", width: "13", height: "13", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M2 2 L12 12 M12 2 L2 12" }));
function GuideAvatar({ logoUrl }) {
  return /* @__PURE__ */ React.createElement("span", { className: logoUrl ? "omniguide-dq__avatar omniguide-dq__avatar--image" : "omniguide-dq__avatar" }, logoUrl ? /* @__PURE__ */ React.createElement("img", { className: "omniguide-dq__logo", src: logoUrl, alt: "", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__mark" }, /* @__PURE__ */ React.createElement(AIIcon, null)));
}
function Progress({ label: label2, step, total }) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__meta" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__label" }, label2), /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__segments", "aria-hidden": "true" }, Array.from({ length: total }, (_, i) => /* @__PURE__ */ React.createElement("span", { key: i, className: "omniguide-dq__segment", "data-done": i < step || void 0 }))), /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__count" }, t("guide.stepOf", { n: step, total })));
}
const answerChips = (questions, answeredIntents) => questions.flatMap((q, index) => {
  var _a;
  const answer = q.id ? answeredIntents[q.id] : void 0;
  if (!answer) return [];
  const spoken = ((_a = q.summary) == null ? void 0 : _a.trim()) ? labelled(q.summary, answer.answer) : void 0;
  return [{ key: q.id, n: index + 1, answer: answer.answer, question: q.question, spoken }];
});
function AnswerChips({ label: label2, chips, onPick }) {
  if (chips.length === 0) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__said" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__said-label" }, label2), chips.map((chip) => {
    const Tag = onPick ? "button" : "span";
    return /* @__PURE__ */ React.createElement(Tag, { key: chip.key, className: "omniguide-dq__chip", title: chip.question, "aria-label": chip.spoken, type: onPick ? "button" : void 0, onClick: onPick && (() => onPick(chip.n - 1)) }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__chip-n" }, chip.n), /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__chip-text" }, chip.answer));
  }));
}
function GearChips({ gear, onClear, clearing, refused }) {
  const t = useT();
  if (gear.length === 0) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__gear", "aria-busy": clearing || void 0 }, gear.map((filter) => {
    const host = filter.host_label ?? "";
    return /* @__PURE__ */ React.createElement("span", { key: filter.cfq_question_id, className: "omniguide-dq__chip omniguide-dq__chip--gear" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__chip-text" }, filter.value), host && /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__chip-host" }, t("guide.fitsYour", { host })), onClear && /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__chip-clear", "aria-label": t("guide.forgetGear", { host: host || filter.value }), "aria-disabled": clearing || void 0, onClick: onClear }, /* @__PURE__ */ React.createElement(CloseIcon$1, null)));
  }), refused && /* @__PURE__ */ React.createElement("p", { className: "omniguide-dq__gear-error", role: "alert" }, t("guide.gearNotForgotten")));
}
function DiscoveryQuestionnaire(props) {
  const { question, answeredQuestions = [], totalSteps = 0, loading, pending: pending2 } = props;
  const t = useT();
  useAnnounce((loading == null ? void 0 : loading.announcement) ?? (loading == null ? void 0 : loading.status));
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const step = loading ? answeredQuestions.length : answeredQuestions.length + 1;
  const state = loading ? " omniguide-dq--loading" : pending2 ? " omniguide-dq--pending" : "";
  return /* @__PURE__ */ React.createElement("div", { className: `omniguide-guide-questionnaire omniguide-dq${state}`, "aria-busy": !!(loading || pending2) || void 0 }, /* @__PURE__ */ React.createElement(GuideAvatar, { logoUrl: props.merchantLogoUrl }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__main" }, /* @__PURE__ */ React.createElement(Progress, { label: props.label, step, total: loading ? step : Math.max(totalSteps, step) }), /* @__PURE__ */ React.createElement(GearChips, { gear: props.gear ?? [], onClear: props.onClearGear, clearing: props.gearClearing, refused: props.gearClearRefused }), /* @__PURE__ */ React.createElement(AnswerChips, { label: t("guide.youSaid"), chips: answeredQuestions.map((aq, i) => {
    var _a, _b;
    return { key: ((_a = aq.question) == null ? void 0 : _a.id) ?? String(i), n: i + 1, answer: aq.answer.answer, question: (_b = aq.question) == null ? void 0 : _b.question };
  }) }), /* @__PURE__ */ React.createElement("h2", { className: "omniguide-dq__question", tabIndex: -1, "data-focus-landing": true }, loading ? loading.title : question == null ? void 0 : question.question), loading ? /* @__PURE__ */ React.createElement("p", { className: "omniguide-dq__status" }, loading.status) : question && /* @__PURE__ */ React.createElement(
    DiscoveryQuestionStep,
    {
      question,
      onSelectAnswer: (answer) => props.onSelectAnswer(question.id, answer),
      onSelectChoice: props.onSelectChoice && ((choice) => props.onSelectChoice(question.id, choice)),
      onOtherSubmit: props.onOtherSubmit && ((_id, text2) => props.onOtherSubmit(text2)),
      isOtherProcessing: props.isOtherProcessing,
      otherError: props.otherError,
      clarificationPrompt: props.clarificationPrompt,
      onClearOtherError: props.onClearOtherError
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "omniguide-dq__actions" }, props.privacyBlurb && /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__privacy-toggle", "aria-expanded": privacyOpen, onClick: () => setPrivacyOpen((v) => !v) }, t("guide.privacy")), props.onClose && /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__close", "aria-label": t("guide.minimize"), onClick: props.onClose }, /* @__PURE__ */ React.createElement(CloseIcon$1, null))), privacyOpen && /* @__PURE__ */ React.createElement("p", { className: "omniguide-dq__privacy" }, props.privacyBlurb));
}
const ThumbsUpIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 28 28", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M8 26H5C3.89543 26 3 25.1046 3 24V15C3 13.8954 3.89543 13 5 13H8M17 11V6C17 3.79086 15.2091 2 13 2L8 13V26H21.3933C22.8612 26 24.1395 25.0042 24.499 23.5794L25.9557 17.5794C26.4454 15.6269 25.0293 13.6884 23.0267 13.5114L17 11Z",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
));
const ThumbsDownIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 28 28", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M8 2H5C3.89543 2 3 2.89543 3 4V13C3 14.1046 3.89543 15 5 15H8M17 17V22C17 24.2091 15.2091 26 13 26L8 15V2H21.3933C22.8612 2 24.1395 2.99584 24.499 4.42059L25.9557 10.4206C26.4454 12.3731 25.0293 14.3116 23.0267 14.4886L17 17Z",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
));
const CheckmarkIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M16.6667 5L7.50004 14.1667L3.33337 10",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
));
const ErrorIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 20 20", fill: "none", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18Z",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
), /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M10 6V10",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
), /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M10 14H10.01",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }
));
function DiscoveryFeedbackWidget({
  entityId,
  entityType,
  context = {},
  className = "",
  onSubmit,
  onSuccess,
  onError,
  disabled = false
}) {
  const t = useT();
  const [phase, setPhase] = useState("initial");
  const [voteDirection, setVoteDirection] = useState(null);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const questionId = useId();
  const rootRef = useRef(null);
  useFocusHandoff(rootRef);
  const handleVote = (vote) => {
    if (disabled || isSubmitting) return;
    setVoteDirection(vote);
    setPhase("expanded");
  };
  const handleSubmit = async () => {
    if (disabled || isSubmitting || !voteDirection) return;
    setIsSubmitting(true);
    try {
      await onSubmit({
        entity_id: entityId,
        entity_type: entityType,
        vote: voteDirection,
        comment: comment.trim(),
        context
      });
      setPhase("success");
      setIsSubmitting(false);
      announce(t("feedback.thanks"));
      onSuccess == null ? void 0 : onSuccess();
    } catch (error) {
      const err = error instanceof Error ? error : new Error("Failed to submit feedback");
      logger.warn("Feedback submit failed:", err);
      setPhase("error");
      setIsSubmitting(false);
      announce(t("feedback.failed"));
      onError == null ? void 0 : onError(err);
    }
  };
  const handleRetry = () => {
    setPhase("expanded");
  };
  const handleCommentChange = (e) => {
    setComment(e.target.value);
  };
  const views = {
    initial: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "omniguide-feedback__question", id: questionId }, t("feedback.question")), /* @__PURE__ */ React.createElement("div", { className: "omniguide-feedback__buttons", role: "group", "aria-labelledby": questionId }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "omniguide-feedback__button omniguide-feedback__button--up",
        onClick: () => handleVote(1),
        disabled,
        "aria-label": t("feedback.yes"),
        "data-focus-landing": true
      },
      /* @__PURE__ */ React.createElement(ThumbsUpIcon, null)
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "omniguide-feedback__button omniguide-feedback__button--down",
        onClick: () => handleVote(-1),
        disabled,
        "aria-label": t("feedback.no")
      },
      /* @__PURE__ */ React.createElement(ThumbsDownIcon, null)
    ))),
    expanded: /* @__PURE__ */ React.createElement("div", { className: "omniguide-feedback__form" }, /* @__PURE__ */ React.createElement(
      "textarea",
      {
        className: "omniguide-feedback__textarea",
        placeholder: t("feedback.placeholder"),
        value: comment,
        onChange: handleCommentChange,
        maxLength: 500,
        rows: 4,
        disabled: isSubmitting,
        "aria-label": t("feedback.inputLabel"),
        "data-focus-landing": true
      }
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "omniguide-feedback__submit",
        onClick: handleSubmit,
        disabled: isSubmitting,
        "aria-busy": isSubmitting
      },
      t(isSubmitting ? "feedback.submitting" : "feedback.submit")
    )),
    success: /* @__PURE__ */ React.createElement("div", { className: "omniguide-feedback__success" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-feedback__success-icon" }, /* @__PURE__ */ React.createElement(CheckmarkIcon, null)), /* @__PURE__ */ React.createElement("span", { className: "omniguide-feedback__success-text", tabIndex: -1, "data-focus-landing": true }, t("feedback.thanks"))),
    error: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "omniguide-feedback__error" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-feedback__error-icon" }, /* @__PURE__ */ React.createElement(ErrorIcon, null)), /* @__PURE__ */ React.createElement("span", { className: "omniguide-feedback__error-text" }, t("feedback.failed"))), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-feedback__retry", onClick: handleRetry, "data-focus-landing": true }, t("common.tryAgain")))
  };
  const modifier = phase === "initial" ? "" : ` omniguide-feedback--${phase}`;
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      ref: rootRef,
      className: `omniguide-feedback${modifier} ${className}`,
      role: "group",
      "aria-label": t("feedback.options"),
      "data-focus-scope": true
    },
    views[phase]
  );
}
/*! @license DOMPurify 3.4.11 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.4.11/LICENSE */
function _arrayLikeToArray(r, a) {
  (null == a || a > r.length) && (a = r.length);
  for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
  return n;
}
function _arrayWithHoles(r) {
  if (Array.isArray(r)) return r;
}
function _iterableToArrayLimit(r, l) {
  var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (null != t) {
    var e, n, i, u, a = [], f = true, o = false;
    try {
      if (i = (t = t.call(r)).next, 0 === l) ;
      else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = true) ;
    } catch (r2) {
      o = true, n = r2;
    } finally {
      try {
        if (!f && null != t.return && (u = t.return(), Object(u) !== u)) return;
      } finally {
        if (o) throw n;
      }
    }
    return a;
  }
}
function _nonIterableRest() {
  throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _slicedToArray(r, e) {
  return _arrayWithHoles(r) || _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest();
}
function _unsupportedIterableToArray(r, a) {
  if (r) {
    if ("string" == typeof r) return _arrayLikeToArray(r, a);
    var t = {}.toString.call(r).slice(8, -1);
    return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
  }
}
const entries = Object.entries, setPrototypeOf = Object.setPrototypeOf, isFrozen = Object.isFrozen, getPrototypeOf = Object.getPrototypeOf, getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
let freeze = Object.freeze, seal = Object.seal, create = Object.create;
let _ref = typeof Reflect !== "undefined" && Reflect, apply = _ref.apply, construct = _ref.construct;
if (!freeze) {
  freeze = function freeze2(x) {
    return x;
  };
}
if (!seal) {
  seal = function seal2(x) {
    return x;
  };
}
if (!apply) {
  apply = function apply2(func, thisArg) {
    for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) {
      args[_key - 2] = arguments[_key];
    }
    return func.apply(thisArg, args);
  };
}
if (!construct) {
  construct = function construct2(Func) {
    for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
      args[_key2 - 1] = arguments[_key2];
    }
    return new Func(...args);
  };
}
const arrayForEach = unapply(Array.prototype.forEach);
const arrayLastIndexOf = unapply(Array.prototype.lastIndexOf);
const arrayPop = unapply(Array.prototype.pop);
const arrayPush = unapply(Array.prototype.push);
const arraySplice = unapply(Array.prototype.splice);
const arrayIsArray = Array.isArray;
const stringToLowerCase = unapply(String.prototype.toLowerCase);
const stringToString = unapply(String.prototype.toString);
const stringMatch = unapply(String.prototype.match);
const stringReplace = unapply(String.prototype.replace);
const stringIndexOf = unapply(String.prototype.indexOf);
const stringTrim = unapply(String.prototype.trim);
const numberToString = unapply(Number.prototype.toString);
const booleanToString = unapply(Boolean.prototype.toString);
const bigintToString = typeof BigInt === "undefined" ? null : unapply(BigInt.prototype.toString);
const symbolToString = typeof Symbol === "undefined" ? null : unapply(Symbol.prototype.toString);
const objectHasOwnProperty = unapply(Object.prototype.hasOwnProperty);
const objectToString = unapply(Object.prototype.toString);
const regExpTest = unapply(RegExp.prototype.test);
const typeErrorCreate = unconstruct(TypeError);
function unapply(func) {
  return function(thisArg) {
    if (thisArg instanceof RegExp) {
      thisArg.lastIndex = 0;
    }
    for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) {
      args[_key3 - 1] = arguments[_key3];
    }
    return apply(func, thisArg, args);
  };
}
function unconstruct(Func) {
  return function() {
    for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) {
      args[_key4] = arguments[_key4];
    }
    return construct(Func, args);
  };
}
function addToSet(set, array) {
  let transformCaseFunc = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : stringToLowerCase;
  if (setPrototypeOf) {
    setPrototypeOf(set, null);
  }
  if (!arrayIsArray(array)) {
    return set;
  }
  let l = array.length;
  while (l--) {
    let element = array[l];
    if (typeof element === "string") {
      const lcElement = transformCaseFunc(element);
      if (lcElement !== element) {
        if (!isFrozen(array)) {
          array[l] = lcElement;
        }
        element = lcElement;
      }
    }
    set[element] = true;
  }
  return set;
}
function cleanArray(array) {
  for (let index = 0; index < array.length; index++) {
    const isPropertyExist = objectHasOwnProperty(array, index);
    if (!isPropertyExist) {
      array[index] = null;
    }
  }
  return array;
}
function clone(object) {
  const newObject = create(null);
  for (const _ref2 of entries(object)) {
    var _ref3 = _slicedToArray(_ref2, 2);
    const property = _ref3[0];
    const value = _ref3[1];
    const isPropertyExist = objectHasOwnProperty(object, property);
    if (isPropertyExist) {
      if (arrayIsArray(value)) {
        newObject[property] = cleanArray(value);
      } else if (value && typeof value === "object" && value.constructor === Object) {
        newObject[property] = clone(value);
      } else {
        newObject[property] = value;
      }
    }
  }
  return newObject;
}
function stringifyValue(value) {
  switch (typeof value) {
    case "string": {
      return value;
    }
    case "number": {
      return numberToString(value);
    }
    case "boolean": {
      return booleanToString(value);
    }
    case "bigint": {
      return bigintToString ? bigintToString(value) : "0";
    }
    case "symbol": {
      return symbolToString ? symbolToString(value) : "Symbol()";
    }
    case "undefined": {
      return objectToString(value);
    }
    case "function":
    case "object": {
      if (value === null) {
        return objectToString(value);
      }
      const valueAsRecord = value;
      const valueToString = lookupGetter(valueAsRecord, "toString");
      if (typeof valueToString === "function") {
        const stringified = valueToString(valueAsRecord);
        return typeof stringified === "string" ? stringified : objectToString(stringified);
      }
      return objectToString(value);
    }
    default: {
      return objectToString(value);
    }
  }
}
function lookupGetter(object, prop) {
  while (object !== null) {
    const desc = getOwnPropertyDescriptor(object, prop);
    if (desc) {
      if (desc.get) {
        return unapply(desc.get);
      }
      if (typeof desc.value === "function") {
        return unapply(desc.value);
      }
    }
    object = getPrototypeOf(object);
  }
  function fallbackValue() {
    return null;
  }
  return fallbackValue;
}
function isRegex(value) {
  try {
    regExpTest(value, "");
    return true;
  } catch (_unused) {
    return false;
  }
}
const html$1 = freeze(["a", "abbr", "acronym", "address", "area", "article", "aside", "audio", "b", "bdi", "bdo", "big", "blink", "blockquote", "body", "br", "button", "canvas", "caption", "center", "cite", "code", "col", "colgroup", "content", "data", "datalist", "dd", "decorator", "del", "details", "dfn", "dialog", "dir", "div", "dl", "dt", "element", "em", "fieldset", "figcaption", "figure", "font", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "head", "header", "hgroup", "hr", "html", "i", "img", "input", "ins", "kbd", "label", "legend", "li", "main", "map", "mark", "marquee", "menu", "menuitem", "meter", "nav", "nobr", "ol", "optgroup", "option", "output", "p", "picture", "pre", "progress", "q", "rp", "rt", "ruby", "s", "samp", "search", "section", "select", "shadow", "slot", "small", "source", "spacer", "span", "strike", "strong", "style", "sub", "summary", "sup", "table", "tbody", "td", "template", "textarea", "tfoot", "th", "thead", "time", "tr", "track", "tt", "u", "ul", "var", "video", "wbr"]);
const svg$1 = freeze(["svg", "a", "altglyph", "altglyphdef", "altglyphitem", "animatecolor", "animatemotion", "animatetransform", "circle", "clippath", "defs", "desc", "ellipse", "enterkeyhint", "exportparts", "filter", "font", "g", "glyph", "glyphref", "hkern", "image", "inputmode", "line", "lineargradient", "marker", "mask", "metadata", "mpath", "part", "path", "pattern", "polygon", "polyline", "radialgradient", "rect", "stop", "style", "switch", "symbol", "text", "textpath", "title", "tref", "tspan", "view", "vkern"]);
const svgFilters = freeze(["feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix", "feDiffuseLighting", "feDisplacementMap", "feDistantLight", "feDropShadow", "feFlood", "feFuncA", "feFuncB", "feFuncG", "feFuncR", "feGaussianBlur", "feImage", "feMerge", "feMergeNode", "feMorphology", "feOffset", "fePointLight", "feSpecularLighting", "feSpotLight", "feTile", "feTurbulence"]);
const svgDisallowed = freeze(["animate", "color-profile", "cursor", "discard", "font-face", "font-face-format", "font-face-name", "font-face-src", "font-face-uri", "foreignobject", "hatch", "hatchpath", "mesh", "meshgradient", "meshpatch", "meshrow", "missing-glyph", "script", "set", "solidcolor", "unknown", "use"]);
const mathMl$1 = freeze(["math", "menclose", "merror", "mfenced", "mfrac", "mglyph", "mi", "mlabeledtr", "mmultiscripts", "mn", "mo", "mover", "mpadded", "mphantom", "mroot", "mrow", "ms", "mspace", "msqrt", "mstyle", "msub", "msup", "msubsup", "mtable", "mtd", "mtext", "mtr", "munder", "munderover", "mprescripts"]);
const mathMlDisallowed = freeze(["maction", "maligngroup", "malignmark", "mlongdiv", "mscarries", "mscarry", "msgroup", "mstack", "msline", "msrow", "semantics", "annotation", "annotation-xml", "mprescripts", "none"]);
const text = freeze(["#text"]);
const html = freeze(["accept", "action", "align", "alt", "autocapitalize", "autocomplete", "autopictureinpicture", "autoplay", "background", "bgcolor", "border", "capture", "cellpadding", "cellspacing", "checked", "cite", "class", "clear", "color", "cols", "colspan", "command", "commandfor", "controls", "controlslist", "coords", "crossorigin", "datetime", "decoding", "default", "dir", "disabled", "disablepictureinpicture", "disableremoteplayback", "download", "draggable", "enctype", "enterkeyhint", "exportparts", "face", "for", "headers", "height", "hidden", "high", "href", "hreflang", "id", "inert", "inputmode", "integrity", "ismap", "kind", "label", "lang", "list", "loading", "loop", "low", "max", "maxlength", "media", "method", "min", "minlength", "multiple", "muted", "name", "nonce", "noshade", "novalidate", "nowrap", "open", "optimum", "part", "pattern", "placeholder", "playsinline", "popover", "popovertarget", "popovertargetaction", "poster", "preload", "pubdate", "radiogroup", "readonly", "rel", "required", "rev", "reversed", "role", "rows", "rowspan", "spellcheck", "scope", "selected", "shape", "size", "sizes", "slot", "span", "srclang", "start", "src", "srcset", "step", "style", "summary", "tabindex", "title", "translate", "type", "usemap", "valign", "value", "width", "wrap", "xmlns"]);
const svg = freeze(["accent-height", "accumulate", "additive", "alignment-baseline", "amplitude", "ascent", "attributename", "attributetype", "azimuth", "basefrequency", "baseline-shift", "begin", "bias", "by", "class", "clip", "clippathunits", "clip-path", "clip-rule", "color", "color-interpolation", "color-interpolation-filters", "color-profile", "color-rendering", "cx", "cy", "d", "dx", "dy", "diffuseconstant", "direction", "display", "divisor", "dur", "edgemode", "elevation", "end", "exponent", "fill", "fill-opacity", "fill-rule", "filter", "filterunits", "flood-color", "flood-opacity", "font-family", "font-size", "font-size-adjust", "font-stretch", "font-style", "font-variant", "font-weight", "fx", "fy", "g1", "g2", "glyph-name", "glyphref", "gradientunits", "gradienttransform", "height", "href", "id", "image-rendering", "in", "in2", "intercept", "k", "k1", "k2", "k3", "k4", "kerning", "keypoints", "keysplines", "keytimes", "lang", "lengthadjust", "letter-spacing", "kernelmatrix", "kernelunitlength", "lighting-color", "local", "marker-end", "marker-mid", "marker-start", "markerheight", "markerunits", "markerwidth", "maskcontentunits", "maskunits", "max", "mask", "mask-type", "media", "method", "mode", "min", "name", "numoctaves", "offset", "operator", "opacity", "order", "orient", "orientation", "origin", "overflow", "paint-order", "path", "pathlength", "patterncontentunits", "patterntransform", "patternunits", "points", "preservealpha", "preserveaspectratio", "primitiveunits", "r", "rx", "ry", "radius", "refx", "refy", "repeatcount", "repeatdur", "restart", "result", "rotate", "scale", "seed", "shape-rendering", "slope", "specularconstant", "specularexponent", "spreadmethod", "startoffset", "stddeviation", "stitchtiles", "stop-color", "stop-opacity", "stroke-dasharray", "stroke-dashoffset", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-opacity", "stroke", "stroke-width", "style", "surfacescale", "systemlanguage", "tabindex", "tablevalues", "targetx", "targety", "transform", "transform-origin", "text-anchor", "text-decoration", "text-rendering", "textlength", "type", "u1", "u2", "unicode", "values", "viewbox", "visibility", "version", "vert-adv-y", "vert-origin-x", "vert-origin-y", "width", "word-spacing", "wrap", "writing-mode", "xchannelselector", "ychannelselector", "x", "x1", "x2", "xmlns", "y", "y1", "y2", "z", "zoomandpan"]);
const mathMl = freeze(["accent", "accentunder", "align", "bevelled", "close", "columnalign", "columnlines", "columnspacing", "columnspan", "denomalign", "depth", "dir", "display", "displaystyle", "encoding", "fence", "frame", "height", "href", "id", "largeop", "length", "linethickness", "lquote", "lspace", "mathbackground", "mathcolor", "mathsize", "mathvariant", "maxsize", "minsize", "movablelimits", "notation", "numalign", "open", "rowalign", "rowlines", "rowspacing", "rowspan", "rspace", "rquote", "scriptlevel", "scriptminsize", "scriptsizemultiplier", "selection", "separator", "separators", "stretchy", "subscriptshift", "supscriptshift", "symmetric", "voffset", "width", "xmlns"]);
const xml = freeze(["xlink:href", "xml:id", "xlink:title", "xml:space", "xmlns:xlink"]);
const MUSTACHE_EXPR = seal(/{{[\w\W]*|^[\w\W]*}}/g);
const ERB_EXPR = seal(/<%[\w\W]*|^[\w\W]*%>/g);
const TMPLIT_EXPR = seal(/\${[\w\W]*/g);
const DATA_ATTR = seal(/^data-[\-\w.\u00B7-\uFFFF]+$/);
const ARIA_ATTR = seal(/^aria-[\-\w]+$/);
const IS_ALLOWED_URI = seal(
  /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i
  // eslint-disable-line no-useless-escape
);
const IS_SCRIPT_OR_DATA = seal(/^(?:\w+script|data):/i);
const ATTR_WHITESPACE = seal(
  /[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g
  // eslint-disable-line no-control-regex
);
const DOCTYPE_NAME = seal(/^html$/i);
const CUSTOM_ELEMENT = seal(/^[a-z][.\w]*(-[.\w]+)+$/i);
const ELEMENT_MARKUP_PROBE = seal(/<[/\w!]/g);
const COMMENT_MARKUP_PROBE = seal(/<[/\w]/g);
const FALLBACK_TAG_CLOSE = seal(/<\/no(script|embed|frames)/i);
const SELF_CLOSING_TAG = seal(/\/>/i);
const NODE_TYPE = {
  element: 1,
  attribute: 2,
  text: 3,
  cdataSection: 4,
  entityReference: 5,
  // Deprecated
  entityNode: 6,
  // Deprecated
  processingInstruction: 7,
  comment: 8,
  document: 9,
  documentType: 10,
  documentFragment: 11,
  notation: 12
  // Deprecated
};
const getGlobal = function getGlobal2() {
  return typeof window === "undefined" ? null : window;
};
const _createTrustedTypesPolicy = function _createTrustedTypesPolicy2(trustedTypes, purifyHostElement) {
  if (typeof trustedTypes !== "object" || typeof trustedTypes.createPolicy !== "function") {
    return null;
  }
  let suffix = null;
  const ATTR_NAME = "data-tt-policy-suffix";
  if (purifyHostElement && purifyHostElement.hasAttribute(ATTR_NAME)) {
    suffix = purifyHostElement.getAttribute(ATTR_NAME);
  }
  const policyName = "dompurify" + (suffix ? "#" + suffix : "");
  try {
    return trustedTypes.createPolicy(policyName, {
      createHTML(html2) {
        return html2;
      },
      createScriptURL(scriptUrl) {
        return scriptUrl;
      }
    });
  } catch (_) {
    console.warn("TrustedTypes policy " + policyName + " could not be created.");
    return null;
  }
};
const _createHooksMap = function _createHooksMap2() {
  return {
    afterSanitizeAttributes: [],
    afterSanitizeElements: [],
    afterSanitizeShadowDOM: [],
    beforeSanitizeAttributes: [],
    beforeSanitizeElements: [],
    beforeSanitizeShadowDOM: [],
    uponSanitizeAttribute: [],
    uponSanitizeElement: [],
    uponSanitizeShadowNode: []
  };
};
const _resolveSetOption = function _resolveSetOption2(cfg, key, fallback, options) {
  return objectHasOwnProperty(cfg, key) && arrayIsArray(cfg[key]) ? addToSet(options.base ? clone(options.base) : {}, cfg[key], options.transform) : fallback;
};
function createDOMPurify() {
  let window2 = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : getGlobal();
  const DOMPurify = (root) => createDOMPurify(root);
  DOMPurify.version = "3.4.11";
  DOMPurify.removed = [];
  if (!window2 || !window2.document || window2.document.nodeType !== NODE_TYPE.document || !window2.Element) {
    DOMPurify.isSupported = false;
    return DOMPurify;
  }
  let document2 = window2.document;
  const originalDocument = document2;
  const currentScript = originalDocument.currentScript;
  window2.DocumentFragment;
  const HTMLTemplateElement = window2.HTMLTemplateElement, Node = window2.Node, Element = window2.Element, NodeFilter = window2.NodeFilter, _window$NamedNodeMap = window2.NamedNodeMap;
  _window$NamedNodeMap === void 0 ? window2.NamedNodeMap || window2.MozNamedAttrMap : _window$NamedNodeMap;
  window2.HTMLFormElement;
  const DOMParser = window2.DOMParser, trustedTypes = window2.trustedTypes;
  const ElementPrototype = Element.prototype;
  const cloneNode = lookupGetter(ElementPrototype, "cloneNode");
  const remove = lookupGetter(ElementPrototype, "remove");
  const getNextSibling = lookupGetter(ElementPrototype, "nextSibling");
  const getChildNodes = lookupGetter(ElementPrototype, "childNodes");
  const getParentNode = lookupGetter(ElementPrototype, "parentNode");
  const getShadowRoot = lookupGetter(ElementPrototype, "shadowRoot");
  const getAttributes = lookupGetter(ElementPrototype, "attributes");
  const getNodeType = Node && Node.prototype ? lookupGetter(Node.prototype, "nodeType") : null;
  const getNodeName = Node && Node.prototype ? lookupGetter(Node.prototype, "nodeName") : null;
  if (typeof HTMLTemplateElement === "function") {
    const template = document2.createElement("template");
    if (template.content && template.content.ownerDocument) {
      document2 = template.content.ownerDocument;
    }
  }
  let trustedTypesPolicy;
  let emptyHTML = "";
  let defaultTrustedTypesPolicy;
  let defaultTrustedTypesPolicyResolved = false;
  let IN_TRUSTED_TYPES_POLICY = 0;
  const _assertNotInTrustedTypesPolicy = function _assertNotInTrustedTypesPolicy2() {
    if (IN_TRUSTED_TYPES_POLICY > 0) {
      throw typeErrorCreate('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.');
    }
  };
  const _createTrustedHTML = function _createTrustedHTML2(html2) {
    _assertNotInTrustedTypesPolicy();
    IN_TRUSTED_TYPES_POLICY++;
    try {
      return trustedTypesPolicy.createHTML(html2);
    } finally {
      IN_TRUSTED_TYPES_POLICY--;
    }
  };
  const _createTrustedScriptURL = function _createTrustedScriptURL2(scriptUrl) {
    _assertNotInTrustedTypesPolicy();
    IN_TRUSTED_TYPES_POLICY++;
    try {
      return trustedTypesPolicy.createScriptURL(scriptUrl);
    } finally {
      IN_TRUSTED_TYPES_POLICY--;
    }
  };
  const _getDefaultTrustedTypesPolicy = function _getDefaultTrustedTypesPolicy2() {
    if (!defaultTrustedTypesPolicyResolved) {
      defaultTrustedTypesPolicy = _createTrustedTypesPolicy(trustedTypes, currentScript);
      defaultTrustedTypesPolicyResolved = true;
    }
    return defaultTrustedTypesPolicy;
  };
  const _document = document2, implementation = _document.implementation, createNodeIterator = _document.createNodeIterator, createDocumentFragment = _document.createDocumentFragment, getElementsByTagName = _document.getElementsByTagName;
  const importNode = originalDocument.importNode;
  let hooks = _createHooksMap();
  DOMPurify.isSupported = typeof entries === "function" && typeof getParentNode === "function" && implementation && implementation.createHTMLDocument !== void 0;
  const MUSTACHE_EXPR$1 = MUSTACHE_EXPR, ERB_EXPR$1 = ERB_EXPR, TMPLIT_EXPR$1 = TMPLIT_EXPR, DATA_ATTR$1 = DATA_ATTR, ARIA_ATTR$1 = ARIA_ATTR, IS_SCRIPT_OR_DATA$1 = IS_SCRIPT_OR_DATA, ATTR_WHITESPACE$1 = ATTR_WHITESPACE, CUSTOM_ELEMENT$1 = CUSTOM_ELEMENT;
  let IS_ALLOWED_URI$1 = IS_ALLOWED_URI;
  let ALLOWED_TAGS = null;
  const DEFAULT_ALLOWED_TAGS = addToSet({}, [...html$1, ...svg$1, ...svgFilters, ...mathMl$1, ...text]);
  let ALLOWED_ATTR = null;
  const DEFAULT_ALLOWED_ATTR = addToSet({}, [...html, ...svg, ...mathMl, ...xml]);
  let CUSTOM_ELEMENT_HANDLING = Object.seal(create(null, {
    tagNameCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    },
    attributeNameCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    },
    allowCustomizedBuiltInElements: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: false
    }
  }));
  let FORBID_TAGS = null;
  let FORBID_ATTR = null;
  const EXTRA_ELEMENT_HANDLING = Object.seal(create(null, {
    tagCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    },
    attributeCheck: {
      writable: true,
      configurable: false,
      enumerable: true,
      value: null
    }
  }));
  let ALLOW_ARIA_ATTR = true;
  let ALLOW_DATA_ATTR = true;
  let ALLOW_UNKNOWN_PROTOCOLS = false;
  let ALLOW_SELF_CLOSE_IN_ATTR = true;
  let SAFE_FOR_TEMPLATES = false;
  let SAFE_FOR_XML = true;
  let WHOLE_DOCUMENT = false;
  let SET_CONFIG = false;
  let SET_CONFIG_ALLOWED_TAGS = null;
  let SET_CONFIG_ALLOWED_ATTR = null;
  let FORCE_BODY = false;
  let RETURN_DOM = false;
  let RETURN_DOM_FRAGMENT = false;
  let RETURN_TRUSTED_TYPE = false;
  let SANITIZE_DOM = true;
  let SANITIZE_NAMED_PROPS = false;
  const SANITIZE_NAMED_PROPS_PREFIX = "user-content-";
  let KEEP_CONTENT = true;
  let IN_PLACE = false;
  let USE_PROFILES = {};
  let FORBID_CONTENTS = null;
  const DEFAULT_FORBID_CONTENTS = addToSet({}, [
    "annotation-xml",
    "audio",
    "colgroup",
    "desc",
    "foreignobject",
    "head",
    "iframe",
    "math",
    "mi",
    "mn",
    "mo",
    "ms",
    "mtext",
    "noembed",
    "noframes",
    "noscript",
    "plaintext",
    "script",
    // <selectedcontent> mirrors the selected <option>'s subtree, cloned by
    // the UA (customizable <select>) — including any on* handlers — and the
    // engine re-mirrors synchronously whenever a removal changes which
    // option/selectedcontent is current, even inside DOMPurify's inert
    // DOMParser document. Hoisting its children on removal re-inserts a fresh
    // mirror target ahead of the walk, which the engine refills, looping
    // forever (DoS) and amplifying output. Dropping its content on removal
    // (rather than hoisting) breaks that cascade; the content is a duplicate
    // of the option, which is sanitized on its own. See campaign-3 F1/F6.
    "selectedcontent",
    "style",
    "svg",
    "template",
    "thead",
    "title",
    "video",
    "xmp"
  ]);
  let DATA_URI_TAGS = null;
  const DEFAULT_DATA_URI_TAGS = addToSet({}, ["audio", "video", "img", "source", "image", "track"]);
  let URI_SAFE_ATTRIBUTES = null;
  const DEFAULT_URI_SAFE_ATTRIBUTES = addToSet({}, ["alt", "class", "for", "id", "label", "name", "pattern", "placeholder", "role", "summary", "title", "value", "style", "xmlns"]);
  const MATHML_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
  const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
  let NAMESPACE = HTML_NAMESPACE;
  let IS_EMPTY_INPUT = false;
  let ALLOWED_NAMESPACES = null;
  const DEFAULT_ALLOWED_NAMESPACES = addToSet({}, [MATHML_NAMESPACE, SVG_NAMESPACE, HTML_NAMESPACE], stringToString);
  const DEFAULT_MATHML_TEXT_INTEGRATION_POINTS = freeze(["mi", "mo", "mn", "ms", "mtext"]);
  let MATHML_TEXT_INTEGRATION_POINTS = addToSet({}, DEFAULT_MATHML_TEXT_INTEGRATION_POINTS);
  const DEFAULT_HTML_INTEGRATION_POINTS = freeze(["annotation-xml"]);
  let HTML_INTEGRATION_POINTS = addToSet({}, DEFAULT_HTML_INTEGRATION_POINTS);
  const COMMON_SVG_AND_HTML_ELEMENTS = addToSet({}, ["title", "style", "font", "a", "script"]);
  let PARSER_MEDIA_TYPE = null;
  const SUPPORTED_PARSER_MEDIA_TYPES = ["application/xhtml+xml", "text/html"];
  const DEFAULT_PARSER_MEDIA_TYPE = "text/html";
  let transformCaseFunc = null;
  let CONFIG = null;
  const formElement = document2.createElement("form");
  const isRegexOrFunction = function isRegexOrFunction2(testValue) {
    return testValue instanceof RegExp || testValue instanceof Function;
  };
  const _parseConfig = function _parseConfig2() {
    let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    if (CONFIG && CONFIG === cfg) {
      return;
    }
    if (!cfg || typeof cfg !== "object") {
      cfg = {};
    }
    cfg = clone(cfg);
    PARSER_MEDIA_TYPE = // eslint-disable-next-line unicorn/prefer-includes
    SUPPORTED_PARSER_MEDIA_TYPES.indexOf(cfg.PARSER_MEDIA_TYPE) === -1 ? DEFAULT_PARSER_MEDIA_TYPE : cfg.PARSER_MEDIA_TYPE;
    transformCaseFunc = PARSER_MEDIA_TYPE === "application/xhtml+xml" ? stringToString : stringToLowerCase;
    ALLOWED_TAGS = _resolveSetOption(cfg, "ALLOWED_TAGS", DEFAULT_ALLOWED_TAGS, {
      transform: transformCaseFunc
    });
    ALLOWED_ATTR = _resolveSetOption(cfg, "ALLOWED_ATTR", DEFAULT_ALLOWED_ATTR, {
      transform: transformCaseFunc
    });
    ALLOWED_NAMESPACES = _resolveSetOption(cfg, "ALLOWED_NAMESPACES", DEFAULT_ALLOWED_NAMESPACES, {
      transform: stringToString
    });
    URI_SAFE_ATTRIBUTES = _resolveSetOption(cfg, "ADD_URI_SAFE_ATTR", DEFAULT_URI_SAFE_ATTRIBUTES, {
      transform: transformCaseFunc,
      base: DEFAULT_URI_SAFE_ATTRIBUTES
    });
    DATA_URI_TAGS = _resolveSetOption(cfg, "ADD_DATA_URI_TAGS", DEFAULT_DATA_URI_TAGS, {
      transform: transformCaseFunc,
      base: DEFAULT_DATA_URI_TAGS
    });
    FORBID_CONTENTS = _resolveSetOption(cfg, "FORBID_CONTENTS", DEFAULT_FORBID_CONTENTS, {
      transform: transformCaseFunc
    });
    FORBID_TAGS = _resolveSetOption(cfg, "FORBID_TAGS", clone({}), {
      transform: transformCaseFunc
    });
    FORBID_ATTR = _resolveSetOption(cfg, "FORBID_ATTR", clone({}), {
      transform: transformCaseFunc
    });
    USE_PROFILES = objectHasOwnProperty(cfg, "USE_PROFILES") ? cfg.USE_PROFILES && typeof cfg.USE_PROFILES === "object" ? clone(cfg.USE_PROFILES) : cfg.USE_PROFILES : false;
    ALLOW_ARIA_ATTR = cfg.ALLOW_ARIA_ATTR !== false;
    ALLOW_DATA_ATTR = cfg.ALLOW_DATA_ATTR !== false;
    ALLOW_UNKNOWN_PROTOCOLS = cfg.ALLOW_UNKNOWN_PROTOCOLS || false;
    ALLOW_SELF_CLOSE_IN_ATTR = cfg.ALLOW_SELF_CLOSE_IN_ATTR !== false;
    SAFE_FOR_TEMPLATES = cfg.SAFE_FOR_TEMPLATES || false;
    SAFE_FOR_XML = cfg.SAFE_FOR_XML !== false;
    WHOLE_DOCUMENT = cfg.WHOLE_DOCUMENT || false;
    RETURN_DOM = cfg.RETURN_DOM || false;
    RETURN_DOM_FRAGMENT = cfg.RETURN_DOM_FRAGMENT || false;
    RETURN_TRUSTED_TYPE = cfg.RETURN_TRUSTED_TYPE || false;
    FORCE_BODY = cfg.FORCE_BODY || false;
    SANITIZE_DOM = cfg.SANITIZE_DOM !== false;
    SANITIZE_NAMED_PROPS = cfg.SANITIZE_NAMED_PROPS || false;
    KEEP_CONTENT = cfg.KEEP_CONTENT !== false;
    IN_PLACE = cfg.IN_PLACE || false;
    IS_ALLOWED_URI$1 = isRegex(cfg.ALLOWED_URI_REGEXP) ? cfg.ALLOWED_URI_REGEXP : IS_ALLOWED_URI;
    NAMESPACE = typeof cfg.NAMESPACE === "string" ? cfg.NAMESPACE : HTML_NAMESPACE;
    MATHML_TEXT_INTEGRATION_POINTS = objectHasOwnProperty(cfg, "MATHML_TEXT_INTEGRATION_POINTS") && cfg.MATHML_TEXT_INTEGRATION_POINTS && typeof cfg.MATHML_TEXT_INTEGRATION_POINTS === "object" ? clone(cfg.MATHML_TEXT_INTEGRATION_POINTS) : addToSet({}, DEFAULT_MATHML_TEXT_INTEGRATION_POINTS);
    HTML_INTEGRATION_POINTS = objectHasOwnProperty(cfg, "HTML_INTEGRATION_POINTS") && cfg.HTML_INTEGRATION_POINTS && typeof cfg.HTML_INTEGRATION_POINTS === "object" ? clone(cfg.HTML_INTEGRATION_POINTS) : addToSet({}, DEFAULT_HTML_INTEGRATION_POINTS);
    const customElementHandling = objectHasOwnProperty(cfg, "CUSTOM_ELEMENT_HANDLING") && cfg.CUSTOM_ELEMENT_HANDLING && typeof cfg.CUSTOM_ELEMENT_HANDLING === "object" ? clone(cfg.CUSTOM_ELEMENT_HANDLING) : create(null);
    CUSTOM_ELEMENT_HANDLING = create(null);
    if (objectHasOwnProperty(customElementHandling, "tagNameCheck") && isRegexOrFunction(customElementHandling.tagNameCheck)) {
      CUSTOM_ELEMENT_HANDLING.tagNameCheck = customElementHandling.tagNameCheck;
    }
    if (objectHasOwnProperty(customElementHandling, "attributeNameCheck") && isRegexOrFunction(customElementHandling.attributeNameCheck)) {
      CUSTOM_ELEMENT_HANDLING.attributeNameCheck = customElementHandling.attributeNameCheck;
    }
    if (objectHasOwnProperty(customElementHandling, "allowCustomizedBuiltInElements") && typeof customElementHandling.allowCustomizedBuiltInElements === "boolean") {
      CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements = customElementHandling.allowCustomizedBuiltInElements;
    }
    seal(CUSTOM_ELEMENT_HANDLING);
    if (SAFE_FOR_TEMPLATES) {
      ALLOW_DATA_ATTR = false;
    }
    if (RETURN_DOM_FRAGMENT) {
      RETURN_DOM = true;
    }
    if (USE_PROFILES) {
      ALLOWED_TAGS = addToSet({}, text);
      ALLOWED_ATTR = create(null);
      if (USE_PROFILES.html === true) {
        addToSet(ALLOWED_TAGS, html$1);
        addToSet(ALLOWED_ATTR, html);
      }
      if (USE_PROFILES.svg === true) {
        addToSet(ALLOWED_TAGS, svg$1);
        addToSet(ALLOWED_ATTR, svg);
        addToSet(ALLOWED_ATTR, xml);
      }
      if (USE_PROFILES.svgFilters === true) {
        addToSet(ALLOWED_TAGS, svgFilters);
        addToSet(ALLOWED_ATTR, svg);
        addToSet(ALLOWED_ATTR, xml);
      }
      if (USE_PROFILES.mathMl === true) {
        addToSet(ALLOWED_TAGS, mathMl$1);
        addToSet(ALLOWED_ATTR, mathMl);
        addToSet(ALLOWED_ATTR, xml);
      }
    }
    EXTRA_ELEMENT_HANDLING.tagCheck = null;
    EXTRA_ELEMENT_HANDLING.attributeCheck = null;
    if (objectHasOwnProperty(cfg, "ADD_TAGS")) {
      if (typeof cfg.ADD_TAGS === "function") {
        EXTRA_ELEMENT_HANDLING.tagCheck = cfg.ADD_TAGS;
      } else if (arrayIsArray(cfg.ADD_TAGS)) {
        if (ALLOWED_TAGS === DEFAULT_ALLOWED_TAGS) {
          ALLOWED_TAGS = clone(ALLOWED_TAGS);
        }
        addToSet(ALLOWED_TAGS, cfg.ADD_TAGS, transformCaseFunc);
      }
    }
    if (objectHasOwnProperty(cfg, "ADD_ATTR")) {
      if (typeof cfg.ADD_ATTR === "function") {
        EXTRA_ELEMENT_HANDLING.attributeCheck = cfg.ADD_ATTR;
      } else if (arrayIsArray(cfg.ADD_ATTR)) {
        if (ALLOWED_ATTR === DEFAULT_ALLOWED_ATTR) {
          ALLOWED_ATTR = clone(ALLOWED_ATTR);
        }
        addToSet(ALLOWED_ATTR, cfg.ADD_ATTR, transformCaseFunc);
      }
    }
    if (objectHasOwnProperty(cfg, "ADD_URI_SAFE_ATTR") && arrayIsArray(cfg.ADD_URI_SAFE_ATTR)) {
      addToSet(URI_SAFE_ATTRIBUTES, cfg.ADD_URI_SAFE_ATTR, transformCaseFunc);
    }
    if (objectHasOwnProperty(cfg, "FORBID_CONTENTS") && arrayIsArray(cfg.FORBID_CONTENTS)) {
      if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) {
        FORBID_CONTENTS = clone(FORBID_CONTENTS);
      }
      addToSet(FORBID_CONTENTS, cfg.FORBID_CONTENTS, transformCaseFunc);
    }
    if (objectHasOwnProperty(cfg, "ADD_FORBID_CONTENTS") && arrayIsArray(cfg.ADD_FORBID_CONTENTS)) {
      if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) {
        FORBID_CONTENTS = clone(FORBID_CONTENTS);
      }
      addToSet(FORBID_CONTENTS, cfg.ADD_FORBID_CONTENTS, transformCaseFunc);
    }
    if (KEEP_CONTENT) {
      ALLOWED_TAGS["#text"] = true;
    }
    if (WHOLE_DOCUMENT) {
      addToSet(ALLOWED_TAGS, ["html", "head", "body"]);
    }
    if (ALLOWED_TAGS.table) {
      addToSet(ALLOWED_TAGS, ["tbody"]);
      delete FORBID_TAGS.tbody;
    }
    if (cfg.TRUSTED_TYPES_POLICY) {
      if (typeof cfg.TRUSTED_TYPES_POLICY.createHTML !== "function") {
        throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');
      }
      if (typeof cfg.TRUSTED_TYPES_POLICY.createScriptURL !== "function") {
        throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');
      }
      const previousTrustedTypesPolicy = trustedTypesPolicy;
      trustedTypesPolicy = cfg.TRUSTED_TYPES_POLICY;
      try {
        emptyHTML = _createTrustedHTML("");
      } catch (error) {
        trustedTypesPolicy = previousTrustedTypesPolicy;
        throw error;
      }
    } else if (cfg.TRUSTED_TYPES_POLICY === null) {
      trustedTypesPolicy = void 0;
      emptyHTML = "";
    } else {
      if (trustedTypesPolicy === void 0) {
        trustedTypesPolicy = _getDefaultTrustedTypesPolicy();
      }
      if (trustedTypesPolicy && typeof emptyHTML === "string") {
        emptyHTML = _createTrustedHTML("");
      }
    }
    if (freeze) {
      freeze(cfg);
    }
    CONFIG = cfg;
  };
  const ALL_SVG_TAGS = addToSet({}, [...svg$1, ...svgFilters, ...svgDisallowed]);
  const ALL_MATHML_TAGS = addToSet({}, [...mathMl$1, ...mathMlDisallowed]);
  const _checkSvgNamespace = function _checkSvgNamespace2(tagName, parent, parentTagName) {
    if (parent.namespaceURI === HTML_NAMESPACE) {
      return tagName === "svg";
    }
    if (parent.namespaceURI === MATHML_NAMESPACE) {
      return tagName === "svg" && (parentTagName === "annotation-xml" || MATHML_TEXT_INTEGRATION_POINTS[parentTagName]);
    }
    return Boolean(ALL_SVG_TAGS[tagName]);
  };
  const _checkMathMlNamespace = function _checkMathMlNamespace2(tagName, parent, parentTagName) {
    if (parent.namespaceURI === HTML_NAMESPACE) {
      return tagName === "math";
    }
    if (parent.namespaceURI === SVG_NAMESPACE) {
      return tagName === "math" && HTML_INTEGRATION_POINTS[parentTagName];
    }
    return Boolean(ALL_MATHML_TAGS[tagName]);
  };
  const _checkHtmlNamespace = function _checkHtmlNamespace2(tagName, parent, parentTagName) {
    if (parent.namespaceURI === SVG_NAMESPACE && !HTML_INTEGRATION_POINTS[parentTagName]) {
      return false;
    }
    if (parent.namespaceURI === MATHML_NAMESPACE && !MATHML_TEXT_INTEGRATION_POINTS[parentTagName]) {
      return false;
    }
    return !ALL_MATHML_TAGS[tagName] && (COMMON_SVG_AND_HTML_ELEMENTS[tagName] || !ALL_SVG_TAGS[tagName]);
  };
  const _checkValidNamespace = function _checkValidNamespace2(element) {
    let parent = getParentNode(element);
    if (!parent || !parent.tagName) {
      parent = {
        namespaceURI: NAMESPACE,
        tagName: "template"
      };
    }
    const tagName = stringToLowerCase(element.tagName);
    const parentTagName = stringToLowerCase(parent.tagName);
    if (!ALLOWED_NAMESPACES[element.namespaceURI]) {
      return false;
    }
    if (element.namespaceURI === SVG_NAMESPACE) {
      return _checkSvgNamespace(tagName, parent, parentTagName);
    }
    if (element.namespaceURI === MATHML_NAMESPACE) {
      return _checkMathMlNamespace(tagName, parent, parentTagName);
    }
    if (element.namespaceURI === HTML_NAMESPACE) {
      return _checkHtmlNamespace(tagName, parent, parentTagName);
    }
    if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && ALLOWED_NAMESPACES[element.namespaceURI]) {
      return true;
    }
    return false;
  };
  const _forceRemove = function _forceRemove2(node) {
    arrayPush(DOMPurify.removed, {
      element: node
    });
    try {
      getParentNode(node).removeChild(node);
    } catch (_) {
      remove(node);
      if (!getParentNode(node)) {
        throw typeErrorCreate("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");
      }
    }
  };
  const _neutralizeRoot = function _neutralizeRoot2(root) {
    const childNodes = getChildNodes(root);
    if (childNodes) {
      const snapshot = [];
      arrayForEach(childNodes, (child) => {
        arrayPush(snapshot, child);
      });
      arrayForEach(snapshot, (child) => {
        try {
          remove(child);
        } catch (_) {
        }
      });
    }
    const attributes = getAttributes(root);
    if (attributes) {
      for (let i = attributes.length - 1; i >= 0; --i) {
        const attribute = attributes[i];
        const name = attribute && attribute.name;
        if (typeof name === "string") {
          try {
            root.removeAttribute(name);
          } catch (_) {
          }
        }
      }
    }
  };
  const _removeAttribute = function _removeAttribute2(name, element) {
    try {
      arrayPush(DOMPurify.removed, {
        attribute: element.getAttributeNode(name),
        from: element
      });
    } catch (_) {
      arrayPush(DOMPurify.removed, {
        attribute: null,
        from: element
      });
    }
    element.removeAttribute(name);
    if (name === "is") {
      if (RETURN_DOM || RETURN_DOM_FRAGMENT) {
        try {
          _forceRemove(element);
        } catch (_) {
        }
      } else {
        try {
          element.setAttribute(name, "");
        } catch (_) {
        }
      }
    }
  };
  const _stripDisallowedAttributes = function _stripDisallowedAttributes2(element) {
    const attributes = getAttributes(element);
    if (!attributes) {
      return;
    }
    for (let i = attributes.length - 1; i >= 0; --i) {
      const attribute = attributes[i];
      const name = attribute && attribute.name;
      if (typeof name !== "string" || ALLOWED_ATTR[transformCaseFunc(name)]) {
        continue;
      }
      try {
        element.removeAttribute(name);
      } catch (_) {
      }
    }
  };
  const _neutralizeSubtree = function _neutralizeSubtree2(root) {
    const stack = [root];
    while (stack.length > 0) {
      const node = stack.pop();
      const nodeType = getNodeType ? getNodeType(node) : node.nodeType;
      if (nodeType === NODE_TYPE.element) {
        _stripDisallowedAttributes(node);
      }
      const childNodes = getChildNodes(node);
      if (childNodes) {
        for (let i = childNodes.length - 1; i >= 0; --i) {
          stack.push(childNodes[i]);
        }
      }
    }
  };
  const _initDocument = function _initDocument2(dirty) {
    let doc = null;
    let leadingWhitespace = null;
    if (FORCE_BODY) {
      dirty = "<remove></remove>" + dirty;
    } else {
      const matches = stringMatch(dirty, /^[\r\n\t ]+/);
      leadingWhitespace = matches && matches[0];
    }
    if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && NAMESPACE === HTML_NAMESPACE) {
      dirty = '<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>' + dirty + "</body></html>";
    }
    const dirtyPayload = trustedTypesPolicy ? _createTrustedHTML(dirty) : dirty;
    if (NAMESPACE === HTML_NAMESPACE) {
      try {
        doc = new DOMParser().parseFromString(dirtyPayload, PARSER_MEDIA_TYPE);
      } catch (_) {
      }
    }
    if (!doc || !doc.documentElement) {
      doc = implementation.createDocument(NAMESPACE, "template", null);
      try {
        doc.documentElement.innerHTML = IS_EMPTY_INPUT ? emptyHTML : dirtyPayload;
      } catch (_) {
      }
    }
    const body = doc.body || doc.documentElement;
    if (dirty && leadingWhitespace) {
      body.insertBefore(document2.createTextNode(leadingWhitespace), body.childNodes[0] || null);
    }
    if (NAMESPACE === HTML_NAMESPACE) {
      return getElementsByTagName.call(doc, WHOLE_DOCUMENT ? "html" : "body")[0];
    }
    return WHOLE_DOCUMENT ? doc.documentElement : body;
  };
  const _createNodeIterator = function _createNodeIterator2(root) {
    return createNodeIterator.call(
      root.ownerDocument || root,
      root,
      // eslint-disable-next-line no-bitwise
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION,
      null
    );
  };
  const _stripTemplateExpressions = function _stripTemplateExpressions2(value) {
    value = stringReplace(value, MUSTACHE_EXPR$1, " ");
    value = stringReplace(value, ERB_EXPR$1, " ");
    value = stringReplace(value, TMPLIT_EXPR$1, " ");
    return value;
  };
  const _scrubTemplateExpressions2 = function _scrubTemplateExpressions(node) {
    var _node$querySelectorAl;
    node.normalize();
    const walker = createNodeIterator.call(
      node.ownerDocument || node,
      node,
      // eslint-disable-next-line no-bitwise
      NodeFilter.SHOW_TEXT | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_CDATA_SECTION | NodeFilter.SHOW_PROCESSING_INSTRUCTION,
      null
    );
    let currentNode = walker.nextNode();
    while (currentNode) {
      currentNode.data = _stripTemplateExpressions(currentNode.data);
      currentNode = walker.nextNode();
    }
    const templates = (_node$querySelectorAl = node.querySelectorAll) === null || _node$querySelectorAl === void 0 ? void 0 : _node$querySelectorAl.call(node, "template");
    if (templates) {
      arrayForEach(templates, (tmpl) => {
        if (_isDocumentFragment(tmpl.content)) {
          _scrubTemplateExpressions2(tmpl.content);
        }
      });
    }
  };
  const _isClobbered = function _isClobbered2(element) {
    const realTagName = getNodeName ? getNodeName(element) : null;
    if (typeof realTagName !== "string") {
      return false;
    }
    if (transformCaseFunc(realTagName) !== "form") {
      return false;
    }
    return typeof element.nodeName !== "string" || typeof element.textContent !== "string" || typeof element.removeChild !== "function" || // Realm-safe NamedNodeMap detection: equality against the cached
    // prototype getter. Clobbered .attributes (e.g. <input name="attributes">)
    // makes the direct read diverge from the cached read; a clean form
    // (same-realm OR foreign-realm) has both reads pointing at the same
    // canonical NamedNodeMap.
    element.attributes !== getAttributes(element) || typeof element.removeAttribute !== "function" || typeof element.setAttribute !== "function" || typeof element.namespaceURI !== "string" || typeof element.insertBefore !== "function" || typeof element.hasChildNodes !== "function" || // NodeType clobbering probe. Cached Node.prototype.nodeType getter
    // returns the integer 1 for any Element regardless of realm; direct
    // read on a clobbered form (e.g. <input name="nodeType">) returns
    // the named child element. Cheap addition — nodeType is read from
    // an internal slot, no serialization cost — and removes a residual
    // clobbering surface used by several mXSS / PI / comment branches
    // in _sanitizeElements that compare currentNode.nodeType directly.
    element.nodeType !== getNodeType(element) || // HTMLFormElement has [LegacyOverrideBuiltIns]: a descendant named
    // "childNodes" shadows the prototype getter. Direct reads of
    // form.childNodes from a clobbered form return the named child
    // instead of the real NodeList, so any walk that reads it directly
    // skips the form's real children. Compare the direct read to the
    // cached Node.prototype getter — when the form's named-property
    // getter intercepts the read, the two values differ and we flag
    // the form. This catches every clobbering child type (input,
    // select, etc.) regardless of whether the named child happens to
    // carry a numeric .length, which a typeof-based probe would miss
    // (e.g. HTMLSelectElement.length is a defined unsigned-long).
    element.childNodes !== getChildNodes(element);
  };
  const _isDocumentFragment = function _isDocumentFragment2(value) {
    if (!getNodeType || typeof value !== "object" || value === null) {
      return false;
    }
    try {
      return getNodeType(value) === NODE_TYPE.documentFragment;
    } catch (_) {
      return false;
    }
  };
  const _isNode = function _isNode2(value) {
    if (!getNodeType || typeof value !== "object" || value === null) {
      return false;
    }
    try {
      return typeof getNodeType(value) === "number";
    } catch (_) {
      return false;
    }
  };
  function _executeHooks(hooks2, currentNode, data) {
    if (hooks2.length === 0) {
      return;
    }
    arrayForEach(hooks2, (hook) => {
      hook.call(DOMPurify, currentNode, data, CONFIG);
    });
  }
  const _isUnsafeNode = function _isUnsafeNode2(currentNode, tagName) {
    if (SAFE_FOR_XML && currentNode.hasChildNodes() && !_isNode(currentNode.firstElementChild) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.innerHTML)) {
      return true;
    }
    if (SAFE_FOR_XML && currentNode.namespaceURI === HTML_NAMESPACE && tagName === "style" && _isNode(currentNode.firstElementChild)) {
      return true;
    }
    if (currentNode.nodeType === NODE_TYPE.processingInstruction) {
      return true;
    }
    if (SAFE_FOR_XML && currentNode.nodeType === NODE_TYPE.comment && regExpTest(COMMENT_MARKUP_PROBE, currentNode.data)) {
      return true;
    }
    return false;
  };
  const _sanitizeDisallowedNode = function _sanitizeDisallowedNode2(currentNode, tagName) {
    if (!FORBID_TAGS[tagName] && _isBasicCustomElement(tagName)) {
      if (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, tagName)) {
        return false;
      }
      if (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(tagName)) {
        return false;
      }
    }
    if (KEEP_CONTENT && !FORBID_CONTENTS[tagName]) {
      const parentNode = getParentNode(currentNode);
      const childNodes = getChildNodes(currentNode);
      if (childNodes && parentNode) {
        const childCount = childNodes.length;
        for (let i = childCount - 1; i >= 0; --i) {
          const hoisted = IN_PLACE ? childNodes[i] : cloneNode(childNodes[i], true);
          parentNode.insertBefore(hoisted, getNextSibling(currentNode));
        }
      }
    }
    _forceRemove(currentNode);
    return true;
  };
  const _sanitizeElements = function _sanitizeElements2(currentNode) {
    _executeHooks(hooks.beforeSanitizeElements, currentNode, null);
    if (_isClobbered(currentNode)) {
      _forceRemove(currentNode);
      return true;
    }
    const tagName = transformCaseFunc(getNodeName ? getNodeName(currentNode) : currentNode.nodeName);
    _executeHooks(hooks.uponSanitizeElement, currentNode, {
      tagName,
      allowedTags: ALLOWED_TAGS
    });
    if (_isUnsafeNode(currentNode, tagName)) {
      _forceRemove(currentNode);
      return true;
    }
    if (FORBID_TAGS[tagName] || !(EXTRA_ELEMENT_HANDLING.tagCheck instanceof Function && EXTRA_ELEMENT_HANDLING.tagCheck(tagName)) && !ALLOWED_TAGS[tagName]) {
      return _sanitizeDisallowedNode(currentNode, tagName);
    }
    const nt = getNodeType ? getNodeType(currentNode) : currentNode.nodeType;
    if (nt === NODE_TYPE.element && !_checkValidNamespace(currentNode)) {
      _forceRemove(currentNode);
      return true;
    }
    if ((tagName === "noscript" || tagName === "noembed" || tagName === "noframes") && regExpTest(FALLBACK_TAG_CLOSE, currentNode.innerHTML)) {
      _forceRemove(currentNode);
      return true;
    }
    if (SAFE_FOR_TEMPLATES && currentNode.nodeType === NODE_TYPE.text) {
      const content = _stripTemplateExpressions(currentNode.textContent);
      if (currentNode.textContent !== content) {
        arrayPush(DOMPurify.removed, {
          element: currentNode.cloneNode()
        });
        currentNode.textContent = content;
      }
    }
    _executeHooks(hooks.afterSanitizeElements, currentNode, null);
    return false;
  };
  const _isValidAttribute = function _isValidAttribute2(lcTag, lcName, value) {
    if (FORBID_ATTR[lcName]) {
      return false;
    }
    if (SANITIZE_DOM && (lcName === "id" || lcName === "name") && (value in document2 || value in formElement)) {
      return false;
    }
    const nameIsPermitted = ALLOWED_ATTR[lcName] || EXTRA_ELEMENT_HANDLING.attributeCheck instanceof Function && EXTRA_ELEMENT_HANDLING.attributeCheck(lcName, lcTag);
    if (ALLOW_DATA_ATTR && regExpTest(DATA_ATTR$1, lcName)) ;
    else if (ALLOW_ARIA_ATTR && regExpTest(ARIA_ATTR$1, lcName)) ;
    else if (!nameIsPermitted) {
      if (
        // First condition does a very basic check if a) it's basically a valid custom element tagname AND
        // b) if the tagName passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.tagNameCheck
        // and c) if the attribute name passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.attributeNameCheck
        _isBasicCustomElement(lcTag) && (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, lcTag) || CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(lcTag)) && (CUSTOM_ELEMENT_HANDLING.attributeNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.attributeNameCheck, lcName) || CUSTOM_ELEMENT_HANDLING.attributeNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.attributeNameCheck(lcName, lcTag)) || // Alternative, second condition checks if it's an `is`-attribute, AND
        // the value passes whatever the user has configured for CUSTOM_ELEMENT_HANDLING.tagNameCheck
        lcName === "is" && CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements && (CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof RegExp && regExpTest(CUSTOM_ELEMENT_HANDLING.tagNameCheck, value) || CUSTOM_ELEMENT_HANDLING.tagNameCheck instanceof Function && CUSTOM_ELEMENT_HANDLING.tagNameCheck(value))
      ) ;
      else {
        return false;
      }
    } else if (URI_SAFE_ATTRIBUTES[lcName]) ;
    else if (regExpTest(IS_ALLOWED_URI$1, stringReplace(value, ATTR_WHITESPACE$1, ""))) ;
    else if ((lcName === "src" || lcName === "xlink:href" || lcName === "href") && lcTag !== "script" && stringIndexOf(value, "data:") === 0 && DATA_URI_TAGS[lcTag]) ;
    else if (ALLOW_UNKNOWN_PROTOCOLS && !regExpTest(IS_SCRIPT_OR_DATA$1, stringReplace(value, ATTR_WHITESPACE$1, ""))) ;
    else if (value) {
      return false;
    } else ;
    return true;
  };
  const RESERVED_CUSTOM_ELEMENT_NAMES = addToSet({}, ["annotation-xml", "color-profile", "font-face", "font-face-format", "font-face-name", "font-face-src", "font-face-uri", "missing-glyph"]);
  const _isBasicCustomElement = function _isBasicCustomElement2(tagName) {
    return !RESERVED_CUSTOM_ELEMENT_NAMES[stringToLowerCase(tagName)] && regExpTest(CUSTOM_ELEMENT$1, tagName);
  };
  const _applyTrustedTypesToAttribute = function _applyTrustedTypesToAttribute2(lcTag, lcName, namespaceURI, value) {
    if (trustedTypesPolicy && typeof trustedTypes === "object" && typeof trustedTypes.getAttributeType === "function" && !namespaceURI) {
      switch (trustedTypes.getAttributeType(lcTag, lcName)) {
        case "TrustedHTML": {
          return _createTrustedHTML(value);
        }
        case "TrustedScriptURL": {
          return _createTrustedScriptURL(value);
        }
      }
    }
    return value;
  };
  const _setAttributeValue = function _setAttributeValue2(currentNode, name, namespaceURI, value) {
    try {
      if (namespaceURI) {
        currentNode.setAttributeNS(namespaceURI, name, value);
      } else {
        currentNode.setAttribute(name, value);
      }
      if (_isClobbered(currentNode)) {
        _forceRemove(currentNode);
      } else {
        arrayPop(DOMPurify.removed);
      }
    } catch (_) {
      _removeAttribute(name, currentNode);
    }
  };
  const _sanitizeAttributes = function _sanitizeAttributes2(currentNode) {
    _executeHooks(hooks.beforeSanitizeAttributes, currentNode, null);
    const attributes = currentNode.attributes;
    if (!attributes || _isClobbered(currentNode)) {
      return;
    }
    const hookEvent = {
      attrName: "",
      attrValue: "",
      keepAttr: true,
      allowedAttributes: ALLOWED_ATTR,
      forceKeepAttr: void 0
    };
    let l = attributes.length;
    const lcTag = transformCaseFunc(currentNode.nodeName);
    while (l--) {
      const attr = attributes[l];
      const name = attr.name, namespaceURI = attr.namespaceURI, attrValue = attr.value;
      const lcName = transformCaseFunc(name);
      const initValue = attrValue;
      let value = name === "value" ? initValue : stringTrim(initValue);
      hookEvent.attrName = lcName;
      hookEvent.attrValue = value;
      hookEvent.keepAttr = true;
      hookEvent.forceKeepAttr = void 0;
      _executeHooks(hooks.uponSanitizeAttribute, currentNode, hookEvent);
      value = hookEvent.attrValue;
      if (SANITIZE_NAMED_PROPS && (lcName === "id" || lcName === "name") && stringIndexOf(value, SANITIZE_NAMED_PROPS_PREFIX) !== 0) {
        _removeAttribute(name, currentNode);
        value = SANITIZE_NAMED_PROPS_PREFIX + value;
      }
      if (SAFE_FOR_XML && regExpTest(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i, value)) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (lcName === "attributename" && stringMatch(value, "href")) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (hookEvent.forceKeepAttr) {
        continue;
      }
      if (!hookEvent.keepAttr) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (!ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value)) {
        _removeAttribute(name, currentNode);
        continue;
      }
      if (SAFE_FOR_TEMPLATES) {
        value = _stripTemplateExpressions(value);
      }
      if (!_isValidAttribute(lcTag, lcName, value)) {
        _removeAttribute(name, currentNode);
        continue;
      }
      value = _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value);
      if (value !== initValue) {
        _setAttributeValue(currentNode, name, namespaceURI, value);
      }
    }
    _executeHooks(hooks.afterSanitizeAttributes, currentNode, null);
  };
  const _sanitizeShadowDOM2 = function _sanitizeShadowDOM(fragment) {
    let shadowNode = null;
    const shadowIterator = _createNodeIterator(fragment);
    _executeHooks(hooks.beforeSanitizeShadowDOM, fragment, null);
    while (shadowNode = shadowIterator.nextNode()) {
      _executeHooks(hooks.uponSanitizeShadowNode, shadowNode, null);
      _sanitizeElements(shadowNode);
      _sanitizeAttributes(shadowNode);
      if (_isDocumentFragment(shadowNode.content)) {
        _sanitizeShadowDOM2(shadowNode.content);
      }
      const shadowNodeType = getNodeType ? getNodeType(shadowNode) : shadowNode.nodeType;
      if (shadowNodeType === NODE_TYPE.element) {
        const innerSr = getShadowRoot(shadowNode);
        if (_isDocumentFragment(innerSr)) {
          _sanitizeAttachedShadowRoots(innerSr);
          _sanitizeShadowDOM2(innerSr);
        }
      }
    }
    _executeHooks(hooks.afterSanitizeShadowDOM, fragment, null);
  };
  const _sanitizeAttachedShadowRoots = function _sanitizeAttachedShadowRoots2(root) {
    const stack = [{
      node: root,
      shadow: null
    }];
    while (stack.length > 0) {
      const item = stack.pop();
      if (item.shadow) {
        _sanitizeShadowDOM2(item.shadow);
        continue;
      }
      const node = item.node;
      const nodeType = getNodeType ? getNodeType(node) : node.nodeType;
      const isElement = nodeType === NODE_TYPE.element;
      const childNodes = getChildNodes(node);
      if (childNodes) {
        for (let i = childNodes.length - 1; i >= 0; --i) {
          stack.push({
            node: childNodes[i],
            shadow: null
          });
        }
      }
      if (isElement) {
        const rootName = getNodeName ? getNodeName(node) : null;
        if (typeof rootName === "string" && transformCaseFunc(rootName) === "template") {
          const content = node.content;
          if (_isDocumentFragment(content)) {
            stack.push({
              node: content,
              shadow: null
            });
          }
        }
      }
      if (isElement) {
        const sr = getShadowRoot(node);
        if (_isDocumentFragment(sr)) {
          stack.push({
            node: null,
            shadow: sr
          }, {
            node: sr,
            shadow: null
          });
        }
      }
    }
  };
  DOMPurify.sanitize = function(dirty) {
    let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
    let body = null;
    let importedNode = null;
    let currentNode = null;
    let returnNode = null;
    IS_EMPTY_INPUT = !dirty;
    if (IS_EMPTY_INPUT) {
      dirty = "<!-->";
    }
    if (typeof dirty !== "string" && !_isNode(dirty)) {
      dirty = stringifyValue(dirty);
      if (typeof dirty !== "string") {
        throw typeErrorCreate("dirty is not a string, aborting");
      }
    }
    if (!DOMPurify.isSupported) {
      return dirty;
    }
    if (SET_CONFIG) {
      ALLOWED_TAGS = SET_CONFIG_ALLOWED_TAGS;
      ALLOWED_ATTR = SET_CONFIG_ALLOWED_ATTR;
    } else {
      _parseConfig(cfg);
    }
    if (hooks.uponSanitizeElement.length > 0 || hooks.uponSanitizeAttribute.length > 0) {
      ALLOWED_TAGS = clone(ALLOWED_TAGS);
    }
    if (hooks.uponSanitizeAttribute.length > 0) {
      ALLOWED_ATTR = clone(ALLOWED_ATTR);
    }
    DOMPurify.removed = [];
    const inPlace = IN_PLACE && typeof dirty !== "string" && _isNode(dirty);
    if (inPlace) {
      const nn = getNodeName ? getNodeName(dirty) : dirty.nodeName;
      if (typeof nn === "string") {
        const tagName = transformCaseFunc(nn);
        if (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName]) {
          throw typeErrorCreate("root node is forbidden and cannot be sanitized in-place");
        }
      }
      if (_isClobbered(dirty)) {
        throw typeErrorCreate("root node is clobbered and cannot be sanitized in-place");
      }
      try {
        _sanitizeAttachedShadowRoots(dirty);
      } catch (error) {
        _neutralizeRoot(dirty);
        throw error;
      }
    } else if (_isNode(dirty)) {
      body = _initDocument("<!---->");
      importedNode = body.ownerDocument.importNode(dirty, true);
      if (importedNode.nodeType === NODE_TYPE.element && importedNode.nodeName === "BODY") {
        body = importedNode;
      } else if (importedNode.nodeName === "HTML") {
        body = importedNode;
      } else {
        body.appendChild(importedNode);
      }
      _sanitizeAttachedShadowRoots(importedNode);
    } else {
      if (!RETURN_DOM && !SAFE_FOR_TEMPLATES && !WHOLE_DOCUMENT && // eslint-disable-next-line unicorn/prefer-includes
      dirty.indexOf("<") === -1) {
        return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(dirty) : dirty;
      }
      body = _initDocument(dirty);
      if (!body) {
        return RETURN_DOM ? null : RETURN_TRUSTED_TYPE ? emptyHTML : "";
      }
    }
    if (body && FORCE_BODY) {
      _forceRemove(body.firstChild);
    }
    const nodeIterator = _createNodeIterator(inPlace ? dirty : body);
    try {
      while (currentNode = nodeIterator.nextNode()) {
        _sanitizeElements(currentNode);
        _sanitizeAttributes(currentNode);
        if (_isDocumentFragment(currentNode.content)) {
          _sanitizeShadowDOM2(currentNode.content);
        }
      }
    } catch (error) {
      if (inPlace) {
        _neutralizeRoot(dirty);
      }
      throw error;
    }
    if (inPlace) {
      arrayForEach(DOMPurify.removed, (entry) => {
        if (entry.element) {
          _neutralizeSubtree(entry.element);
        }
      });
      if (SAFE_FOR_TEMPLATES) {
        _scrubTemplateExpressions2(dirty);
      }
      return dirty;
    }
    if (RETURN_DOM) {
      if (SAFE_FOR_TEMPLATES) {
        _scrubTemplateExpressions2(body);
      }
      if (RETURN_DOM_FRAGMENT) {
        returnNode = createDocumentFragment.call(body.ownerDocument);
        while (body.firstChild) {
          returnNode.appendChild(body.firstChild);
        }
      } else {
        returnNode = body;
      }
      if (ALLOWED_ATTR.shadowroot || ALLOWED_ATTR.shadowrootmode) {
        returnNode = importNode.call(originalDocument, returnNode, true);
      }
      return returnNode;
    }
    let serializedHTML = WHOLE_DOCUMENT ? body.outerHTML : body.innerHTML;
    if (WHOLE_DOCUMENT && ALLOWED_TAGS["!doctype"] && body.ownerDocument && body.ownerDocument.doctype && body.ownerDocument.doctype.name && regExpTest(DOCTYPE_NAME, body.ownerDocument.doctype.name)) {
      serializedHTML = "<!DOCTYPE " + body.ownerDocument.doctype.name + ">\n" + serializedHTML;
    }
    if (SAFE_FOR_TEMPLATES) {
      serializedHTML = _stripTemplateExpressions(serializedHTML);
    }
    return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(serializedHTML) : serializedHTML;
  };
  DOMPurify.setConfig = function() {
    let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    _parseConfig(cfg);
    SET_CONFIG = true;
    SET_CONFIG_ALLOWED_TAGS = ALLOWED_TAGS;
    SET_CONFIG_ALLOWED_ATTR = ALLOWED_ATTR;
  };
  DOMPurify.clearConfig = function() {
    CONFIG = null;
    SET_CONFIG = false;
    SET_CONFIG_ALLOWED_TAGS = null;
    SET_CONFIG_ALLOWED_ATTR = null;
    trustedTypesPolicy = defaultTrustedTypesPolicy;
    emptyHTML = "";
  };
  DOMPurify.isValidAttribute = function(tag, attr, value) {
    if (!CONFIG) {
      _parseConfig({});
    }
    const lcTag = transformCaseFunc(tag);
    const lcName = transformCaseFunc(attr);
    return _isValidAttribute(lcTag, lcName, value);
  };
  DOMPurify.addHook = function(entryPoint, hookFunction) {
    if (typeof hookFunction !== "function") {
      return;
    }
    if (!objectHasOwnProperty(hooks, entryPoint)) {
      return;
    }
    arrayPush(hooks[entryPoint], hookFunction);
  };
  DOMPurify.removeHook = function(entryPoint, hookFunction) {
    if (!objectHasOwnProperty(hooks, entryPoint)) {
      return void 0;
    }
    if (hookFunction !== void 0) {
      const index = arrayLastIndexOf(hooks[entryPoint], hookFunction);
      return index === -1 ? void 0 : arraySplice(hooks[entryPoint], index, 1)[0];
    }
    return arrayPop(hooks[entryPoint]);
  };
  DOMPurify.removeHooks = function(entryPoint) {
    if (!objectHasOwnProperty(hooks, entryPoint)) {
      return;
    }
    hooks[entryPoint] = [];
  };
  DOMPurify.removeAllHooks = function() {
    hooks = _createHooksMap();
  };
  return DOMPurify;
}
var purify = createDOMPurify();
const DEFAULT_LINK_COLOR = "#FF4C00";
const SAFE_SKU_PATTERN = /^[\w.-]+$/;
function skuAttr(sku) {
  return sku && SAFE_SKU_PATTERN.test(sku) ? ` data-omniguide-sku="${sku}"` : "";
}
const PRICE_MARKER = /\[price sku="([^"\]\n]+)"(?: role="(\w+)")?\]([^[\]\n<>]*)\[\/price\]/g;
const SLOT_ROLES = /* @__PURE__ */ new Set(["current", "was"]);
const PRICE_LEFTOVER = /\[price sku="[^"\]\n]*"(?: role="\w+")?\]|\[\/price\]/g;
const SLOT_TOKEN = /\uE000(\d+)\uE001/g;
function escapeAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function slotHtml(sku, role, text2) {
  const roleAttr = role === "was" ? ' data-omniguide-answer-role="was"' : "";
  const textAttr = ` data-omniguide-answer-text="${escapeAttr(text2)}"`;
  return `<data data-omniguide-answer-price="${escapeAttr(sku)}"${roleAttr}${textAttr}>${escapeAttr(text2)}</data>`;
}
function priceMarkersAsTokens(content) {
  const slots2 = [];
  const text2 = content.replace(PRICE_MARKER, (_match, sku, role, amount) => {
    if (role !== void 0 && !SLOT_ROLES.has(role)) return amount;
    slots2.push(slotHtml(sku, role, amount));
    return `${slots2.length - 1}`;
  }).replace(PRICE_LEFTOVER, "");
  return { text: text2, slots: slots2 };
}
function tokensAsSlots(html2, slots2) {
  return html2.replace(SLOT_TOKEN, (_match, index) => slots2[Number(index)] ?? "");
}
function parseMarkdown(content, options = {}) {
  if (!content) return content;
  const linkColor = options.linkColor ?? DEFAULT_LINK_COLOR;
  const shouldSanitize = options.sanitize !== false;
  const productUrls = options.productUrls ?? {};
  const productNames = options.productNames ?? {};
  const requireCorrectUrls = options.requireCorrectUrls ?? false;
  const skuByUrl = {};
  const ambiguousUrls = /* @__PURE__ */ new Set();
  for (const [sku, url] of Object.entries(productUrls)) {
    if (!url) continue;
    if (ambiguousUrls.has(url)) continue;
    if (url in skuByUrl) {
      delete skuByUrl[url];
      ambiguousUrls.add(url);
      continue;
    }
    skuByUrl[url] = String(sku);
  }
  const priced = priceMarkersAsTokens(content);
  let result = priced.text;
  result = result.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, linkText, originalUrl) => {
    if (originalUrl.startsWith("sku=")) {
      return match;
    }
    const skuMatch = linkText.match(/\(SKU:\s*(\d+)\)|SKU:\s*(\d+)/i);
    if (skuMatch) {
      const sku = skuMatch[1] ?? skuMatch[2] ?? "";
      const correctUrl = productUrls[String(sku)] ?? productUrls[sku];
      const cleanName = linkText.replace(/\s*\(SKU:\s*\d+\)/i, "").replace(/\s*SKU:\s*\d+/i, "").trim();
      const displayName = productNames[String(sku)] ?? productNames[sku] ?? cleanName;
      const linkStyle = `color: ${linkColor}; text-decoration: underline; font-weight: 500; cursor: pointer;`;
      const finalUrl = correctUrl ?? originalUrl;
      if (requireCorrectUrls && !correctUrl) {
        const pendingStyle = `color: ${linkColor}; font-weight: 500; opacity: 0.7;`;
        return `<span style="${pendingStyle}">${displayName}</span>`;
      }
      return `<a href="${finalUrl}"${skuAttr(sku)} style="${linkStyle}">${displayName}</a>`;
    }
    return match;
  });
  result = result.replace(/\[product\s+sku=['"]([^'"]+)['"]\]([^[]+)\[\/product\]/g, (_match, sku, productName) => {
    const productUrl = productUrls[String(sku)] ?? productUrls[sku];
    const displayName = productNames[String(sku)] ?? productNames[sku] ?? productName.trim();
    const linkStyle = `color: ${linkColor}; text-decoration: underline; font-weight: 500; cursor: pointer;`;
    if (!productUrl) {
      return displayName;
    }
    return `<a href="${productUrl}"${skuAttr(sku)} style="${linkStyle}">${displayName}</a>`;
  });
  result = result.replace(/\[([^\]]+)\]\(sku=['"]([^'"]+)['"]\)/g, (_match, productName, sku) => {
    const productUrl = productUrls[String(sku)] ?? productUrls[sku];
    const displayName = productNames[String(sku)] ?? productNames[sku] ?? productName.trim();
    const linkStyle = `color: ${linkColor}; text-decoration: underline; font-weight: 500; cursor: pointer;`;
    if (!productUrl) {
      return displayName;
    }
    return `<a href="${productUrl}"${skuAttr(sku)} style="${linkStyle}">${displayName}</a>`;
  });
  result = result.replace(/\[(.+?)\s+SKU:\s*(\d+)\]/g, (_match, productName, sku) => {
    const productUrl = productUrls[String(sku)] ?? productUrls[sku];
    const displayName = productNames[String(sku)] ?? productNames[sku] ?? productName.trim();
    const linkStyle = `color: ${linkColor}; text-decoration: underline; font-weight: 500; cursor: pointer;`;
    if (!productUrl) {
      return displayName;
    }
    return `<a href="${productUrl}"${skuAttr(sku)} style="${linkStyle}">${displayName}</a>`;
  });
  result = result.replace(/\[product[^\]]*\]([^[]*)\[\/product\]/gi, "$1");
  result = result.replace(/\[([^\]]+)\]\((?!sku=)([^)]+)\)/g, (_match, text2, url) => {
    const invalidPathPattern = /^\/(URL|url|undefined|null|#|about:)/i;
    if (invalidPathPattern.test(url)) {
      return `<strong>${text2}</strong>`;
    }
    const linkStyle = `color: ${linkColor}; text-decoration: underline;`;
    return `<a href="${url}"${skuAttr(skuByUrl[url])} style="${linkStyle}">${text2}</a>`;
  });
  result = result.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  result = result.replace(/`([^`]+)`/g, '<code style="background: #f0f0f0; padding: 2px 6px; border-radius: 4px; font-family: monospace;">$1</code>');
  const UL_STYLE = "margin: 8px 0; padding-left: 20px;";
  const OL_STYLE = "margin: 8px 0; padding-left: 24px;";
  const HEADING_STYLE = "margin: 12px 0 4px; font-size: 1em; line-height: inherit; font-weight: 700; font-style: normal; font-family: inherit; color: inherit; text-transform: none; letter-spacing: normal;";
  const lines = result.split("\n");
  const blocks = [];
  let root = null;
  let sub = null;
  let paraBuf = [];
  const renderList = (list) => {
    const style = list.tag === "ul" ? UL_STYLE : OL_STYLE;
    const items = list.items.map((it) => `<li>${it}</li>`).join("");
    return `<${list.tag} style="${style}">${items}</${list.tag}>`;
  };
  const flushSub = () => {
    if (!sub || !root || root.items.length === 0) {
      sub = null;
      return;
    }
    const lastIdx = root.items.length - 1;
    root.items[lastIdx] = root.items[lastIdx] + renderList(sub);
    sub = null;
  };
  const flushRoot = () => {
    flushSub();
    if (!root) return;
    blocks.push(renderList(root));
    root = null;
  };
  const flushPara = () => {
    if (paraBuf.length === 0) return;
    blocks.push(`<p>${paraBuf.join("<br>")}</p>`);
    paraBuf = [];
  };
  const appendItem = (tag, content2) => {
    if (!root) {
      root = { tag, items: [content2] };
      return;
    }
    if (sub) {
      if (sub.tag === tag) {
        sub.items.push(content2);
      } else {
        flushSub();
        root.items.push(content2);
      }
      return;
    }
    if (root.tag === tag) {
      root.items.push(content2);
    } else {
      sub = { tag, items: [content2] };
    }
  };
  for (const rawLine of lines) {
    const ulMatch = rawLine.match(/^\s*[-*]\s+(.+)$/);
    const olMatch = rawLine.match(/^\s*\d+\.\s+(.+)$/);
    const headingMatch = rawLine.match(/^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
    const isBlank = rawLine.trim() === "";
    if (headingMatch) {
      flushPara();
      flushRoot();
      const level = Math.min(headingMatch[1].length + 3, 6);
      blocks.push(`<h${level} style="${HEADING_STYLE}">${headingMatch[2]}</h${level}>`);
    } else if (ulMatch) {
      flushPara();
      appendItem("ul", ulMatch[1]);
    } else if (olMatch) {
      flushPara();
      appendItem("ol", olMatch[1]);
    } else if (isBlank) {
      flushPara();
    } else {
      flushRoot();
      paraBuf.push(rawLine);
    }
  }
  flushPara();
  flushRoot();
  result = blocks.join("");
  result = result.replace(new RegExp("(?<!\\w)\\*([^*]+)\\*(?!\\w)", "g"), "<em>$1</em>");
  result = result.replace(new RegExp("(?<!\\w)_([^_]+)_(?!\\w)", "g"), "<em>$1</em>");
  result = tokensAsSlots(result, priced.slots);
  if (shouldSanitize) {
    result = purify.sanitize(result, {
      ALLOWED_TAGS: ["p", "br", "strong", "em", "u", "a", "ul", "ol", "li", "code", "h4", "h5", "h6", "data"],
      ALLOWED_ATTR: [
        "href",
        "target",
        "rel",
        "style",
        "data-omniguide-sku",
        "data-omniguide-answer-price",
        "data-omniguide-answer-role",
        "data-omniguide-answer-text"
      ]
    });
  }
  return result;
}
function parseMarkdownToHtml(content, options = {}) {
  const html2 = parseMarkdown(content, options);
  return { __html: html2 || "" };
}
function UseCaseRatings({ useCases = [], maxItems = 4 }) {
  const t = useT();
  if (useCases.length === 0) return null;
  const rows = [...useCases].sort((a, b) => a.name.localeCompare(b.name)).slice(0, maxItems);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-use-cases__container" }, rows.map(({ name, score }) => {
    const filled = Math.round(Math.max(0, Math.min(10, score)) / 2);
    return /* @__PURE__ */ React.createElement("div", { key: name, className: "omniguide-cr-use-cases__row" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-use-cases__label" }, name), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-use-cases__score", role: "img", "aria-label": t("guide.useCaseScore", { score: filled }) }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-use-cases__segments", "aria-hidden": "true" }, [1, 2, 3, 4, 5].map((n) => /* @__PURE__ */ React.createElement("span", { key: n, className: "omniguide-cr-use-cases__segment", "data-done": n <= filled || void 0 }))), filled, " / 5"));
  }));
}
const BANNER_ID = "omniguide-preview-banner";
function PreviewBanner() {
  const [dismissed, setDismissed] = useState(false);
  const bannerRef = useRef(null);
  const previewUrl = getPreviewApiUrl();
  let displayHost = previewUrl ?? "";
  try {
    displayHost = new URL(previewUrl).hostname;
  } catch {
  }
  const isDuplicate = typeof document !== "undefined" && document.getElementById(BANNER_ID) !== null && document.getElementById(BANNER_ID) !== bannerRef.current;
  useLayoutEffect(() => {
    if (dismissed || isDuplicate || !bannerRef.current) {
      document.body.style.paddingTop = "";
      return;
    }
    const height = bannerRef.current.getBoundingClientRect().height;
    document.body.style.paddingTop = `${height}px`;
    return () => {
      document.body.style.paddingTop = "";
    };
  }, [dismissed, isDuplicate]);
  if (dismissed || isDuplicate) return null;
  const handleDeactivate = () => {
    clearPreviewApiUrl();
    window.location.reload();
  };
  const handleDismiss = () => {
    setDismissed(true);
  };
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      id: BANNER_ID,
      ref: bannerRef,
      style: {
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        padding: "8px 40px 8px 16px",
        backgroundColor: "#f59e0b",
        color: "#000",
        fontSize: "13px",
        fontWeight: 600,
        boxShadow: "0 2px 8px rgba(0,0,0,0.15)"
      }
    },
    /* @__PURE__ */ React.createElement("span", null, "PREVIEW MODE: ", displayHost),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: handleDeactivate,
        style: {
          padding: "3px 10px",
          fontSize: "12px",
          fontWeight: 600,
          backgroundColor: "#000",
          color: "#f59e0b",
          border: "none",
          borderRadius: "4px",
          cursor: "pointer"
        }
      },
      "Deactivate"
    ),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: handleDismiss,
        "aria-label": "Dismiss preview banner",
        style: {
          position: "absolute",
          right: "10px",
          top: "50%",
          transform: "translateY(-50%)",
          padding: "0",
          width: "20px",
          height: "20px",
          lineHeight: "20px",
          fontSize: "16px",
          fontWeight: 700,
          backgroundColor: "transparent",
          color: "#000",
          border: "none",
          cursor: "pointer",
          opacity: 0.6
        }
      },
      "✕"
    )
  );
}
const defaultContextValue = {
  config: {
    websiteId: "",
    apiBaseUrl: "",
    aiSearchStoreUrl: "",
    features: {
      search: false,
      productFit: false,
      categoryGuide: false,
      discoveryQuestions: false
    }
  },
  platformAdapter: NullPlatformAdapter,
  storageAdapter: new LocalStorageAdapter(),
  isInitialized: false,
  components: {}
};
const OmniguideContext = createContext(defaultContextValue);
function useOmniguideContext() {
  const context = useContext(OmniguideContext);
  if (!context.isInitialized) {
    logger.warn("useOmniguideContext called outside of OmniguideProvider or provider not initialized");
  }
  return context;
}
function useStoreCurrency() {
  var _a;
  return (_a = useContext(OmniguideContext).config.ui) == null ? void 0 : _a.currency;
}
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;
function useUiI18n(ui, memory) {
  const staged = useRef(false);
  if (!staged.current) {
    staged.current = true;
    if (ui) stageUiI18n(ui, memory);
  }
  useBeforePaint(() => {
    if (ui) applyUiI18n(ui, memory);
  }, [ui, memory]);
}
function usePriceOverridesConfig(priceOverrides) {
  const staged = useRef(false);
  if (!staged.current) {
    staged.current = true;
    if (priceOverrides) stagePriceOverrides(priceOverrides);
  }
  useBeforePaint(() => {
    if (!priceOverrides) return;
    configurePriceOverrides(priceOverrides);
    publishPriceOverrides();
  }, [priceOverrides]);
}
function OmniguideProvider({
  config,
  platformAdapter,
  storageAdapter,
  components,
  children
}) {
  var _a;
  const storage = useMemo(() => storageAdapter ?? new LocalStorageAdapter(), [storageAdapter]);
  const { websiteId } = config;
  const recognizedLocaleKey = (_a = config.storageKeys) == null ? void 0 : _a.recognizedLocale;
  const memory = useMemo(
    () => localeMemory({ websiteId, storageKeys: { recognizedLocale: recognizedLocaleKey } }, storage),
    [websiteId, recognizedLocaleKey, storage]
  );
  useUiI18n(config.ui, memory);
  usePriceOverridesConfig(config.priceOverrides);
  const contextValue = useMemo(() => {
    var _a2, _b, _c;
    capturePageContext();
    if (((_a2 = config.ui) == null ? void 0 : _a2.wholePrices) !== void 0) setWholePrices(config.ui.wholePrices);
    const previewUrl = getPreviewApiUrl();
    const effectiveConfig = previewUrl ? { ...config, apiBaseUrl: previewUrl } : config;
    const urlSuffix = (_b = effectiveConfig.ui) == null ? void 0 : _b.urlSuffix;
    if (urlSuffix !== void 0) setCurrentPageSuffix(urlSuffix);
    const adapter = platformAdapter ?? NullPlatformAdapter;
    if (platformAdapter) {
      platformRegistry.register(platformAdapter);
    }
    const eventService = ensurePageEventService({
      apiBaseUrl: effectiveConfig.apiBaseUrl,
      websiteId: effectiveConfig.websiteId,
      consent: effectiveConfig.consent,
      sessionStorageKey: (_c = effectiveConfig.storageKeys) == null ? void 0 : _c.sessionId
    }) ?? void 0;
    const consentService = getConsentService() ?? void 0;
    const feedbackApi = effectiveConfig.apiBaseUrl ? createFeedbackAPI({
      apiBaseUrl: effectiveConfig.apiBaseUrl,
      websiteCode: effectiveConfig.websiteId,
      getSessionId: () => {
        var _a3;
        return getSessionId(effectiveConfig.websiteId) ?? storage.getItem(((_a3 = effectiveConfig.storageKeys) == null ? void 0 : _a3.sessionId) ?? DEFAULT_STORAGE_KEYS.sessionId);
      }
    }) : void 0;
    return {
      config: effectiveConfig,
      platformAdapter: adapter,
      storageAdapter: storage,
      isInitialized: true,
      feedbackApi,
      consentService,
      eventService,
      components: components ?? {}
    };
  }, [config, platformAdapter, storage, components]);
  const showPreviewBanner = isPreviewMode();
  return /* @__PURE__ */ React.createElement(OmniguideContext.Provider, { value: contextValue }, showPreviewBanner && /* @__PURE__ */ React.createElement(PreviewBanner, null), children);
}
function RetailComparedPrice({ sku, productId, price, retailPrice, priceCurrency, block }) {
  const t = useT();
  const currency = useStoreCurrency();
  const state = usePriceOverride({ sku, productId });
  const format = { currency };
  const priceClass = `${block}__price`;
  const retailClass = `${priceClass} ${priceClass}--original`;
  if (state.status === "overridden" && sku) {
    return /* @__PURE__ */ React.createElement(OverriddenPrice, { override: state.override, sku, format, currentClassName: priceClass, wasClassName: retailClass });
  }
  if (isForeign(priceCurrency, currency)) return /* @__PURE__ */ React.createElement(React.Fragment, null);
  const pending2 = state.status === "pending";
  const markdown = markdownOf({ price, retail_price: retailPrice });
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Price, { value: price, role: "current", sku, pending: pending2, format, className: priceClass }), (markdown == null ? void 0 : markdown.kind) === "msrp" ? /* @__PURE__ */ React.createElement(StruckPrice, { value: markdown.was, role: "msrp", label: t("price.was"), sku, pending: pending2, format, className: retailClass }) : null);
}
function isForeign(priceCurrency, pageCurrency) {
  return !!priceCurrency && !!pageCurrency && priceCurrency.toUpperCase() !== pageCurrency.toUpperCase();
}
function splitComplianceNote(note, summary) {
  const compliance = (note == null ? void 0 : note.trim()) || void 0;
  if (!compliance || !summary) return { compliance, body: summary };
  const lead = summary.trimStart();
  if (!lead.startsWith(compliance)) return { compliance, body: summary };
  return { compliance, body: lead.slice(compliance.length).trimStart() || void 0 };
}
const CheckIcon = () => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.25", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { d: "M20 6 9 17l-5-5" }));
function ReviewSummary({ summary, likes, count }) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__reviews" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__reviews-head" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__eyebrow" }, t("guide.reviewersSay")), count > 0 && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__reviews-basis" }, t("guide.reviewBasis", { count }))), summary && /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-card__reviews-text" }, summary), likes && likes.length > 0 && /* @__PURE__ */ React.createElement("ul", { className: "omniguide-cr-card__likes" }, likes.map((like) => /* @__PURE__ */ React.createElement("li", { key: like }, like))));
}
const CategoryProductCard = memo(function CategoryProductCard2({ product, index, fallbackImage = "", showProductTags = true, loading = false, onViewClick, fitLabel: fitLabel2, ctaLabel, showSummary = true }) {
  var _a, _b, _c, _d;
  const t = useT();
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const hasReviewText = !!(((_a = product == null ? void 0 : product.review_insights) == null ? void 0 : _a.summary) || ((_c = (_b = product == null ? void 0 : product.review_insights) == null ? void 0 : _b.likes) == null ? void 0 : _c.length));
  if (!product) return null;
  const {
    name,
    display_name,
    product_line,
    price,
    retail_price,
    url,
    path,
    image_url,
    imageUrl,
    defaultImage,
    tag,
    review_insights,
    brand,
    benefits = [],
    use_cases = [],
    why,
    summary,
    reasons = [],
    detail,
    compliance_note
  } = product;
  const displayName = name ?? display_name;
  const rawBrand = product_line ?? (brand == null ? void 0 : brand.name) ?? "";
  const brandName = rawBrand;
  const cleanDisplayName = rawBrand && displayName && displayName.toLowerCase().startsWith(rawBrand.toLowerCase() + " ") ? displayName.slice(rawBrand.length).trimStart() || displayName : displayName;
  const ownImageUrl = image_url ?? imageUrl ?? (defaultImage == null ? void 0 : defaultImage.url);
  const resolvedImageUrl = ownImageUrl ?? fallbackImage;
  const safeUrl = safeHref(url ?? path);
  const productUrl = safeUrl && addPageUrlSuffix(safeUrl);
  const resolvedPrice = typeof price === "object" ? price == null ? void 0 : price.value : price;
  const resolvedRetailPrice = typeof retail_price === "object" ? retail_price == null ? void 0 : retail_price.value : retail_price;
  const averageRating = (review_insights == null ? void 0 : review_insights.average_rating) ?? 0;
  const reviewCount = (review_insights == null ? void 0 : review_insights.review_count) ?? 0;
  const displayTag = showProductTags ? tag ?? { type: index === 0 ? "recommended" : "runner_up" } : null;
  const isTopPick = index === 0;
  const { compliance: complianceText, body: summaryBody } = splitComplianceNote(
    compliance_note,
    summary
  );
  const summaryText = showSummary ? summaryBody ?? why : void 0;
  const detailText = ((_d = splitComplianceNote(compliance_note, detail ?? (summary ? why : void 0)).body) == null ? void 0 : _d.trim()) || void 0;
  const reasonItems = (reasons.length > 0 ? reasons.map((r) => ({ label: r.label, value: r.value })) : benefits.map((b) => ({ value: b }))).filter((r) => r.value);
  const showImageSkeleton = loading && !ownImageUrl;
  const showBrandSkeleton = loading && !brandName;
  const showSummarySkeleton = showSummary && loading && !summaryText;
  const showReasonsSkeleton = loading && reasonItems.length === 0;
  const Cta = productUrl ? "a" : "button";
  return /* @__PURE__ */ React.createElement(
    "article",
    {
      className: `omniguide-cr-card${isTopPick ? " omniguide-cr-card--first" : ""}${loading ? " omniguide-cr-card--loading" : ""}`,
      "aria-busy": loading || void 0
    },
    /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__image-section" }, showImageSkeleton ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__image omniguide-cr-card__image--skeleton", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement(
      "img",
      {
        src: resolvedImageUrl,
        alt: cleanDisplayName,
        className: "omniguide-cr-card__image",
        onError: (e) => {
          if (fallbackImage) {
            e.target.src = fallbackImage;
          }
        }
      }
    ), displayTag && /* @__PURE__ */ React.createElement(ProductTag, { tag: displayTag, classPrefix: "omniguide-cr-card__badge" })),
    /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__body" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__content" }, /* @__PURE__ */ React.createElement(FlagBadges, { flags: product.flags, listClassName: "omniguide-flag-badges" }), brandName ? /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-card__brand" }, brandName) : showBrandSkeleton ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--eyebrow", "aria-hidden": "true" }) : null, /* @__PURE__ */ React.createElement("h3", { className: "omniguide-cr-card__name" }, cleanDisplayName), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__buy" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__price-group" }, /* @__PURE__ */ React.createElement(
      RetailComparedPrice,
      {
        sku: shownSku(product),
        productId: product.entityId,
        price: resolvedPrice,
        retailPrice: resolvedRetailPrice,
        priceCurrency: product.currency,
        block: "omniguide-cr-card"
      }
    ), product.in_stock === false && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__stock" }, t("card.outOfStock"))), ctaLabel !== null && /* @__PURE__ */ React.createElement(
      Cta,
      {
        href: productUrl || void 0,
        type: productUrl ? void 0 : "button",
        className: "omniguide-cr-card__view-btn",
        onClick: onViewClick
      },
      ctaLabel ?? (isTopPick ? t("card.buyTopPick") : t("card.viewProduct")),
      /* @__PURE__ */ React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { d: "M6 12L10 8L6 4", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }))
    ), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__rating" }, averageRating > 0 && /* @__PURE__ */ React.createElement(
      ReviewInsightsToggle,
      {
        rating: averageRating,
        reviewCount,
        summary: review_insights == null ? void 0 : review_insights.summary,
        likes: review_insights == null ? void 0 : review_insights.likes,
        expanded: reviewsOpen,
        onExpandedChange: setReviewsOpen
      }
    )), fitLabel2 && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__fits" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__tick", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(CheckIcon, null)), t("guide.fits", { size: fitLabel2 })))), reviewsOpen && hasReviewText && /* @__PURE__ */ React.createElement(ReviewSummary, { summary: review_insights == null ? void 0 : review_insights.summary, likes: review_insights == null ? void 0 : review_insights.likes, count: reviewCount }), complianceText && // A div, not a p: the shared markdown parser can emit block
    // elements, which are invalid nested inside a paragraph.
    /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__compliance", role: "note" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-sr-only" }, t("card.complianceNotice"), " "), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__compliance-icon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 20 20", fill: "currentColor", width: "14", height: "14", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM10 6a1 1 0 00-1 1v3a1 1 0 002 0V7a1 1 0 00-1-1zm0 8a1 1 0 100-2 1 1 0 000 2z", clipRule: "evenodd" }))), /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "omniguide-cr-card__compliance-text",
        dangerouslySetInnerHTML: parseMarkdownToHtml(complianceText)
      }
    )), summaryText ? /* @__PURE__ */ React.createElement(
      "p",
      {
        className: "omniguide-cr-card__summary",
        dangerouslySetInnerHTML: parseMarkdownToHtml(summaryText)
      }
    ) : showSummarySkeleton ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__summary-skeleton", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line omniguide-cr-card__sk--line-short" })) : null, detailText && /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-card__detail", dangerouslySetInnerHTML: parseMarkdownToHtml(detailText) }), reasonItems.length > 0 ? /* @__PURE__ */ React.createElement("ul", { className: "omniguide-cr-card__reasons" }, reasonItems.slice(0, 6).map((reason, i) => /* @__PURE__ */ React.createElement("li", { key: reason.label ? `${reason.label}:${reason.value}` : reason.value ?? i, className: "omniguide-cr-card__reason" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__tick", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(CheckIcon, null)), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__reason-text" }, reason.label && /* @__PURE__ */ React.createElement("b", null, reason.label, ": "), reason.value && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__reason-value" }, reason.value))))) : showReasonsSkeleton ? /* @__PURE__ */ React.createElement("ul", { className: "omniguide-cr-card__reasons omniguide-cr-card__reasons--skeleton", "aria-hidden": "true" }, Array.from({ length: isTopPick ? 4 : 2 }).map((_, i) => (
      // eslint-disable-next-line react/no-array-index-key -- fixed-length skeleton placeholders, never reordered
      /* @__PURE__ */ React.createElement("li", { key: i, className: "omniguide-cr-card__reason" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--check" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line" }))
    ))) : null, use_cases.length > 0 && /* @__PURE__ */ React.createElement(UseCaseRatings, { useCases: use_cases, maxItems: 4 }))
  );
});
function useComponent(key, DefaultComponent) {
  const { components } = useOmniguideContext();
  return components[key] ?? DefaultComponent;
}
function shopperErrorText(msg, fallback) {
  const frame = msg ?? {};
  const content = frame.content;
  if (frame.shopper_safe !== true || typeof content !== "string") return fallback;
  return content.trim() ? content : fallback;
}
function shopperError(msg, fallback) {
  const text2 = shopperErrorText(msg, fallback);
  const error = new Error(text2);
  if (text2 !== fallback) error.shopperSafe = true;
  return error;
}
function shopperMessage(error) {
  if ((error == null ? void 0 : error.shopperSafe) !== true) return null;
  const text2 = typeof error.message === "string" ? error.message.trim() : "";
  return text2 || null;
}
const GuideErrorState = ({ error, unreachable, onRetry }) => {
  const t = useT();
  const connectionIssue = unreachable || (error == null ? void 0 : error.code) === "WEBSOCKET_ERROR";
  const title = t(connectionIssue ? "common.unableToConnect" : "common.somethingWentWrong");
  const text2 = connectionIssue ? t("common.serviceUnavailable") : shopperMessage(error) ?? t("common.requestFailed");
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-state omniguide-guide-state--error", role: "alert" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-state__icon-wrapper omniguide-guide-state__icon-wrapper--error", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(ErrorIcon$1, null)), /* @__PURE__ */ React.createElement("h3", { className: "omniguide-guide-state__title" }, title), /* @__PURE__ */ React.createElement("p", { className: "omniguide-guide-state__text" }, text2), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-guide-state__retry-btn", onClick: onRetry, "data-focus-landing": true }, /* @__PURE__ */ React.createElement(RefreshIcon$1, null), /* @__PURE__ */ React.createElement("span", null, t("common.tryAgain"))));
};
const RefreshIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "16", height: "17", viewBox: "0 0 16 17", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M3.19036 4.95812L5.3033 7.07108L4.12479 8.24958L0 4.12479L4.12479 0L5.3033 1.17852L3.19036 3.29146H9.16667C12.8486 3.29146 15.8333 6.27623 15.8333 9.95817C15.8333 13.64 12.8486 16.6248 9.16667 16.6248H1.66667V14.9582H9.16667C11.9281 14.9582 14.1667 12.7196 14.1667 9.95817C14.1667 7.1967 11.9281 4.95812 9.16667 4.95812H3.19036Z",
    fill: "currentColor"
  }
));
const InfoIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z", clipRule: "evenodd" }));
const PanelClose = ({ label: label2, onClose }) => /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__header-actions omniguide-cr-results__header-actions--alone" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__close", onClick: onClose, "aria-label": label2 }, /* @__PURE__ */ React.createElement(CloseIcon$1, null)));
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const emphasizeChosen = (text2, chosen = []) => {
  const spans = chosen.map((v) => {
    const matches = [...text2.matchAll(new RegExp(`(?<![\\w.])${escapeRegExp(v)}(?!\\w|\\.\\d)`, "gi"))];
    const m = matches[matches.length - 1];
    return m ? [m.index, m.index + m[0].length] : null;
  }).filter((r) => r !== null).sort((a, b) => a[0] - b[0]);
  const out = [];
  let at = 0;
  for (const [start, end] of spans) {
    if (start < at) continue;
    out.push(text2.slice(at, start), /* @__PURE__ */ React.createElement("strong", { key: start }, text2.slice(start, end)));
    at = end;
  }
  out.push(text2.slice(at));
  return out;
};
const RulerIcon = () => /* @__PURE__ */ React.createElement(
  "svg",
  {
    className: "omniguide-cr-results__fitment-icon",
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true"
  },
  /* @__PURE__ */ React.createElement("path", { d: "M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z" }),
  /* @__PURE__ */ React.createElement("path", { d: "m14.5 12.5 2-2" }),
  /* @__PURE__ */ React.createElement("path", { d: "m11.5 9.5 2-2" }),
  /* @__PURE__ */ React.createElement("path", { d: "m8.5 6.5 2-2" }),
  /* @__PURE__ */ React.createElement("path", { d: "m17.5 15.5 2-2" })
);
const FitmentChoiceLine = ({ fallbackInfo }) => {
  useAnnounce(fallbackInfo == null ? void 0 : fallbackInfo.fitment);
  return (fallbackInfo == null ? void 0 : fallbackInfo.fitment) ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__fitment-choice" }, /* @__PURE__ */ React.createElement(RulerIcon, null), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__fitment-text" }, emphasizeChosen(fallbackInfo.fitment, fallbackInfo.fitmentChosen))) : null;
};
const FallbackNotice = ({ fallbackInfo }) => {
  const t = useT();
  if (!(fallbackInfo == null ? void 0 : fallbackInfo.used) || !(fallbackInfo == null ? void 0 : fallbackInfo.explanation)) {
    return null;
  }
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__fallback-notice" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__fallback-icon" }, /* @__PURE__ */ React.createElement(InfoIcon, null), /* @__PURE__ */ React.createElement("div", null, t("guide.fallbackAttention"))), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__fallback-text" }, fallbackInfo.explanation));
};
const NoResultsState = ({ onBack }) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-state omniguide-guide-state--no-results" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-state__icon-wrapper omniguide-guide-state__icon-wrapper--info" }, /* @__PURE__ */ React.createElement(InfoIcon, null)), /* @__PURE__ */ React.createElement("h3", { className: "omniguide-guide-state__title", tabIndex: -1, "data-focus-landing": true }, t("guide.noResultsTitle")), /* @__PURE__ */ React.createElement("p", { className: "omniguide-guide-state__text" }, t("guide.noResultsText")), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-guide-state__retry-btn",
      onClick: onBack
    },
    /* @__PURE__ */ React.createElement(RefreshIcon$1, null),
    /* @__PURE__ */ React.createElement("span", null, t("guide.tryDifferentAnswers"))
  ));
};
const StartOverButton = ({ className, label: label2, onClick }) => /* @__PURE__ */ React.createElement("button", { type: "button", className, onClick }, /* @__PURE__ */ React.createElement(RefreshIcon, null), /* @__PURE__ */ React.createElement("span", null, label2));
function CategoryResultsPanel({
  recommendations = [],
  error,
  fallbackInfo,
  onBack,
  introText,
  categoryName,
  brandLabel,
  basedOnLabel,
  gear = [],
  onClearGear,
  gearClearing,
  gearClearRefused,
  brandIconUrl,
  questions = [],
  answeredIntents = {},
  onStepClick,
  onClose,
  fallbackImage,
  onStartOver,
  onProductClick,
  onFeedbackSubmit,
  showProductTags,
  isPreview = false
}) {
  var _a;
  const CategoryProductCard$1 = useComponent("CategoryProductCard", CategoryProductCard);
  const t = useT();
  const startOver = () => {
    onStartOver == null ? void 0 : onStartOver();
    onBack == null ? void 0 : onBack();
  };
  const close = onClose ? /* @__PURE__ */ React.createElement(PanelClose, { label: t("guide.minimize"), onClose }) : null;
  if (error) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results" }, close, /* @__PURE__ */ React.createElement(GuideErrorState, { error, onRetry: onBack }));
  }
  if (recommendations.length === 0) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results" }, close, /* @__PURE__ */ React.createElement(FitmentChoiceLine, { fallbackInfo }), /* @__PURE__ */ React.createElement(NoResultsState, { onBack }));
  }
  const introCopy = (introText == null ? void 0 : introText.trim()) || (categoryName ? t("guide.adviceIntroFor", { category: categoryName, categoryLower: categoryName.toLowerCase() }) : t("guide.adviceIntro"));
  const fitLabel2 = (fallbackInfo == null ? void 0 : fallbackInfo.fitment) ? ((_a = fallbackInfo.fitmentChosen) == null ? void 0 : _a.join(", ")) || void 0 : void 0;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__header" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__brand-row" }, /* @__PURE__ */ React.createElement(GuideAvatar, { logoUrl: brandIconUrl }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__label" }, brandLabel ?? t("guide.title")), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__header-actions" }, /* @__PURE__ */ React.createElement(StartOverButton, { className: "omniguide-cr-results__start-over-top", label: t("guide.startOver"), onClick: startOver }), onClose && /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__close", onClick: onClose, "aria-label": t("guide.minimize") }, /* @__PURE__ */ React.createElement(CloseIcon$1, null)))), /* @__PURE__ */ React.createElement(GearChips, { gear, onClear: onClearGear, clearing: gearClearing, refused: gearClearRefused }), /* @__PURE__ */ React.createElement(AnswerChips, { label: basedOnLabel ?? t("guide.basedOn"), chips: answerChips(questions, answeredIntents), onPick: onStepClick }), /* @__PURE__ */ React.createElement("h2", { className: "omniguide-cr-results__title", tabIndex: -1, "data-focus-landing": true }, t("guide.adviceTitle")), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__subtitle" }, introCopy), /* @__PURE__ */ React.createElement(FallbackNotice, { fallbackInfo }), /* @__PURE__ */ React.createElement(FitmentChoiceLine, { fallbackInfo })), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__grid" }, recommendations.map((product, index) => /* @__PURE__ */ React.createElement(
    CategoryProductCard$1,
    {
      key: product.id ?? index,
      product,
      index,
      fallbackImage,
      showProductTags,
      loading: isPreview,
      fitLabel: fitLabel2,
      onViewClick: onProductClick ? () => onProductClick(product, index) : void 0
    }
  ))), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__footer" }, !isPreview && /* @__PURE__ */ React.createElement(
    DiscoveryFeedbackWidget,
    {
      className: "omniguide-cr-results__feedback",
      entityId: recommendations.map((p) => p.sku ?? "").join(",").slice(0, 255),
      entityType: "category_recommendation",
      context: { product_names: recommendations.map((p) => p.name ?? p.display_name) },
      onSubmit: onFeedbackSubmit
    }
  ), /* @__PURE__ */ React.createElement(StartOverButton, { className: "omniguide-cr-results__start-over", label: t("guide.startOver"), onClick: startOver }), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__disclaimer" }, t("guide.resultsDisclaimer"))));
}
const DEFAULT_ROTATION_INTERVAL = 2500;
function linesFor(status, statusMessages) {
  const messages = status ? statusMessages[status] ?? statusMessages["processing"] : void 0;
  return messages === void 0 ? [] : Array.isArray(messages) ? messages : [messages];
}
function useStatusMessage(processingStatus, statusMessages, rotationInterval = DEFAULT_ROTATION_INTERVAL) {
  const [rotation, setRotation] = useState({ status: processingStatus, index: 0 });
  if (rotation.status !== processingStatus) setRotation({ status: processingStatus, index: 0 });
  const messageIndex = rotation.status === processingStatus ? rotation.index : 0;
  useEffect(() => {
    const lines = linesFor(processingStatus, statusMessages);
    if (lines.length <= 1) return;
    const interval = setInterval(() => {
      setRotation((previous) => ({ ...previous, index: previous.index + 1 }));
    }, rotationInterval);
    return () => clearInterval(interval);
  }, [processingStatus, statusMessages, rotationInterval]);
  const getStatusMessage = useCallback(() => {
    const lines = linesFor(processingStatus, statusMessages);
    return lines[messageIndex % lines.length] ?? null;
  }, [processingStatus, statusMessages, messageIndex]);
  return {
    statusMessage: getStatusMessage(),
    getStatusMessage,
    statusAnnouncement: linesFor(processingStatus, statusMessages)[0] ?? null
  };
}
function useDiscoveryAnswerStorage(storageAdapter, productTypeId = null) {
  const saveAnswer = useCallback(
    (questionId, answerId, answerText, isOther = false, question = null) => {
      const currentIntents = storageAdapter.load();
      const storageKey2 = storageAdapter.toDiscoveryId(questionId);
      currentIntents[storageKey2] = {
        question_id: storageKey2,
        answer_id: answerId ? storageAdapter.toDiscoveryId(answerId) : null,
        answer_text: answerText,
        is_other: isOther,
        question,
        product_type_id: productTypeId ? Number(productTypeId) : void 0
      };
      storageAdapter.save(currentIntents);
    },
    [storageAdapter, productTypeId]
  );
  const restoreFromStorage = useCallback(() => {
    const storedIntents = storageAdapter.load(productTypeId);
    const restored = [];
    for (const intent of Object.values(storedIntents)) {
      if (intent.question) {
        restored.push({
          question: intent.question,
          answer: {
            answer_id: intent.answer_id,
            answer: intent.answer_text
          }
        });
      }
    }
    return restored;
  }, [storageAdapter, productTypeId]);
  const hasStoredSession = useCallback(() => {
    const storedIntents = storageAdapter.load(productTypeId);
    return Object.keys(storedIntents).length > 0;
  }, [storageAdapter, productTypeId]);
  const getStoredAnswerCount = useCallback(() => {
    const storedIntents = storageAdapter.load(productTypeId);
    return Object.keys(storedIntents).length;
  }, [storageAdapter, productTypeId]);
  const clearStorage = useCallback(() => {
    storageAdapter.save({});
  }, [storageAdapter]);
  return {
    saveAnswer,
    restoreFromStorage,
    hasStoredSession,
    getStoredAnswerCount,
    clearStorage
  };
}
function sendClearFact(factory, settle) {
  let done = false;
  let opened = false;
  let ws = null;
  const finish = (outcome, why) => {
    if (done) return;
    done = true;
    if (outcome === "refused") logger.warn("clear_fact not done:", why);
    ws == null ? void 0 : ws.disconnect();
    settle(outcome);
  };
  ws = factory.create({
    onMessage: (msg) => {
      if (msg["type"] === "fact_cleared") finish("cleared");
      else if (msg["type"] === "error") finish("refused", msg["error_code"] ?? msg["message"]);
    },
    onStatusChange: (status) => {
      if (status === "connected") opened = true;
      else if (opened && status !== "connecting") finish("refused", `socket ${status} before the reply`);
    },
    onError: (err) => finish("refused", err.message)
  });
  ws.connect().then(() => ws == null ? void 0 : ws.sendClearFactMessage(), (err) => finish("refused", err));
  return ws;
}
function useHeldGear(wsFactory, websiteId, onForgotten) {
  const [gear, setGear] = useState([]);
  const [clearing, setClearing] = useState(false);
  const [clearRefused, setClearRefused] = useState(false);
  const pending2 = useRef(null);
  const onForgottenRef = useRef(onForgotten);
  onForgottenRef.current = onForgotten;
  const t = useT();
  const forgottenLine = useRef("");
  forgottenLine.current = t("guide.gearForgotten");
  const forgotten = useCallback(() => {
    var _a;
    setGear([]);
    setClearRefused(false);
    announce(forgottenLine.current);
    (_a = onForgottenRef.current) == null ? void 0 : _a.call(onForgottenRef);
  }, []);
  useEffect(() => websiteId ? onFactsCleared(websiteId, forgotten) : void 0, [websiteId, forgotten]);
  useEffect(() => () => {
    var _a;
    return (_a = pending2.current) == null ? void 0 : _a.disconnect();
  }, []);
  const clear = useCallback(() => {
    if (pending2.current) return;
    setClearing(true);
    setClearRefused(false);
    pending2.current = sendClearFact(wsFactory, (outcome) => {
      pending2.current = null;
      setClearing(false);
      if (outcome === "refused") setClearRefused(true);
      else if (websiteId) notifyFactsCleared(websiteId);
      else forgotten();
    });
  }, [wsFactory, websiteId, forgotten]);
  const onFrame = useCallback((msg) => {
    if (msg["type"] !== "resolved_filter") return false;
    setGear((prev) => heldGear(prev, [msg["filter"]]));
    return true;
  }, []);
  const reset = useCallback(() => setGear([]), []);
  return { gear, clearing, clearRefused, clear, onFrame, reset };
}
function fitmentChoiceLine(raw) {
  const c = raw;
  if (!(c == null ? void 0 : c.requested)) return null;
  if (c.message) return c.message;
  if (c.reason === "sized_up_no_stock") {
    return `${c.requested} is out of stock here, so we are showing ${c.chosen}.`;
  }
  if (c.reason === "no_fit") {
    return `Nothing in stock here fits ${c.requested}.`;
  }
  return `Showing ${c.chosen} for your answers.`;
}
function fitmentChosenValues(raw) {
  const chosen = raw == null ? void 0 : raw.chosen;
  return chosen ? chosen.split(" | ").filter(Boolean) : [];
}
const CATEGORY_STATUS_MESSAGES = {
  analyzing_preferences: [
    "Analyzing your preferences...",
    "Understanding what you're looking for...",
    "Reviewing your selections...",
    "Almost there, processing your choices..."
  ],
  finding_products: [
    "Finding matching products...",
    "Searching for the perfect match...",
    "Discovering great options for you...",
    "This is taking shape, hang tight..."
  ],
  expanding_search: [
    "Expanding search for better matches...",
    "Looking for even more options...",
    "Widening the search to find the best fit...",
    "Just a moment, we're being thorough..."
  ],
  generating_insights: [
    "Generating product insights...",
    "Analyzing product details...",
    "Building your personalized results...",
    "Almost ready, finalizing details..."
  ],
  finalizing: [
    "Finalizing recommendations...",
    "Putting the finishing touches...",
    "Getting everything ready for you...",
    "Just a few more seconds..."
  ],
  processing: [
    "Processing...",
    "Working on it...",
    "Almost there...",
    "Just a moment..."
  ]
};
function publishPlpRecommendations(products) {
  const matches = products.filter((p) => !!p.sku).map(({ sku, rank }) => ({ sku, rank }));
  emitRecommendations({ page: "plp", products: matches });
}
function useCategoryWebSocket({
  hydration,
  wsFactory,
  storageAdapter,
  productTypeId = null,
  websiteId,
  onGearForgotten
}) {
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [flowState, setFlowState] = useState(FLOW_STATES.IDLE);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [isLastQuestion, setIsLastQuestion] = useState(false);
  const [answeredQuestions, setAnsweredQuestions] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [productCards, setProductCards] = useState([]);
  const [previewActive, setPreviewActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resultsIntro, setResultsIntro] = useState(null);
  const [processingStatus, setProcessingStatus] = useState(null);
  const [fallbackInfo, setFallbackInfo] = useState({ used: false, reason: null, scope: null, explanation: null });
  const [otherValidationError, setOtherValidationError] = useState(null);
  const [clarificationPrompt, setClarificationPrompt] = useState(null);
  const [isOtherProcessing, setIsOtherProcessing] = useState(false);
  const wsRef = useRef(null);
  const requestInProgressRef = useRef(false);
  const categoryUrlRef = useRef(null);
  const questionNumberRef = useRef(questionNumber);
  const { saveAnswer, restoreFromStorage, hasStoredSession, getStoredAnswerCount, clearStorage } = useDiscoveryAnswerStorage(storageAdapter, productTypeId);
  const { getStatusMessage, statusAnnouncement } = useStatusMessage(processingStatus, CATEGORY_STATUS_MESSAGES);
  useEffect(() => {
    questionNumberRef.current = questionNumber;
  }, [questionNumber]);
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.disconnect();
        wsRef.current = null;
      }
    };
  }, []);
  const held = useHeldGear(wsFactory, websiteId, () => {
    resetConversation();
    onGearForgotten == null ? void 0 : onGearForgotten();
  });
  const { gear: heldGearFrames, onFrame: onHeldFrame, reset: resetHeld } = held;
  const disconnectWebSocket = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.disconnect();
      wsRef.current = null;
      setConnectionStatus("disconnected");
    }
  }, []);
  const createMessageHandler = useCallback((msg) => {
    if (onHeldFrame(msg)) return;
    switch (msg["type"]) {
      case "question": {
        const rawQuestion = msg["question"];
        const normalized = normalizeQuestions({ questions: [rawQuestion] });
        setCurrentQuestion(normalized[0] ?? rawQuestion);
        setQuestionNumber(msg["question_number"] || questionNumberRef.current + 1);
        setIsLastQuestion(!!msg["is_last"]);
        setFlowState(FLOW_STATES.QUESTIONING);
        setIsLoading(false);
        break;
      }
      case "resumed": {
        const answeredCount = msg["answered_count"] || 0;
        setQuestionNumber(answeredCount);
        break;
      }
      case "status": {
        const status = msg["status"];
        setProcessingStatus(status);
        if (status === "questions_complete" || status === "analyzing_preferences" || status === "finding_products") {
          setFlowState(FLOW_STATES.LOADING_RESULTS);
          setIsLoading(true);
          setCurrentQuestion(null);
        } else if (status === "processing") {
          setIsLoading(true);
        }
        break;
      }
      case "recommendations_preview": {
        const rawPreview = msg["products"] || [];
        const normalizedPreview = normalizeRecommendedProducts(rawPreview);
        setRecommendations(normalizedPreview);
        setProductCards([]);
        setPreviewActive(true);
        setProcessingStatus(null);
        setIsLoading(false);
        setFlowState(FLOW_STATES.COMPLETE);
        break;
      }
      case "recommendations": {
        setFallbackInfo({
          used: !!msg["fallback_used"],
          reason: msg["fallback_reason"] || null,
          scope: msg["fallback_scope"] || null,
          explanation: msg["fallback_explanation"] || null,
          fitment: fitmentChoiceLine(msg["fitment_choice"]),
          fitmentChosen: fitmentChosenValues(msg["fitment_choice"])
        });
        const introText = msg["review_summary"] ?? msg["intro_text"];
        setResultsIntro(typeof introText === "string" && introText.trim() ? introText : null);
        const rawProducts = msg["products"] || [];
        const normalizedProducts = normalizeRecommendedProducts(rawProducts);
        setRecommendations(normalizedProducts);
        setProductCards([]);
        disconnectWebSocket();
        clearStorage();
        if (normalizedProducts.length > 0) {
          setProcessingStatus("finalizing");
          hydration.hydrateProducts(normalizedProducts).then((hydratedProducts) => {
            const merged = hydratedProducts.map((hp, i) => ({
              ...normalizedProducts[i],
              ...hp
            }));
            setRecommendations(merged);
            if (typeof categoryUrlRef.current === "string") {
              publishPlpRecommendations(merged);
            }
            setPreviewActive(false);
            setIsLoading(false);
            setProcessingStatus(null);
            setError(null);
            setFlowState(FLOW_STATES.COMPLETE);
            requestInProgressRef.current = false;
          }).catch(() => {
            setPreviewActive(false);
            setIsLoading(false);
            setProcessingStatus(null);
            setError(null);
            setFlowState(FLOW_STATES.COMPLETE);
            requestInProgressRef.current = false;
          });
        } else {
          setPreviewActive(false);
          setIsLoading(false);
          setProcessingStatus(null);
          setError(null);
          setFlowState(FLOW_STATES.COMPLETE);
          requestInProgressRef.current = false;
        }
        break;
      }
      case "answer_response": {
        setIsOtherProcessing(false);
        if (msg["validation_failed"]) {
          setOtherValidationError({ message: msg["error_message"] || "Invalid answer. Please try again." });
          setIsLoading(false);
        } else if (msg["needs_clarification"]) {
          setClarificationPrompt(msg["clarification_prompt"] || "Please provide more details.");
          setIsLoading(false);
        } else if (msg["has_next_question"]) {
          setOtherValidationError(null);
          setClarificationPrompt(null);
        } else if (msg["is_terminal"]) {
          setOtherValidationError(null);
          setClarificationPrompt(null);
          setFlowState(FLOW_STATES.LOADING_RESULTS);
          setIsLoading(true);
          setCurrentQuestion(null);
        }
        break;
      }
      case "done":
        setPreviewActive(false);
        setIsLoading(false);
        setProcessingStatus(null);
        requestInProgressRef.current = false;
        disconnectWebSocket();
        break;
      case "error": {
        const rawError = msg["content"] || "Unknown error";
        logger.error("Category WebSocket error:", rawError);
        setError(shopperError(msg, "We encountered an error while processing your request. Please try again."));
        setPreviewActive(false);
        setIsLoading(false);
        setProcessingStatus(null);
        setFlowState(FLOW_STATES.ERROR);
        requestInProgressRef.current = false;
        disconnectWebSocket();
        break;
      }
    }
  }, [onHeldFrame, disconnectWebSocket, hydration, clearStorage]);
  const connectWebSocket = useCallback(async () => {
    disconnectWebSocket();
    const ws = wsFactory.create({
      onMessage: createMessageHandler,
      onStatusChange: setConnectionStatus,
      onError: (err) => {
        logger.error("Category WebSocket connection error:", err.message);
        setError(err);
        setIsLoading(false);
        setProcessingStatus(null);
        setFlowState(FLOW_STATES.ERROR);
        requestInProgressRef.current = false;
        disconnectWebSocket();
      }
    });
    wsRef.current = ws;
    await ws.connect();
    return ws;
  }, [wsFactory, createMessageHandler, disconnectWebSocket]);
  const resetForNewRequest = useCallback(() => {
    resetHeld();
    setIsLoading(true);
    setError(null);
    setRecommendations([]);
    setProductCards([]);
    setPreviewActive(false);
    setResultsIntro(null);
    setProcessingStatus("analyzing_preferences");
    setFallbackInfo({ used: false, reason: null, scope: null, explanation: null });
    setFlowState(FLOW_STATES.CONNECTING);
  }, [resetHeld]);
  const startConversation = useCallback(async (categoryUrl, firstAnswer = null, firstQuestion = null) => {
    if (requestInProgressRef.current) return;
    requestInProgressRef.current = true;
    categoryUrlRef.current = categoryUrl;
    resetForNewRequest();
    if (firstAnswer && firstQuestion) {
      setAnsweredQuestions([{
        question: firstQuestion,
        answer: { answer_id: firstAnswer.answerId, answer: firstAnswer.answerText }
      }]);
      setQuestionNumber(1);
      saveAnswer(firstAnswer.questionId, firstAnswer.answerId, firstAnswer.answerText, firstAnswer.answerId === null, firstQuestion);
    } else {
      setAnsweredQuestions([]);
      setQuestionNumber(0);
    }
    try {
      const ws = await connectWebSocket();
      ws.sendStartMessage(categoryUrl, firstAnswer);
    } catch (err) {
      logger.error("Category WebSocket startConversation failed:", err instanceof Error ? err.message : String(err));
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
      setProcessingStatus(null);
      setFlowState(FLOW_STATES.ERROR);
      requestInProgressRef.current = false;
      disconnectWebSocket();
    }
  }, [connectWebSocket, disconnectWebSocket, resetForNewRequest, saveAnswer]);
  const resumeSession = useCallback(async (categoryUrl) => {
    const restoredAnswers = restoreFromStorage();
    if (restoredAnswers.length === 0) return false;
    if (requestInProgressRef.current) return false;
    requestInProgressRef.current = true;
    categoryUrlRef.current = categoryUrl;
    setAnsweredQuestions(restoredAnswers);
    setQuestionNumber(restoredAnswers.length);
    resetForNewRequest();
    try {
      const ws = await connectWebSocket();
      const answeredIntents = storageAdapter.getForApi(productTypeId);
      ws.sendResumeMessage(categoryUrl, answeredIntents);
      return true;
    } catch (err) {
      logger.error("Category WebSocket resumeSession failed:", err instanceof Error ? err.message : String(err));
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
      setProcessingStatus(null);
      setFlowState(FLOW_STATES.ERROR);
      requestInProgressRef.current = false;
      disconnectWebSocket();
      return false;
    }
  }, [connectWebSocket, disconnectWebSocket, resetForNewRequest, restoreFromStorage, storageAdapter, productTypeId]);
  const submitAnswer = useCallback((questionId, answerId, answerText, question) => {
    if (!wsRef.current || !wsRef.current.isConnected()) return;
    setAnsweredQuestions((prev) => [...prev, {
      question,
      answer: { answer_id: answerId, answer: answerText }
    }]);
    saveAnswer(questionId, answerId, answerText, false, question);
    setIsLoading(true);
    setCurrentQuestion(null);
    wsRef.current.sendAnswerMessage(questionId, answerId, answerText);
  }, [saveAnswer]);
  const submitOtherAnswer = useCallback((questionId, answerText, question) => {
    if (!wsRef.current || !wsRef.current.isConnected()) return;
    setOtherValidationError(null);
    setIsOtherProcessing(true);
    setIsLoading(true);
    setAnsweredQuestions((prev) => [...prev, {
      question,
      answer: { answer_id: null, answer: answerText }
    }]);
    saveAnswer(questionId, null, answerText, true, question);
    wsRef.current.sendAnswerMessage(questionId, null, answerText);
  }, [saveAnswer]);
  const clearOtherError = useCallback(() => {
    setOtherValidationError(null);
  }, []);
  const resetConversation = useCallback(() => {
    disconnectWebSocket();
    clearStorage();
    setFlowState(FLOW_STATES.IDLE);
    setCurrentQuestion(null);
    setQuestionNumber(0);
    setIsLastQuestion(false);
    setAnsweredQuestions([]);
    setRecommendations([]);
    setProductCards([]);
    setPreviewActive(false);
    setResultsIntro(null);
    setIsLoading(false);
    setError(null);
    setProcessingStatus(null);
    setFallbackInfo({ used: false, reason: null, scope: null, explanation: null });
    setOtherValidationError(null);
    setClarificationPrompt(null);
    setIsOtherProcessing(false);
    requestInProgressRef.current = false;
  }, [disconnectWebSocket, clearStorage]);
  const getRecommendations = useCallback(async (categoryUrl, answeredIntents, options = {}) => {
    if (requestInProgressRef.current) return;
    requestInProgressRef.current = true;
    categoryUrlRef.current = categoryUrl;
    setIsLoading(true);
    setError(null);
    setRecommendations([]);
    setProductCards([]);
    setPreviewActive(false);
    setResultsIntro(null);
    setProcessingStatus("analyzing_preferences");
    setFallbackInfo({ used: false, reason: null, scope: null, explanation: null });
    disconnectWebSocket();
    try {
      const ws = wsFactory.create({
        onMessage: createMessageHandler,
        onStatusChange: setConnectionStatus,
        onError: (err) => {
          logger.error("Category WebSocket connection error (getRecommendations):", err.message);
          setError(err);
          setIsLoading(false);
          setProcessingStatus(null);
          requestInProgressRef.current = false;
          disconnectWebSocket();
        }
      });
      wsRef.current = ws;
      await ws.connect();
      if (ws.sendRecommendationRequest) {
        ws.sendRecommendationRequest(categoryUrl, answeredIntents, options);
      }
    } catch (err) {
      logger.error("Category WebSocket getRecommendations failed:", err instanceof Error ? err.message : String(err));
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
      setProcessingStatus(null);
      requestInProgressRef.current = false;
      disconnectWebSocket();
    }
  }, [wsFactory, createMessageHandler, disconnectWebSocket]);
  const disconnect = useCallback(() => {
    disconnectWebSocket();
  }, [disconnectWebSocket]);
  return {
    connectionStatus,
    flowState,
    currentQuestion,
    questionNumber,
    isLastQuestion,
    answeredQuestions,
    recommendations,
    productCards,
    previewActive,
    isLoading,
    error,
    processingStatus,
    fallbackInfo,
    resultsIntro,
    otherValidationError,
    clarificationPrompt,
    isOtherProcessing,
    getStatusMessage,
    statusAnnouncement,
    startConversation,
    resumeSession,
    submitAnswer,
    submitOtherAnswer,
    clearOtherError,
    resetConversation,
    /** Gear the session holds that this page applied, as `resolved_filter` frames said (SOI-3226). */
    heldGear: heldGearFrames,
    /** The × on a gear chip: forgets the gear for the whole session, on its own socket. */
    clearFact: held.clear,
    clearingFact: held.clearing,
    /** The server would not forget it: the page stays as it was, and says so. */
    clearFactRefused: held.clearRefused,
    getRecommendations,
    disconnect,
    hasStoredSession,
    getStoredAnswerCount,
    clearStorage
  };
}
function GuideSkeleton({ label: label2 }) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-skeleton", tabIndex: -1, "data-focus-landing": true }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-sr-only" }, label2 ?? t("guide.loading")), /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-skeleton__icon", "aria-hidden": "true" }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-skeleton__text", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-skeleton__line omniguide-guide-skeleton__line--eyebrow" }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-skeleton__line omniguide-guide-skeleton__line--title" })), /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-skeleton__btn", "aria-hidden": "true" }));
}
function GuideAskPanel({ markUrl, label: label2, onBack, onClose, children }) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-ask omniguide-guide-ask--open" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-ask__header" }, markUrl ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-guide-ask__mark", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("img", { className: "omniguide-guide-ask__mark-img", src: markUrl, alt: "" })) : null, /* @__PURE__ */ React.createElement("span", { className: "omniguide-guide-ask__eyebrow" }, label2), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-guide-ask__back", onClick: onBack }, /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M8.5 3.5L5 7l3.5 3.5" })), t("guide.backToQuestions")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-guide-ask__close", "aria-label": t("guide.minimize"), onClick: onClose }, /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 14 14", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M3 3l8 8M11 3l-8 8" })))), /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-ask__body" }, children));
}
const SearchCheckIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("polyline", { points: "20 6 9 17 4 12" }));
const SearchChevronDownIcon = ({ expanded }) => /* @__PURE__ */ React.createElement(
  "svg",
  {
    width: "14",
    height: "14",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: `omniguide-privacy__caret ${expanded ? "omniguide-privacy__caret--expanded" : ""}`,
    "aria-hidden": "true",
    focusable: "false"
  },
  /* @__PURE__ */ React.createElement("polyline", { points: "6 9 12 15 18 9" })
);
const SearchMagnifierIcon = () => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 20 20", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("circle", { cx: "9", cy: "9", r: "6.4" }), /* @__PURE__ */ React.createElement("path", { d: "M14 14l4 4" }));
const SearchCollapseToggleIcon = ({ isCollapsed }) => /* @__PURE__ */ React.createElement(
  "svg",
  {
    width: "20",
    height: "20",
    viewBox: "0 0 20 20",
    fill: "currentColor",
    style: { transform: isCollapsed ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s ease" },
    "aria-hidden": "true",
    focusable: "false"
  },
  /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z", clipRule: "evenodd" })
);
const SearchThinkingIndicator = () => {
  const t = useT();
  useAnnounce(t("chat.loading"));
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-qa" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-thinking-dots", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-thinking-dots__dot" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-thinking-dots__dot" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-thinking-dots__dot" })));
};
const STATUS_STEMS = {
  thinking: "status.thinking",
  searching: "status.searching",
  generating: "status.generating",
  product_recommendation: "status.productRecommendation",
  selecting_products: "status.selectingProducts",
  finalizing: "status.finalizing",
  awaiting_clarification: "status.awaitingClarification",
  error: "status.error"
};
function usePhaseLine(status) {
  const t = useT();
  if (!status || status === "idle" || status === "done" || status === "generating") return null;
  const stem = STATUS_STEMS[status];
  return stem ? t(`${stem}.1`) : t("status.processing");
}
function useTurnStatusAnnouncement(waiting, steps, status) {
  const phase = usePhaseLine(status);
  useAnnounce(waiting ? steps[steps.length - 1] ?? phase : null);
}
const SearchPipelineStatusIndicator = ({ status, plan }) => {
  const t = useT();
  const lines = useMemo(() => ({
    processing: t("status.processing"),
    ...Object.fromEntries(Object.entries(STATUS_STEMS).map(([phase, stem]) => [phase, [1, 2, 3].map((n) => t(`${stem}.${n}`))]))
  }), [t]);
  const active = !!status && status !== "idle" && status !== "done";
  const { statusMessage } = useStatusMessage(active ? status : null, lines, 2e3);
  if (!active) return null;
  const currentText = plan || statusMessage;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pipeline-status", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-pipeline-status__text" }, currentText));
};
const SearchGradientChip = ({ text: text2, onClick, isSelected = false }) => {
  const t = useT();
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick,
      onKeyDown: handleKeyDown,
      onMouseEnter: () => setIsHovered(true),
      onMouseLeave: () => setIsHovered(false),
      onFocus: () => setIsFocused(true),
      onBlur: () => setIsFocused(false),
      className: "omniguide-chip--gradient",
      "data-hovered": isHovered,
      "data-selected": isSelected,
      "data-focused": isFocused,
      "aria-label": t("chips.askLabel", { text: text2 }),
      "aria-pressed": isSelected
    },
    /* @__PURE__ */ React.createElement("span", { className: `omniguide-chip__inner ${isSelected ? "omniguide-chip__inner--selected" : ""}` }, isSelected && /* @__PURE__ */ React.createElement(SearchCheckIcon, null), text2)
  );
};
const SearchCategoryChip = ({ text: text2, onClick, isSelected = false }) => {
  const t = useT();
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick,
      onKeyDown: handleKeyDown,
      onMouseEnter: () => setIsHovered(true),
      onMouseLeave: () => setIsHovered(false),
      onFocus: () => setIsFocused(true),
      onBlur: () => setIsFocused(false),
      className: "omniguide-chip--category",
      "data-hovered": isHovered,
      "data-selected": isSelected,
      "data-focused": isFocused,
      "aria-label": t("chips.askLabel", { text: text2 }),
      "aria-pressed": isSelected
    },
    isSelected && /* @__PURE__ */ React.createElement(SearchCheckIcon, null),
    text2
  );
};
const SearchSuggestionChips = ({
  suggestions,
  onSuggestionClick,
  selectedSuggestions = [],
  variant = "search"
}) => {
  const t = useT();
  if (!suggestions || suggestions.length === 0) return null;
  const ChipComponent = variant === "category" ? SearchCategoryChip : SearchGradientChip;
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "omniguide-chips",
      role: "group",
      "aria-label": t("chips.suggested")
    },
    suggestions.map((suggestion) => /* @__PURE__ */ React.createElement(
      ChipComponent,
      {
        key: suggestion,
        text: suggestion,
        onClick: () => onSuggestionClick(suggestion),
        isSelected: selectedSuggestions.includes(suggestion)
      }
    ))
  );
};
const SearchNavigationButtons = memo(({
  canGoUp,
  canGoDown,
  onNavigateUp,
  onNavigateDown,
  currentIndex,
  totalCount,
  timestamp
}) => {
  const t = useT();
  if (totalCount <= 1) return null;
  const current = Math.min(Math.max(currentIndex + 1, 1), totalCount);
  const formattedTime = timestamp ? new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  }) : "";
  const handleKeyDown = (e, navigate) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      navigate(e);
    }
  };
  const handleClick = (e, navigate) => {
    e.stopPropagation();
    e.preventDefault();
    navigate(e);
  };
  const button = (direction) => {
    const up = direction === "up";
    const enabled = up ? canGoUp : canGoDown;
    const navigate = up ? onNavigateUp : onNavigateDown;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: (e) => handleClick(e, navigate),
        onKeyDown: (e) => handleKeyDown(e, navigate),
        className: "omniguide-chat__nav-btn",
        "data-disabled": !enabled,
        "aria-disabled": !enabled,
        "aria-label": t(up ? "nav.previous" : "nav.next")
      },
      /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("polyline", { points: up ? "18 15 12 9 6 15" : "6 9 12 15 18 9" }))
    );
  };
  const position = t("nav.position", { current, total: totalCount });
  return /* @__PURE__ */ React.createElement(
    "nav",
    {
      className: "omniguide-chat__navigation",
      role: "navigation",
      "aria-label": t("nav.label")
    },
    /* @__PURE__ */ React.createElement("div", { className: "omniguide-chat__nav-buttons", role: "group", "aria-label": t("nav.group") }, button("up"), /* @__PURE__ */ React.createElement("span", { className: "omniguide-sr-only", "aria-live": "polite" }, position), button("down")),
    formattedTime && /* @__PURE__ */ React.createElement("div", { className: "omniguide-chat__nav-timestamp" }, formattedTime)
  );
});
const LAYOUTS = ["rows", "chips", "grid", "list"];
const SIZE_LABEL = /^(\d+(\.\d+)?(\/\d+)?\s?(in|cm|mm|"|')?|[2-5]?X{0,3}[SML]|XXL|XL)$/i;
const SEARCH_THRESHOLD = 12;
const CHIP_MAX_LENGTH = 24;
function clarificationLayout(item) {
  if (item.render_hint && LAYOUTS.includes(item.render_hint)) return item.render_hint;
  const { options } = item;
  if (options.length > SEARCH_THRESHOLD) return "list";
  if (options.length > 0 && options.every((o) => SIZE_LABEL.test(o.label.trim()))) return "grid";
  const short = options.every((o) => !o.description && o.label.length <= CHIP_MAX_LENGTH);
  return short ? "chips" : "rows";
}
function toggle(ids, id, multi) {
  if (!multi) return [id];
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}
function labelsFor(item, ids) {
  return item.options.filter((o) => ids.includes(o.id)).map((o) => o.label);
}
function answerParams(items, picks) {
  return Object.fromEntries(items.filter((i) => {
    var _a;
    return (_a = picks[i.param_name]) == null ? void 0 : _a.length;
  }).map((i) => {
    const ids = picks[i.param_name];
    return [i.param_name, i.multi_select ? ids : ids[0]];
  }));
}
const SearchClarificationQuestionUI = ({
  clarificationQuestion,
  onAnswerClick,
  onCustomAnswer,
  variant = "search"
}) => {
  var _a, _b;
  const t = useT();
  const [picks, setPicks] = useState({});
  const [openIndex, setOpenIndex] = useState(0);
  const [advanced, setAdvanced] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const continueRef = useRef(null);
  const questionCount = ((_a = clarificationQuestion == null ? void 0 : clarificationQuestion.questions) == null ? void 0 : _a.length) ?? 0;
  useEffect(() => {
    var _a2;
    if (advanced && openIndex >= questionCount) (_a2 = continueRef.current) == null ? void 0 : _a2.focus();
  }, [advanced, openIndex, questionCount]);
  if (!clarificationQuestion) return null;
  const isGroup = Boolean((_b = clarificationQuestion.questions) == null ? void 0 : _b.length);
  const items = isGroup ? clarificationQuestion.questions : [clarificationQuestion];
  const answered = items.filter((i) => {
    var _a2;
    return (_a2 = picks[i.param_name]) == null ? void 0 : _a2.length;
  }).length;
  const needsConfirm = isGroup || Boolean(clarificationQuestion.multi_select);
  const pick = (item, index, option) => {
    if (!needsConfirm) {
      setPicks({ [item.param_name]: [option.id] });
      onAnswerClick(option.label, option.id, item.param_name);
      return;
    }
    setPicks((prev) => ({
      ...prev,
      [item.param_name]: toggle(prev[item.param_name] ?? [], option.id, Boolean(item.multi_select))
    }));
    if (isGroup && !item.multi_select) {
      setOpenIndex(index + 1);
      setAdvanced(true);
    }
  };
  const submit = () => {
    setSubmitted(true);
    const labels = items.flatMap((i) => labelsFor(i, picks[i.param_name] ?? []));
    const first = items.find((i) => {
      var _a2;
      return (_a2 = picks[i.param_name]) == null ? void 0 : _a2.length;
    });
    onAnswerClick(labels.join(", "), picks[first.param_name][0], first.param_name, answerParams(items, picks));
  };
  return /* @__PURE__ */ React.createElement("div", { className: `omniguide-cq omniguide-cq--${variant}` }, clarificationQuestion.message && /* @__PURE__ */ React.createElement("p", { className: "omniguide-cq__question" }, clarificationQuestion.message), isGroup ? items.map((item, index) => /* @__PURE__ */ React.createElement(
    GroupRow,
    {
      key: item.param_name,
      item,
      open: index === openIndex,
      focusOnOpen: advanced,
      picked: picks[item.param_name] ?? [],
      onOpen: () => setOpenIndex(index),
      onPick: (o) => pick(item, index, o)
    }
  )) : /* @__PURE__ */ React.createElement(
    QuestionBody,
    {
      item: clarificationQuestion,
      picked: picks[clarificationQuestion.param_name] ?? [],
      onPick: (o) => pick(clarificationQuestion, 0, o),
      onCustomAnswer
    }
  ), needsConfirm && /* @__PURE__ */ React.createElement("div", { className: "omniguide-cq__actions" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      ref: continueRef,
      type: "button",
      className: "omniguide-cq__continue",
      disabled: answered === 0 || submitted,
      onClick: submit
    },
    t(isGroup ? "cq.showMatches" : "cq.continue")
  ), isGroup && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__progress" }, t("cq.progress", { answered, total: items.length }))));
};
const GroupRow = ({ item, open, picked, focusOnOpen, onOpen, onPick }) => {
  const head = useRef(null);
  useEffect(() => {
    var _a;
    if (open && focusOnOpen) (_a = head.current) == null ? void 0 : _a.focus();
  }, [open, focusOnOpen]);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cq__group", "data-open": open }, /* @__PURE__ */ React.createElement("button", { ref: head, type: "button", className: "omniguide-cq__group-head", "aria-expanded": open, onClick: onOpen }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__group-title" }, item.message), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__group-value" }, labelsFor(item, picked).join(", ") || "—")), open && /* @__PURE__ */ React.createElement(QuestionBody, { item, picked, onPick }));
};
const QuestionBody = ({ item, picked, onPick, onCustomAnswer }) => {
  const t = useT();
  const [other, setOther] = useState("never");
  const layout = clarificationLayout(item);
  const hint = item.hint ?? (item.multi_select ? t("cq.pickAny") : null);
  const offerOther = onCustomAnswer && !item.multi_select;
  if (offerOther && other === "open") {
    return /* @__PURE__ */ React.createElement(CustomAnswer, { onSubmit: onCustomAnswer, onClose: () => setOther("closed") });
  }
  const otherProps = offerOther ? { onOther: () => setOther("open"), focusOther: other === "closed" } : {};
  return /* @__PURE__ */ React.createElement(React.Fragment, null, hint && /* @__PURE__ */ React.createElement("p", { className: "omniguide-cq__hint" }, hint), layout === "list" ? /* @__PURE__ */ React.createElement(SearchableList, { item, picked, onPick, ...otherProps }) : /* @__PURE__ */ React.createElement(Options, { layout, item, picked, onPick, ...otherProps }));
};
const Options = ({ layout, item, picked, onPick, onOther, focusOther }) => /* @__PURE__ */ React.createElement("div", { className: `omniguide-cq__options omniguide-cq__options--${layout}`, role: "group", "aria-label": item.message }, item.options.map((option) => /* @__PURE__ */ React.createElement(
  "button",
  {
    key: option.id,
    type: "button",
    className: "omniguide-cq__option",
    "aria-pressed": picked.includes(option.id),
    "data-selected": picked.includes(option.id),
    onClick: () => onPick(option)
  },
  (layout === "rows" || layout === "list") && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__radio", "aria-hidden": "true" }),
  layout === "chips" && item.multi_select && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__plus", "aria-hidden": "true" }, "+"),
  /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__label" }, option.label),
  (layout === "rows" || layout === "list") && option.description && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__description" }, option.description)
)), onOther && /* @__PURE__ */ React.createElement(OtherOption, { layout, autoFocus: focusOther, onClick: onOther }));
const OtherOption = ({ layout, autoFocus, onClick }) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-cq__option omniguide-cq__option--other", autoFocus, onClick }, (layout === "rows" || layout === "list") && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__radio", "aria-hidden": "true" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cq__label" }, t("intent.other")));
};
const SearchableList = ({ item, picked, onPick, onOther, focusOther }) => {
  const t = useT();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const options = needle ? item.options.filter((o) => o.label.toLowerCase().includes(needle)) : item.options;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "search",
      className: "omniguide-cq__search",
      placeholder: t("cq.search"),
      "aria-label": t("cq.searchLabel", { question: item.message }),
      value: query,
      onChange: (e) => setQuery(e.target.value)
    }
  ), /* @__PURE__ */ React.createElement(Options, { layout: "list", item: { ...item, options }, picked, onPick, onOther, focusOther }));
};
const CustomAnswer = ({ onSubmit, onClose }) => {
  const t = useT();
  const [text2, setText] = useState("");
  const send = (e) => {
    e.preventDefault();
    if (!text2.trim()) return;
    onSubmit(text2.trim());
    setText("");
  };
  return /* @__PURE__ */ React.createElement("form", { className: "omniguide-cq__custom", onSubmit: send }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      className: "omniguide-cq__custom-input",
      placeholder: t("cq.somethingElseDescribe"),
      "aria-label": t("cq.somethingElseDescribe"),
      value: text2,
      autoFocus: true,
      onChange: (e) => setText(e.target.value)
    }
  ), text2.trim() && /* @__PURE__ */ React.createElement("button", { type: "submit", className: "omniguide-cq__custom-send" }, t("common.send")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-cq__custom-close", "aria-label": t("common.close"), onClick: onClose }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": "true", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M6 6l12 12M18 6L6 18" }))));
};
const UNSELECTED = Symbol("unselected");
function groupId(question, index) {
  return String(question.question_id ?? question.id ?? index);
}
function groupItem(question, index) {
  return {
    message: question.question_text || question.question || "",
    param_name: groupId(question, index),
    options: question.answers.filter((a) => !a.is_other_option && a.id != null).map((a) => ({ id: a.id, label: a.answer_text || a.answer || "", description: a.explanation || void 0 }))
  };
}
function groupAnswers(questions, params = {}) {
  return questions.flatMap((question, index) => {
    const questionId = groupId(question, index);
    const answer = question.answers.find((a) => a.id != null && a.id === params[questionId]);
    return answer ? [{
      questionId,
      questionText: question.question_text || question.question || "",
      answerId: answer.id,
      answerText: answer.answer_text || answer.answer || "",
      summary: question.summary
    }] : [];
  });
}
const SearchIntentQuestionUI = ({
  intentQuestion,
  onAnswerClick,
  onCustomAnswer,
  variant = "search"
}) => {
  var _a, _b, _c;
  const t = useT();
  const [customInput, setCustomInput] = useState("");
  const [selectedAnswerId, setSelectedAnswerId] = useState(UNSELECTED);
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [hoveredId, setHoveredId] = useState(UNSELECTED);
  if (!intentQuestion) return null;
  const isDiscoveryQuestion = intentQuestion._isDiscoveryQuestion;
  const hasOtherOption = (_a = intentQuestion.answers) == null ? void 0 : _a.some((a) => a.is_other_option);
  const isGuide = variant === "search";
  const questionText = intentQuestion.question_text || intentQuestion.question;
  const renderHint = intentQuestion.answer_render_hint ?? "choice";
  const choices = intentQuestion.answer_choices ?? [];
  const useChoiceRenderer = renderHint !== "choice" && choices.length > 0;
  const handleSelectChoice = (choice) => {
    setSelectedAnswerId(choice.id);
    onAnswerClick(choice.value, choice.id, { isOtherAnswer: false });
  };
  const handleAnswerClick = (answer) => {
    const answerText = answer.answer_text || answer.answer || "";
    if (answer.is_other_option) {
      setSelectedAnswerId(answer.id);
      setShowOtherInput(true);
      return;
    }
    setSelectedAnswerId(answer.id);
    setShowOtherInput(false);
    if (isDiscoveryQuestion) {
      onAnswerClick(answerText, answer.id, {
        isOtherAnswer: false
      });
    } else {
      onAnswerClick(answerText, answer.id);
    }
  };
  const handleOtherClick = () => {
    setSelectedAnswerId("other");
    setShowOtherInput(true);
  };
  const sendCustom = (text2) => {
    var _a2;
    const otherAnswer = isDiscoveryQuestion && ((_a2 = intentQuestion.answers) == null ? void 0 : _a2.find((a) => a.is_other_option));
    if (otherAnswer) {
      onAnswerClick(text2, otherAnswer.id, { isOtherAnswer: true, otherAnswerText: text2 });
    } else {
      onCustomAnswer(text2);
    }
  };
  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (customInput.trim()) {
      sendCustom(customInput.trim());
      setCustomInput("");
    }
  };
  if ((((_b = intentQuestion.questions) == null ? void 0 : _b.length) ?? 0) > 1) {
    return /* @__PURE__ */ React.createElement(
      SearchClarificationQuestionUI,
      {
        variant,
        clarificationQuestion: { message: "", param_name: "questions", options: [], questions: intentQuestion.questions.map(groupItem) },
        onAnswerClick: (label2, _id, _param, params) => onAnswerClick(label2, null, { isOtherAnswer: false, answers: groupAnswers(intentQuestion.questions, params) }),
        onCustomAnswer
      }
    );
  }
  if (isGuide && !useChoiceRenderer) {
    const answers = intentQuestion.answers.filter((a) => !a.is_other_option);
    return /* @__PURE__ */ React.createElement(
      SearchClarificationQuestionUI,
      {
        clarificationQuestion: {
          message: questionText ?? "",
          param_name: String(intentQuestion.question_id ?? intentQuestion.id ?? "intent"),
          options: answers.map((a, i) => ({ id: i, label: a.answer_text || a.answer || "", description: a.explanation || void 0 }))
        },
        onAnswerClick: (_label, index) => handleAnswerClick(answers[index]),
        onCustomAnswer: sendCustom
      }
    );
  }
  return /* @__PURE__ */ React.createElement("div", { className: `omniguide-intent-question ${isGuide ? "omniguide-intent-question--guide" : ""}` }, isGuide && /* @__PURE__ */ React.createElement("div", { className: "omniguide-intent-question__eyebrow" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-intent-question__mark", "aria-hidden": "true" }), t("intent.narrowDown")), isGuide && questionText && /* @__PURE__ */ React.createElement("p", { className: "omniguide-intent-question__text" }, questionText), useChoiceRenderer ? /* @__PURE__ */ React.createElement(
    DiscoveryAutocomplete,
    {
      questionId: String(intentQuestion.question_id ?? intentQuestion.id ?? ""),
      choices,
      onSelectChoice: handleSelectChoice,
      selectedValue: ((_c = choices.find((c) => c.id === selectedAnswerId)) == null ? void 0 : _c.value) ?? null,
      ariaLabel: questionText,
      renderHint: renderHint === "searchable_dropdown" ? "searchable_dropdown" : "autocomplete"
    }
  ) : /* @__PURE__ */ React.createElement("div", { className: "omniguide-intent-answers" }, intentQuestion.answers.map((answer, index) => {
    const isSelected = selectedAnswerId === answer.id;
    const displayText = answer.is_other_option ? t("intent.other") : answer.answer_text || answer.answer;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: answer.id ?? `answer-${index}`,
        onClick: () => handleAnswerClick(answer),
        className: "omniguide-intent-answer-btn",
        "data-selected": isSelected,
        "data-hovered": hoveredId === answer.id,
        onMouseEnter: () => setHoveredId(answer.id),
        onMouseLeave: () => setHoveredId(UNSELECTED),
        title: answer.explanation || ""
      },
      displayText
    );
  }), !hasOtherOption && /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: handleOtherClick,
      className: "omniguide-intent-answer-btn",
      "data-selected": selectedAnswerId === "other",
      "data-hovered": hoveredId === "other",
      onMouseEnter: () => setHoveredId("other"),
      onMouseLeave: () => setHoveredId(UNSELECTED)
    },
    t("intent.other")
  )), !useChoiceRenderer && showOtherInput && /* @__PURE__ */ React.createElement("form", { onSubmit: handleCustomSubmit, className: "omniguide-intent-custom-form" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "text",
      value: customInput,
      onChange: (e) => setCustomInput(e.target.value),
      placeholder: t("intent.typeAnswer"),
      className: "omniguide-intent-custom-input",
      autoFocus: true
    }
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "submit",
      disabled: !customInput.trim(),
      className: "omniguide-intent-custom-submit",
      "data-disabled": !customInput.trim()
    },
    t("common.send")
  )));
};
function useCountdown(reconnectInfo, active) {
  const [countdown, setCountdown] = useState(null);
  const intervalRef = useRef(null);
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (!reconnectInfo || !active) {
      setCountdown(null);
      return;
    }
    let remaining = Math.ceil(reconnectInfo.delayMs / 1e3);
    setCountdown(remaining);
    intervalRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        setCountdown(null);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      } else {
        setCountdown(remaining);
      }
    }, 1e3);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [reconnectInfo, active]);
  return countdown;
}
const SearchPrivacySettings = ({
  onResetChat,
  sessionId: _sessionId,
  privacyPolicyUrl = "/privacy-policy",
  onOpenSupport,
  supportHref,
  supportLabel: supportLabelProp,
  consentEnabled = false,
  onToggleConsent,
  consentDisabled = false
}) => {
  const t = useT();
  const supportLabel = t.withProp("search.supportLabel", supportLabelProp);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const contentId = "privacy-settings-content";
  const closeWithAnimation = () => {
    if (!isExpanded || isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      setIsExpanded(false);
      setIsClosing(false);
    }, 250);
  };
  const handleToggleExpand = () => {
    if (isExpanded) {
      closeWithAnimation();
    } else {
      setIsExpanded(true);
    }
  };
  const handleToggleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleToggleExpand();
    }
  };
  const handleConsentKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!consentDisabled) {
        onToggleConsent == null ? void 0 : onToggleConsent();
      }
    }
  };
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: `omniguide-privacy ${isExpanded ? "omniguide-privacy--expanded" : ""}`
    },
    /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: handleToggleExpand,
        onKeyDown: handleToggleKeyDown,
        className: "omniguide-privacy__toggle",
        "data-hovered": isHovered,
        onMouseEnter: () => setIsHovered(true),
        onMouseLeave: () => setIsHovered(false),
        "aria-expanded": isExpanded,
        "aria-controls": contentId,
        "aria-label": t(isExpanded ? "privacy.toggleExpanded" : "privacy.toggleCollapsed")
      },
      /* @__PURE__ */ React.createElement("span", null, t("privacy.toggle")),
      /* @__PURE__ */ React.createElement(SearchChevronDownIcon, { expanded: isExpanded })
    ),
    (isExpanded || isClosing) && /* @__PURE__ */ React.createElement(
      "div",
      {
        id: contentId,
        className: `omniguide-privacy__content ${isClosing ? "omniguide-privacy__content--closing" : ""}`,
        role: "region",
        "aria-label": t("privacy.options")
      },
      onToggleConsent && /* @__PURE__ */ React.createElement("div", { className: "omniguide-privacy__row" }, /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: consentDisabled ? void 0 : onToggleConsent,
          onKeyDown: handleConsentKeyDown,
          className: `omniguide-privacy__switch ${consentDisabled ? "omniguide-privacy__switch--disabled" : ""}`,
          "data-enabled": consentDisabled ? false : consentEnabled,
          role: "switch",
          "aria-checked": consentDisabled ? false : consentEnabled,
          "aria-disabled": consentDisabled || void 0,
          "aria-label": t(consentDisabled ? "privacy.consentUnavailable" : consentEnabled ? "privacy.consentEnabled" : "privacy.consentDisabled"),
          style: consentDisabled ? { cursor: "not-allowed", opacity: 0.5 } : void 0
        },
        /* @__PURE__ */ React.createElement("span", { className: `omniguide-privacy__knob ${!consentDisabled && consentEnabled ? "omniguide-privacy__knob--enabled" : ""}` })
      ), /* @__PURE__ */ React.createElement("span", { className: "omniguide-privacy__label", id: "consent-label" }, consentDisabled ? t("privacy.enableViaCookies") : rich(t("privacy.consentReadMore"), { link: /* @__PURE__ */ React.createElement("a", { className: "omniguide-privacy__oneline", href: privacyPolicyUrl }, t("privacy.readMore")) }))),
      /* @__PURE__ */ React.createElement("div", { className: "omniguide-privacy__row" }, /* @__PURE__ */ React.createElement(
        "button",
        {
          className: "omniguide-privacy__link",
          onClick: () => {
            if (onResetChat) {
              onResetChat();
            }
          },
          "aria-label": t("privacy.clearSessionLabel")
        },
        t("privacy.clearSession")
      )),
      (supportHref || onOpenSupport) && /* @__PURE__ */ React.createElement("div", { className: "omniguide-privacy__row" }, supportHref ? /* @__PURE__ */ React.createElement(
        "a",
        {
          className: "omniguide-privacy__link",
          href: supportHref,
          target: "_blank",
          rel: "noopener noreferrer",
          onClick: onOpenSupport,
          "aria-label": supportLabel
        },
        supportLabel
      ) : /* @__PURE__ */ React.createElement(
        "button",
        {
          className: "omniguide-privacy__link",
          onClick: onOpenSupport,
          "aria-label": supportLabel
        },
        supportLabel
      )),
      /* @__PURE__ */ React.createElement("div", { style: { height: "16px" }, "aria-hidden": "true" }),
      /* @__PURE__ */ React.createElement("p", { className: "omniguide-privacy__disclaimer" }, t("privacy.disclaimer")),
      /* @__PURE__ */ React.createElement("p", { className: "omniguide-privacy__disclaimer" }, rich(t("privacy.readPolicy"), { link: /* @__PURE__ */ React.createElement("a", { href: `${privacyPolicyUrl}/` }, t("privacy.policyLink")) }))
    )
  );
};
function isValidNavigationUrl(url, baseUrl = window.location.origin) {
  if (!url || typeof url !== "string") {
    return false;
  }
  try {
    const fullUrl = url.startsWith("http://") || url.startsWith("https://") ? url : new URL(url, baseUrl).href;
    const parsed = new URL(fullUrl);
    const allowedProtocols = ["http:", "https:"];
    if (!allowedProtocols.includes(parsed.protocol)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
function safeNavigate(url, baseUrl = window.location.origin, options = {}) {
  if (!isValidNavigationUrl(url, baseUrl)) {
    return false;
  }
  const { newTab = false, event } = options;
  const openInNewTab = newTab || (event == null ? void 0 : event.ctrlKey) || (event == null ? void 0 : event.metaKey);
  if (openInNewTab) {
    window.open(url, "_blank", "noopener,noreferrer");
  } else {
    window.location.href = url;
  }
  return true;
}
function buildSameOriginUrl(baseUrl, path, params = {}) {
  const href = buildSafeUrl(baseUrl, path, params);
  if (!href) return null;
  try {
    const base = baseUrl || window.location.origin;
    if (new URL(href).origin !== new URL(base).origin) return null;
  } catch {
    return null;
  }
  return href;
}
function buildPageUrl(baseUrl, path) {
  const href = buildSafeUrl(baseUrl, path);
  return href ? addPageUrlSuffix(href, baseUrl) : null;
}
function buildSafeUrl(baseUrl, path, params = {}) {
  try {
    if (path && (path.startsWith("javascript:") || path.startsWith("data:") || path.startsWith("vbscript:"))) {
      return null;
    }
    const resolvedBase = (baseUrl || window.location.origin).replace(/\/+$/, "");
    const url = path && (path.startsWith("http://") || path.startsWith("https://")) ? new URL(path) : new URL(path || "", resolvedBase);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== void 0 && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });
    if (!isValidNavigationUrl(url.href)) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}
function withChip(chips, pill) {
  const chip = { attribute_id: pill.attribute_id, label: pill.label, value_ids: [...pill.value_ids] };
  const same = chips.find((c) => c.attribute_id === pill.attribute_id);
  if (same) return sameIds(same.value_ids, pill.value_ids) ? chips : chips.map((c) => c === same ? chip : c);
  return chips.length >= TYPEAHEAD_MAX_FILTERS ? chips : [...chips, chip];
}
function withChips(callback, query, chips) {
  if (chips.length > 0) callback(query, chips);
  else callback(query);
}
function isTouchClick(event) {
  return event.nativeEvent.pointerType === "touch";
}
function chipFilters(chips) {
  return chips.map((c) => ({ value_ids: c.value_ids }));
}
function sameIds(a, b) {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}
const MAX_INPUT_LENGTH = 200;
const TopFieldWrap = ({ wrap, children }) => wrap ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__input-wrap" }, children) : /* @__PURE__ */ React.createElement(React.Fragment, null, children);
const SearchChatInput = ({
  onSendMessage,
  isLoading = false,
  isCategory = false,
  isCollapsed = false,
  onCollapseToggle,
  onResetChat,
  hasConversation = false,
  autoFocusAfterSend = false,
  privacySettingsProps,
  connectionStatus,
  reconnectInfo,
  topSearch = false,
  onSearchSubmit,
  onValueChange,
  placeholder,
  askInitiallyExpanded = false,
  submitLabel,
  jump = null,
  aiSearchStoreUrl,
  fill: fill2 = null,
  isQuestion = false,
  onQuestionSubmit,
  chips = [],
  onRemoveChip,
  onClearChips
}) => {
  const t = useT();
  const [input, setInput] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [showInputLimitError, setShowInputLimitError] = useState(false);
  const [askExpanded, setAskExpanded] = useState(askInitiallyExpanded);
  const inputRef = useRef(null);
  const prevIsLoadingRef = useRef(isLoading);
  const isConnectionDisabled = connectionStatus === "connecting" || connectionStatus === "reconnecting" || connectionStatus === "disconnected";
  const isDisabled = isLoading || isConnectionDisabled;
  const countdown = useCountdown(reconnectInfo, connectionStatus === "reconnecting");
  const getPlaceholder = () => {
    if (topSearch) return t("input.placeholderTop");
    if (isCategory) return placeholder ?? t("input.placeholderCategory");
    return placeholder ?? t("input.placeholderDefault");
  };
  const fillSeq = fill2 == null ? void 0 : fill2.seq;
  useEffect(() => {
    var _a;
    if (!fill2) return;
    setInput(fill2.value);
    onValueChange == null ? void 0 : onValueChange(fill2.value);
    (_a = inputRef.current) == null ? void 0 : _a.focus({ preventScroll: true });
  }, [fillSeq]);
  useEffect(() => {
    if (prevIsLoadingRef.current && !isLoading && inputRef.current && autoFocusAfterSend) {
      inputRef.current.focus({ preventScroll: true });
    }
    prevIsLoadingRef.current = isLoading;
  }, [isLoading, autoFocusAfterSend]);
  useEffect(() => {
    if (isCategory) return;
    const id = window.setTimeout(() => {
      var _a;
      return (_a = inputRef.current) == null ? void 0 : _a.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(id);
  }, [isCategory]);
  const wasDisabledRef = useRef(isDisabled);
  useEffect(() => {
    var _a;
    const reEnabled = wasDisabledRef.current && !isDisabled;
    wasDisabledRef.current = isDisabled;
    if (!reEnabled || !topSearch) return;
    if (document.activeElement === inputRef.current) return;
    if (document.activeElement && document.activeElement !== document.body) return;
    (_a = inputRef.current) == null ? void 0 : _a.focus({ preventScroll: true });
  }, [isDisabled, topSearch]);
  useEffect(() => {
    var _a;
    if (askExpanded) {
      (_a = inputRef.current) == null ? void 0 : _a.focus({ preventScroll: true });
    }
  }, [askExpanded]);
  const handleSubmit = (e) => {
    e.preventDefault();
    if (asks) {
      onQuestionSubmit == null ? void 0 : onQuestionSubmit(input.trim());
      return;
    }
    if (topSearch && (jumpHref || onSearchSubmit)) {
      go();
      return;
    }
    const trimmedInput = input.trim();
    if (trimmedInput && !isDisabled) {
      const messageToSend = trimmedInput;
      setInput("");
      onValueChange == null ? void 0 : onValueChange("");
      setShowInputLimitError(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      onSendMessage(messageToSend);
    }
  };
  const jumpHref = useMemo(() => {
    if (!jump) return null;
    const base = aiSearchStoreUrl || (typeof document !== "undefined" ? document.baseURI : void 0);
    const href = buildSameOriginUrl(base, jump.url);
    return href && addPageUrlSuffix(href, base);
  }, [jump, aiSearchStoreUrl]);
  useEffect(() => {
    if (jump && !jumpHref) {
      logger.warn("Typeahead jump refused: url is not on the store origin", {
        url: jump.url,
        label: jump.label
      });
    }
  }, [jump, jumpHref]);
  const searchQuery = onSearchSubmit ? input.trim() : "";
  const asks = Boolean(topSearch && isQuestion && onQuestionSubmit && input.trim());
  const canGo = Boolean(jumpHref || searchQuery);
  const go = () => {
    if (jumpHref) safeNavigate(jumpHref);
    else if (searchQuery && onSearchSubmit) withChips(onSearchSubmit, searchQuery, chips);
  };
  const jumpPhrase = !asks && jump && jumpHref ? t(jump.source.toLowerCase() === "curated" ? "input.jumpViewMore" : "input.jumpNavigate", { label: jump.label }) : null;
  const handleInputChange = (e) => {
    setValue(e.target.value);
  };
  const handleChipBackspace = (e) => {
    if (e.key !== "Backspace" || e.repeat || input !== "" || chips.length === 0 || !onRemoveChip) return;
    e.preventDefault();
    onRemoveChip(chips.length - 1);
  };
  const setValue = (value) => {
    setInput(value);
    onValueChange == null ? void 0 : onValueChange(value);
    setShowInputLimitError(value.length >= MAX_INPUT_LENGTH);
  };
  const handleInputPaste = (e) => {
    var _a;
    const pastedText = ((_a = e.clipboardData) == null ? void 0 : _a.getData("text")) || "";
    const currentValue = input;
    const target2 = e.target;
    const selectionStart = target2.selectionStart || 0;
    const selectionEnd = target2.selectionEnd || 0;
    const resultingLength = currentValue.length - (selectionEnd - selectionStart) + pastedText.length;
    if (resultingLength > MAX_INPUT_LENGTH) {
      setShowInputLimitError(true);
    }
  };
  const handleFocus = () => {
    setIsInputFocused(true);
    if (isCollapsed && onCollapseToggle) {
      onCollapseToggle();
    }
  };
  const inputId = "chat-input";
  const errorId = "chat-input-error";
  const jumpHintId = `${inputId}-jump-hint`;
  const canStartOver = hasConversation && !!onResetChat && !isCategory;
  return /* @__PURE__ */ React.createElement("div", { className: `omniguide-chat__input-container ${topSearch ? "omniguide-chat__input-container--top" : ""} ${isCategory ? "omniguide-chat__input-container--category" : ""} ${isCollapsed ? "omniguide-chat__input-container--collapsed" : ""}` }, isCategory && !askExpanded ? /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-chat__ask-toggle",
      onClick: () => setAskExpanded(true)
    },
    t("input.askToggle")
  ) : /* @__PURE__ */ React.createElement(
    "form",
    {
      onSubmit: handleSubmit,
      className: `omniguide-chat__input-form ${topSearch ? "omniguide-chat__input-form--top" : ""} ${isCategory ? "omniguide-chat__input-form--category" : ""}`,
      "data-focused": isInputFocused,
      role: "search",
      "aria-label": t("input.formLabel")
    },
    topSearch && /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__input-leading-icon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(SearchMagnifierIcon, null)),
    isCategory && /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__input-search-icon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", xmlns: "http://www.w3.org/2000/svg" }, /* @__PURE__ */ React.createElement("circle", { cx: "11", cy: "11", r: "7", stroke: "currentColor", strokeWidth: "2" }), /* @__PURE__ */ React.createElement("path", { d: "m20 20-3.5-3.5", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }))),
    /* @__PURE__ */ React.createElement("label", { htmlFor: inputId, className: "omniguide-sr-only" }, t("input.fieldLabel")),
    /* @__PURE__ */ React.createElement(TopFieldWrap, { wrap: topSearch }, /* @__PURE__ */ React.createElement(
      "input",
      {
        id: inputId,
        ref: inputRef,
        type: "text",
        value: input,
        onChange: handleInputChange,
        onKeyDown: topSearch ? handleChipBackspace : void 0,
        onPaste: handleInputPaste,
        placeholder: getPlaceholder(),
        disabled: isDisabled,
        maxLength: MAX_INPUT_LENGTH,
        autoFocus: topSearch,
        className: `omniguide-chat__input ${isCategory ? "omniguide-chat__input--category" : ""}`,
        "aria-describedby": [
          topSearch && jumpPhrase ? jumpHintId : null,
          showInputLimitError ? errorId : null
        ].filter(Boolean).join(" ") || void 0,
        "aria-invalid": showInputLimitError,
        onFocus: handleFocus,
        onBlur: (e) => {
          var _a, _b;
          if ((_b = (_a = e.relatedTarget) == null ? void 0 : _a.matches) == null ? void 0 : _b.call(_a, "a, button, input, select, textarea")) {
            return;
          }
          setIsInputFocused(false);
        }
      }
    ), topSearch && // Not a live region: a polite region on the keystroke
    // cadence would speak on every letter. Wired to the input
    // with aria-describedby instead: read on focus, re-readable
    // on demand, never interrupting.
    //
    // Rendered AFTER the field on purpose — before it, it sat
    // where a placeholder would and shoved the caret sideways
    // the moment a jump landed.
    /* @__PURE__ */ React.createElement(
      "span",
      {
        id: jumpHintId,
        className: "omniguide-chat__jump-hint",
        "data-empty": jumpPhrase ? void 0 : "true"
      },
      /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__jump-hint-full" }, jumpPhrase),
      /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__jump-hint-compact", "aria-hidden": "true" }, (jump == null ? void 0 : jump.label) ? `↵ ${jump.label}` : "")
    )),
    topSearch && (input || chips.length > 0) && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "omniguide-chat__clear-btn",
        "aria-label": t("common.clear"),
        onClick: () => {
          var _a;
          setValue("");
          onClearChips == null ? void 0 : onClearChips();
          (_a = inputRef.current) == null ? void 0 : _a.focus({ preventScroll: true });
        }
      },
      /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M18 6 6 18M6 6l12 12" }))
    ),
    topSearch && // One element, always. Swapping <button> for <span> at the
    // same position makes React unmount the focused control and
    // drop focus to <body> — a keyboard user Tabbed onto the
    // arrow loses their place the instant the jump changes, and
    // the modal's focus trap has nothing to recover from.
    //
    // So it stays a button and toggles: disabled and out of the
    // a11y tree when there is nowhere to go, which keeps the
    // SOI-2263 rule that it must never announce an action it
    // cannot perform.
    /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: `omniguide-chat__go-btn ${canGo ? "omniguide-chat__go-btn--active" : ""}`,
        disabled: !canGo || isDisabled,
        "aria-hidden": canGo ? void 0 : true,
        tabIndex: canGo ? void 0 : -1,
        "aria-label": jump && jumpHref ? t("input.goTo", { label: jump.label }) : canGo ? t("input.searchFor", { query: searchQuery }) : void 0,
        onClick: go
      },
      /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M5 12H19M19 12L12 5M19 12L12 19", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round" }))
    ),
    !topSearch && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "submit",
        disabled: !input.trim() || isDisabled,
        className: `omniguide-chat__submit-btn ${isCategory ? "omniguide-chat__submit-btn--category" : ""}`,
        "data-disabled": !input.trim() || isDisabled,
        "data-focused": isInputFocused,
        "aria-label": t(isLoading ? "input.sending" : "input.sendMessage")
      },
      /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__submit-label" }, submitLabel ?? t("common.send")),
      /* @__PURE__ */ React.createElement("svg", { xmlns: "http://www.w3.org/2000/svg", width: "19", height: "19", viewBox: "0 0 19 19", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { d: "M14.2002 7.90792L7.9422 1.64991L9.5921 0L18.6667 9.07459L9.5921 18.149L7.9422 16.4991L14.2002 10.2413H0V7.90792H14.2002Z", fill: "currentColor" }))
    )
  ), showInputLimitError && /* @__PURE__ */ React.createElement("p", { id: errorId, className: "omniguide-chat__input-error", role: "alert" }, t("input.maxLength", { max: MAX_INPUT_LENGTH })), !topSearch && (privacySettingsProps || isCategory && isConnectionDisabled || canStartOver) && /* @__PURE__ */ React.createElement("div", { className: "omniguide-chat__input-footer" }, privacySettingsProps ? /* @__PURE__ */ React.createElement(
    SearchPrivacySettings,
    {
      ...privacySettingsProps,
      onResetChat
    }
  ) : /* @__PURE__ */ React.createElement("div", null), canStartOver && /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-chat__new-conversation-btn", onClick: onResetChat }, t("input.newConversation")), isCategory && isConnectionDisabled && /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__input-status" }, connectionStatus === "disconnected" ? t("common.unableToConnect") : connectionStatus === "reconnecting" && reconnectInfo && reconnectInfo.attempt >= 2 ? countdown !== null && countdown > 0 ? t("connection.nextTry", { seconds: countdown, attempt: reconnectInfo.attempt, max: reconnectInfo.maxAttempts }) : rich(t("connection.reconnectingDots", { attempt: reconnectInfo.attempt, max: reconnectInfo.maxAttempts }), { dots: /* @__PURE__ */ React.createElement(ConnectingDots, null) }) : rich(t("connection.connecting"), { dots: /* @__PURE__ */ React.createElement(ConnectingDots, null) }))));
};
const ConnectingDots = () => /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__connecting-dots" }, /* @__PURE__ */ React.createElement("span", null, "."), /* @__PURE__ */ React.createElement("span", null, "."), /* @__PURE__ */ React.createElement("span", null, "."));
const SearchAnswerSkeleton = ({
  connectionLost = false,
  connectionStatus,
  reconnectInfo
}) => {
  const t = useT();
  const countdown = useCountdown(reconnectInfo, connectionStatus === "reconnecting");
  if (connectionLost && connectionStatus === "reconnecting" && reconnectInfo && reconnectInfo.attempt >= 2) {
    return (
      // Inside the chat log: SearchChatPanel announces the connection state.
      /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton omniguide-answer-skeleton--lost", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("p", { className: "omniguide-answer-skeleton__lost-text" }, countdown !== null && countdown > 0 ? t("connection.nextTry", { seconds: countdown, attempt: reconnectInfo.attempt, max: reconnectInfo.maxAttempts }) : rich(t("connection.reconnectingDots", { attempt: reconnectInfo.attempt, max: reconnectInfo.maxAttempts }), { dots: /* @__PURE__ */ React.createElement(ConnectingDots, null) })))
    );
  }
  if (connectionLost) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton omniguide-answer-skeleton--lost", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("p", { className: "omniguide-answer-skeleton__lost-text" }, t("connection.lostWaiting")));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton__line", style: { width: "100%" } }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton__line", style: { width: "85%" } }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton__line", style: { width: "65%" } }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-answer-skeleton__line", style: { width: "40%" } }));
};
const KINDS = /* @__PURE__ */ new Set(["number", "choice"]);
const isAmount = (raw) => raw.trim() !== "" && Number.isFinite(Number(raw)) && Number(raw) >= 0;
const initial = (fields) => Object.fromEntries(fields.map((f) => [f.topic, f.value == null ? "" : String(f.value)]));
function said(field, value) {
  var _a, _b;
  if (field.kind === "choice") return ((_b = (_a = field.options) == null ? void 0 : _a.find((o) => o.id === value)) == null ? void 0 : _b.label) ?? value;
  return field.unit ? translate("form.number", { value, unit: field.unit }) : value;
}
function formSave(fields, before, after) {
  const changed = fields.filter((f) => KINDS.has(f.kind) && after[f.topic] !== "" && after[f.topic] !== before[f.topic]);
  if (changed.length === 0 || changed.some((f) => f.kind === "number" && !isAmount(after[f.topic]))) return null;
  const answers = Object.fromEntries(changed.map((f) => [f.topic, f.kind === "number" ? Number(after[f.topic]) : after[f.topic]]));
  const shown = changed.map((f) => translate("chat.pickLabelled", { label: f.text, answer: said(f, after[f.topic]) })).reduce((picks, pick) => translate("chat.picksJoined", { picks, pick }));
  return { content: translate("form.save"), body: { metadata: { answers } }, shown };
}
const PILLS_MAX = 16;
const Pills = ({ field, value, onChange }) => /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__options" }, (field.options ?? []).map((o) => /* @__PURE__ */ React.createElement("label", { key: o.id, className: `omniguide-form__option${value === o.id ? " omniguide-form__option--on" : ""}` }, /* @__PURE__ */ React.createElement("input", { type: "radio", name: field.topic, value: o.id, checked: value === o.id, onChange: () => onChange(o.id) }), o.label)));
const Dropdown = ({ field, value, onChange }) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement("select", { className: "omniguide-form__select", value, "aria-label": field.text, onChange: (e) => onChange(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "", disabled: true }, t("form.choose")), (field.options ?? []).map((o) => /* @__PURE__ */ React.createElement("option", { key: o.id, value: o.id }, o.label)));
};
const Field = (props) => {
  var _a;
  const { field, value, onChange } = props;
  const Choice = (((_a = field.options) == null ? void 0 : _a.length) ?? 0) > PILLS_MAX ? Dropdown : Pills;
  return /* @__PURE__ */ React.createElement("fieldset", { className: `omniguide-form__field omniguide-form__field--${field.kind}` }, /* @__PURE__ */ React.createElement("legend", { className: "omniguide-form__label" }, field.text), field.kind === "number" ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__number" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "number",
      min: 0,
      step: "any",
      inputMode: "decimal",
      value,
      "aria-label": field.text,
      onChange: (e) => onChange(e.target.value)
    }
  ), field.unit && /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__unit" }, field.unit)) : /* @__PURE__ */ React.createElement(Choice, { ...props }));
};
const Form = ({ frame, onSave, onCancel }) => {
  const t = useT();
  const ref = useRef(null);
  useEffect(() => {
    var _a, _b;
    (_b = (_a = ref.current) == null ? void 0 : _a.querySelector("input, select, textarea")) == null ? void 0 : _b.focus();
  }, []);
  const fields = frame.fields.filter((f) => KINDS.has(f.kind));
  const [before] = useState(() => initial(fields));
  const [values, setValues] = useState(before);
  const save = formSave(fields, before, values);
  return /* @__PURE__ */ React.createElement("form", { ref, className: "omniguide-form", onSubmit: (e) => {
    e.preventDefault();
    if (save) onSave(save);
  } }, fields.map((f) => /* @__PURE__ */ React.createElement(
    Field,
    {
      key: f.topic,
      field: f,
      value: values[f.topic] ?? "",
      onChange: (v) => setValues((prev) => ({ ...prev, [f.topic]: v }))
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "omniguide-form__actions" }, /* @__PURE__ */ React.createElement("button", { type: "submit", className: "omniguide-form__save", disabled: !save }, t("form.save")), /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-form__cancel", onClick: onCancel }, t("form.cancel"))));
};
const groupLabel = (base, group) => {
  const id = `${base}.${group}`;
  return id in en ? id : base;
};
const Measure = () => /* @__PURE__ */ React.createElement(
  "svg",
  {
    viewBox: "0 0 50 50",
    width: "26",
    height: "26",
    "aria-hidden": "true",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  },
  /* @__PURE__ */ React.createElement("path", { d: "M7 31l3 3M11 27l6 6M15 23l3 3M19 19l6 6M23 15l3 3M27 11l6 6M31 7l3 3" }),
  /* @__PURE__ */ React.createElement("rect", { x: "16.3", y: "1.9", width: "17.3", height: "46.1", transform: "rotate(45 25 25)" })
);
const GROUP_ICONS = { sizing: Measure };
const heldLine = (held) => held.map((f) => translate("chat.pickLabelled", { label: f.text, answer: said(f, String(f.value)) })).join(" · ");
const Chevron = () => /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__chevron", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
  "svg",
  {
    viewBox: "0 0 14 14",
    width: "16",
    height: "16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.9",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  },
  /* @__PURE__ */ React.createElement("path", { d: "M3 7h8M7.5 3.5L11 7l-3.5 3.5" })
));
const renders = (frame) => frame.fields.some((f) => KINDS.has(f.kind));
const heldFields = (frame) => frame.fields.filter((f) => KINDS.has(f.kind) && f.value != null && f.value !== "");
const isHeld = (frame) => frame.delivery === "offer" && heldFields(frame).length > 0;
function target(fits, group) {
  var _a;
  const mine = (fits ?? []).filter((f) => f.group === group);
  if (!mine.length || mine.some((f) => f.closest)) return null;
  const counts = /* @__PURE__ */ new Map();
  for (const f of mine) if (f.value) counts.set(f.value, (counts.get(f.value) ?? 0) + 1);
  return ((_a = [...counts].find(([, n]) => n * 2 > mine.length)) == null ? void 0 : _a[0]) ?? null;
}
const Offer$1 = ({ frame, forms, fits }) => {
  var _a;
  const t = useT();
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    var _a2;
    if (open) wasOpen.current = true;
    else if (wasOpen.current) (_a2 = button.current) == null ? void 0 : _a2.focus();
  }, [open]);
  const Icon = GROUP_ICONS[frame.group];
  const panel = `omniguide-form__panel omniguide-form__panel--${frame.group}`;
  if (open) {
    return /* @__PURE__ */ React.createElement("div", { className: panel }, /* @__PURE__ */ React.createElement(Form, { frame, onSave: forms.onSave, onCancel: () => setOpen(false) }));
  }
  if (isHeld(frame)) {
    const aim = target(fits, frame.group);
    const line = aim ? t(groupLabel("form.target", frame.group), { value: aim }) : heldLine(heldFields(frame));
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        ref: button,
        type: "button",
        className: `omniguide-form__summary omniguide-form__summary--${frame.group}`,
        "aria-label": `${t(groupLabel("form.edit", frame.group))}: ${line}`,
        onClick: () => setOpen(true)
      },
      Icon && /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__summary-icon" }, /* @__PURE__ */ React.createElement(Icon, null)),
      /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__held" }, line),
      /* @__PURE__ */ React.createElement(Chevron, null)
    );
  }
  return /* @__PURE__ */ React.createElement("button", { ref: button, type: "button", className: `${panel} omniguide-form__open`, onClick: () => setOpen(true) }, Icon && /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__icon" }, /* @__PURE__ */ React.createElement(Icon, null)), /* @__PURE__ */ React.createElement("span", { className: "omniguide-form__open-label" }, t.withProp(groupLabel("form.open", frame.group), (_a = forms.buttons) == null ? void 0 : _a[frame.group])), /* @__PURE__ */ React.createElement(Chevron, null));
};
const HeldAnswers = ({ frames, forms, fits }) => {
  const held = frames.filter((f) => renders(f) && isHeld(f));
  return held.length ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-held" }, held.map((f) => /* @__PURE__ */ React.createElement(Offer$1, { key: f.group, frame: f, forms, fits }))) : null;
};
const OfferedQuestions = ({ frames, forms }) => {
  const offered = frames.filter((f) => renders(f) && !isHeld(f));
  return offered.length ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-offered" }, offered.map((f) => /* @__PURE__ */ React.createElement(Offer$1, { key: f.group, frame: f, forms }))) : null;
};
function cardFits(product) {
  return (product.fit ?? []).filter((f) => (f == null ? void 0 : f.group) && (f.basis || f.value)).map((f) => ({
    group: f.group,
    basis: f.basis ?? null,
    value: f.value ?? null,
    closest: Boolean(f.closest)
  }));
}
function fitLabel(t, fit) {
  return fit.value ? t(fit.closest ? "fit.closest" : "fit.value", { value: fit.value }) : t(fit.closest ? "fit.closestBasis" : "fit.basis", { basis: fit.basis ?? "" });
}
const FitBadge = ({ fit }) => {
  const t = useT();
  const label2 = fitLabel(t, fit);
  const Icon = GROUP_ICONS[fit.group];
  return /* @__PURE__ */ React.createElement(
    "p",
    {
      className: `omniguide-fit omniguide-fit--${fit.group}${fit.closest ? " omniguide-fit--closest" : ""}`,
      title: fit.basis ?? void 0
    },
    Icon && /* @__PURE__ */ React.createElement("span", { className: "omniguide-fit__icon" }, /* @__PURE__ */ React.createElement(Icon, null)),
    /* @__PURE__ */ React.createElement("span", null, label2)
  );
};
const SearchProgressTicker = ({ steps }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const latest = steps.length - 1;
  if (latest < 0) return null;
  const previous = steps[latest - 1];
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-progress", "data-open": open }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-progress__ticker",
      "aria-expanded": open,
      onClick: () => setOpen((o) => !o)
    },
    /* @__PURE__ */ React.createElement("span", { className: "omniguide-progress__window", "aria-hidden": "true" }, previous !== void 0 && /* @__PURE__ */ React.createElement("span", { key: `out-${latest}`, className: "omniguide-progress__line omniguide-progress__line--out" }, previous), /* @__PURE__ */ React.createElement("span", { key: `in-${latest}`, className: "omniguide-progress__line omniguide-progress__line--in" }, steps[latest])),
    /* @__PURE__ */ React.createElement("span", { className: "omniguide-progress__toggle" }, open ? t("chat.hideSteps") : t("chat.steps", { count: steps.length }))
  ), open && /* @__PURE__ */ React.createElement("ol", { className: "omniguide-progress__steps" }, steps.map((step, i) => (
    // Append-only and lines may repeat, so the position is the stable key.
    // eslint-disable-next-line react/no-array-index-key
    /* @__PURE__ */ React.createElement("li", { key: i, className: "omniguide-progress__step", "aria-current": i === latest ? "step" : void 0 }, step)
  ))));
};
const QUESTION_WORDS = ["what", "which", "how", "why", "can", "does", "do", "is", "are", "should", "when", "where", "who", "will", "whats", "what's"];
const ADVISORY_RE = /\b(best|vs|versus|difference|compare|recommend|help me|better|ideal|suitable|which|good for)\b/;
function detectQuestion(raw) {
  const s = (raw || "").trim().toLowerCase();
  if (!s) return false;
  if (s.endsWith("?")) return true;
  const words = s.split(/\s+/);
  if (QUESTION_WORDS.includes(words[0] ?? "")) return true;
  if (ADVISORY_RE.test(s)) return true;
  return words.length >= 6;
}
function refineByBrand(brand, typed) {
  const brandWords = brand.toLowerCase().split(/\s+/).filter(Boolean);
  const words = typed.split(/\s+/).filter(Boolean);
  const namesBrand = (word) => {
    const w = word.toLowerCase();
    return brandWords.some((b) => words.length === 1 ? b.startsWith(w) : b === w || b === `${w}s` || b === `${w}es`);
  };
  const rest = words.filter((word) => !namesBrand(word));
  return [brand.trim(), ...rest].join(" ");
}
function useHitPriceState(hit) {
  return usePriceOverride({ sku: hit.sku, isRange: quotesRange(displayPriceRange(hit)) });
}
function HitRangePrice({ hit, pending: pending2, format, className }) {
  const range = displayPriceRange(hit);
  if (!range) return null;
  return /* @__PURE__ */ React.createElement("span", { className }, /* @__PURE__ */ React.createElement(PriceRange, { range, sku: hit.sku, pending: pending2, format }));
}
const num = (n, digits = 2) => typeof n === "number" ? n.toLocaleString("en-US", { maximumFractionDigits: digits }) : String(n);
const label = (key) => key.replace(/_/g, " ");
function factorDetails(factor) {
  return Object.entries(factor).filter(([k, v]) => k !== "ranked" && k !== "rules" && k !== "active_rule_ids" && v !== null && typeof v !== "object").map(([k, v]) => `${label(k)}: ${typeof v === "number" ? num(v) : String(v)}`).join(" · ");
}
function RuleList({ rules }) {
  return /* @__PURE__ */ React.createElement("ul", { className: "omniguide-ta-rank__rules" }, rules.map((r) => /* @__PURE__ */ React.createElement("li", { key: r.id }, r.type, " ", num(r.weight_pct), "% on ", r.scope, r.active && /* @__PURE__ */ React.createElement("span", { className: "omniguide-ta-rank__muted" }, " (", r.active[0] ?? "…", " → ", r.active[1] ?? "open-ended", ")"), r.reason && /* @__PURE__ */ React.createElement("span", { className: "omniguide-ta-rank__muted" }, " — ", r.reason))));
}
function Factors({ factors }) {
  const entries2 = Object.entries(factors).filter(
    ([k, v]) => k !== "demand_formula" && v && typeof v === "object" && "ranked" in v
  );
  return /* @__PURE__ */ React.createElement(React.Fragment, null, entries2.map(([key, f]) => /* @__PURE__ */ React.createElement(React.Fragment, { key }, /* @__PURE__ */ React.createElement("dt", null, label(key), !f.ranked && /* @__PURE__ */ React.createElement("span", { className: "omniguide-ta-rank__muted" }, " (not ranked)")), /* @__PURE__ */ React.createElement("dd", null, factorDetails(f), Array.isArray(f["rules"]) && f["rules"].length > 0 && /* @__PURE__ */ React.createElement(RuleList, { rules: f["rules"] })))));
}
function DemandFormula({ formula }) {
  const revenue = Object.entries(formula.revenue).map(([k, v]) => `${k} $${num(v, 0)}`).join(" · ");
  const terms = Object.entries(formula.terms).map(([k, v]) => `${k} = ${num(v)}`).join(" + ");
  const multiplier = Object.entries(formula).find(([k]) => k.startsWith("merch_multiplier"));
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("dt", null, "demand"), /* @__PURE__ */ React.createElement("dd", null, "revenue: ", revenue, /* @__PURE__ */ React.createElement("br", null), "(", terms, ")", multiplier && ` × ${num(multiplier[1])} ${multiplier[0].replace("merch_multiplier", "merch")}`, " → popularity now ", num(formula.popularity_now)));
}
function TypeaheadRankingPanel({ ranking }) {
  return /* @__PURE__ */ React.createElement(OmniguideErrorBoundary, { fallback: null }, /* @__PURE__ */ React.createElement(RankingDetails, { ranking }));
}
function RankingDetails({ ranking }) {
  const { sort, factors } = ranking;
  return /* @__PURE__ */ React.createElement("details", { className: "omniguide-ta-rank" }, /* @__PURE__ */ React.createElement("summary", { tabIndex: -1, onMouseDown: (e) => e.preventDefault() }, "Ranking: ", ranking.lane, " #", ranking.lane_position + 1, " · tier ", sort.eval_weight), /* @__PURE__ */ React.createElement("dl", null, /* @__PURE__ */ React.createElement("dt", null, "sort"), /* @__PURE__ */ React.createElement("dd", null, "tier ", sort.eval_weight, " (", sort.eval_clause, ") → text match ≈", sort.text_match, " → popularity ", num(sort.popularity)), /* @__PURE__ */ React.createElement(Factors, { factors }), factors.demand_formula && /* @__PURE__ */ React.createElement(DemandFormula, { formula: factors.demand_formula }), ranking.family_ranked_by && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("dt", null, "family ranked by"), /* @__PURE__ */ React.createElement("dd", null, ranking.family_ranked_by)), ranking.indexed_at && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("dt", null, "indexed"), /* @__PURE__ */ React.createElement("dd", null, ranking.indexed_at))));
}
const useIsMobile = (breakpoint = 768) => {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < breakpoint);
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < breakpoint);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, [breakpoint]);
  return isMobile;
};
const PHONE_MAX = 720;
const SHEET_PRODUCT_COUNT = 10;
const RAIL_LIMITS = { searches: 5, categories: 6, brands: 4, content: 3 };
const SearchSheet = (props) => /* @__PURE__ */ React.createElement("div", { className: props.loading ? "omniguide-sheet omniguide-sheet--loading" : "omniguide-sheet", "aria-busy": props.loading || void 0 }, props.query ? /* @__PURE__ */ React.createElement(TypedState, { ...props }) : /* @__PURE__ */ React.createElement(OpeningState, { ...props }));
const viewOf = ({ query, countedQuery, sections, totalFound, isQuestion, noMatches }) => ({ query, countedQuery, sections, totalFound, isQuestion, noMatches });
const StickySearchSheet = ({ settled: settled2, ...props }) => {
  const shown = useRef(viewOf(props));
  if (settled2) shown.current = viewOf(props);
  return /* @__PURE__ */ React.createElement(SearchSheet, { ...props, ...shown.current, guide: settled2 ? props.guide : null, liveQuery: props.query });
};
const OpeningState = (props) => /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__main omniguide-sheet__main--opening" }, props.quickFilters, /* @__PURE__ */ React.createElement(Chips, { ...props }), props.footer);
const TypedState = (props) => {
  const t = useT();
  const { query, sections, noMatches, isQuestion } = props;
  const products = noMatches || isQuestion ? [] : sections.products.hits;
  const shownProducts = products.slice(0, SHEET_PRODUCT_COUNT);
  const [active, grid] = useTileKeys(shownProducts.map((hit) => hit.id));
  const phone = useIsMobile(PHONE_MAX + 1);
  const offer = props.guide && props.guideOffer ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__guide-offer" }, props.guideOffer(props.guide)) : null;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: `omniguide-sheet__main${products.length > 0 ? "" : " omniguide-sheet__main--narrow"}` }, products.length === 0 && props.quickFilters, (isQuestion || noMatches) && /* @__PURE__ */ React.createElement(AskButton, { label: props.askLabel, query: props.liveQuery ?? query, disabled: props.disabled, onClick: () => props.onAsk(props.liveQuery ?? query) }), noMatches && /* @__PURE__ */ React.createElement(NoMatches, { ...props }), products.length === 0 && offer, products.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__head" }, /* @__PURE__ */ React.createElement("h4", { className: "omniguide-sheet__eyebrow" }, t("section.products")), props.quickFilters, !phone && /* @__PURE__ */ React.createElement(SeeAll, { ...props })), /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__grid" }, offer, /* @__PURE__ */ React.createElement("ul", { id: GRID_ID, className: "omniguide-sheet__tiles", role: "listbox", "aria-label": t("section.products"), ref: grid }, shownProducts.map((hit, i) => /* @__PURE__ */ React.createElement(ProductTile, { key: hit.id, hit, index: i, active: i === active, ...props })))), phone && /* @__PURE__ */ React.createElement(SeeAll, { ...props }))), /* @__PURE__ */ React.createElement(Rail, { ...props }));
};
const SeeAll = ({ totalFound, onSeeAll, countedQuery, chips = [] }) => {
  const t = useT();
  if (totalFound <= 0 || !onSeeAll) return null;
  return /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-sheet__all", onMouseDown: keepFocus$1, onClick: () => onSeeAll(countedQuery) }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__all-label" }, chips.length > 0 ? t("search.seeAllFiltered", { filters: chips.map((c) => c.label).join(" · ") }) : t("search.seeAllResults")), /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 15 13", width: "12", height: "10", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M15 6.5L0 0v13z", fill: "currentColor" })));
};
const NoMatches = (props) => {
  const t = useT();
  const title = t("sheet.noProducts", { query: props.countedQuery });
  useAnnounce(title);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__empty" }, /* @__PURE__ */ React.createElement("p", { className: "omniguide-sheet__empty-title" }, title), /* @__PURE__ */ React.createElement("p", { className: "omniguide-sheet__empty-hint" }, t("sheet.tryBroader")), /* @__PURE__ */ React.createElement(Chips, { ...props }));
};
const Chips = ({ popularTerms, examples, onFillQuery, onAsk, disabled }) => {
  const t = useT();
  const fills = Boolean((popularTerms == null ? void 0 : popularTerms.length) && onFillQuery);
  const items = [...new Set(fills ? popularTerms : examples)];
  if (items.length === 0) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__section" }, /* @__PURE__ */ React.createElement("h4", { className: "omniguide-sheet__eyebrow" }, t(fills ? "sheet.popularSearches" : "sheet.tryAsking")), /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__chips" }, items.map((item) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: item,
      type: "button",
      className: "omniguide-sheet__chip",
      disabled: !fills && disabled,
      onMouseDown: keepFocus$1,
      onClick: () => fills ? onFillQuery(item) : onAsk(item)
    },
    item
  ))));
};
const Rail = (props) => {
  var _a;
  const t = useT();
  const { sections } = props;
  const searches = (((_a = sections.searches) == null ? void 0 : _a.hits) ?? []).slice(0, RAIL_LIMITS.searches);
  return /* @__PURE__ */ React.createElement("nav", { className: "omniguide-sheet__rail", "aria-label": t("sheet.refine") }, searches.length > 0 && props.onFillQuery && /* @__PURE__ */ React.createElement(RailGroup, { title: t("sheet.suggestions") }, searches.map((hit) => /* @__PURE__ */ React.createElement("button", { key: hit.id, type: "button", className: "omniguide-sheet__suggestion", onMouseDown: keepFocus$1, onClick: () => props.onFillQuery(hit.query) }, /* @__PURE__ */ React.createElement(Suggestion, { hit, typed: props.query })))), railOrder(sections.order).map((key) => /* @__PURE__ */ React.createElement(LinkGroup, { key, title: t(RAIL_TITLES[key]), sectionKey: key, ...props })));
};
const RAIL_ORDER = ["categories", "brands", "content"];
const RAIL_TITLES = { categories: "section.categories", brands: "section.brands", content: "section.guidesHelp" };
function railOrder(order) {
  const known = TYPEAHEAD_SECTION_ORDER;
  const sent = (order ?? []).filter((key) => known.includes(key));
  const usual = known.filter((key) => sent.includes(key));
  const floated = sent.filter((key, i) => RAIL_ORDER.includes(key) && i < usual.indexOf(key));
  return [...floated, ...RAIL_ORDER.filter((key) => !floated.includes(key))];
}
const RailGroup = ({ title, children }) => /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__section" }, /* @__PURE__ */ React.createElement("h4", { className: "omniguide-sheet__eyebrow" }, title), /* @__PURE__ */ React.createElement("div", { className: "omniguide-sheet__rail-list" }, children));
const LinkGroup = (props) => {
  const hits = props.sections[props.sectionKey].hits.slice(0, RAIL_LIMITS[props.sectionKey]);
  if (hits.length === 0) return null;
  return /* @__PURE__ */ React.createElement(RailGroup, { title: props.title }, hits.map((hit) => {
    const label2 = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", null, "name" in hit ? hit.name : "title" in hit ? hit.title : ""), "product_count" in hit && hit.product_count > 0 && /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__count" }, hit.product_count));
    return props.sectionKey === "brands" ? /* @__PURE__ */ React.createElement("button", { key: hit.id, type: "button", className: "omniguide-sheet__link", onMouseDown: keepFocus$1, onClick: () => props.onSelect(hit, "brands") }, label2) : /* @__PURE__ */ React.createElement(HitLink, { ...props, key: hit.id, hit, className: "omniguide-sheet__link" }, label2);
  }));
};
const Suggestion = ({ hit, typed }) => {
  const at = typed ? hit.query.toLowerCase().indexOf(typed.toLowerCase()) : -1;
  if (at < 0) return /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__completion" }, hit.query);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, hit.query.slice(0, at), /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__typed" }, hit.query.slice(at, at + typed.length)), /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__completion" }, hit.query.slice(at + typed.length)));
};
const TILE_ID = "omniguide-sheet-tile-";
const GRID_ID = "omniguide-sheet-grid";
const COMBOBOX = { role: "combobox", "aria-autocomplete": "list", "aria-controls": GRID_ID, "aria-expanded": "true" };
const SHEET_INPUT = ".omniguide-modal__overlay--sheet .omniguide-chat__input";
function useTileKeys(ids) {
  const [activeId, setActiveId] = useState(null);
  const active = activeId === null ? -1 : ids.indexOf(activeId);
  const shownIds = useRef(ids);
  shownIds.current = ids;
  const grid = useRef(null);
  const hasGrid = ids.length > 0;
  useEffect(() => {
    if (!hasGrid) return;
    const input = document.querySelector(SHEET_INPUT);
    Object.entries(COMBOBOX).forEach(([name, value]) => input == null ? void 0 : input.setAttribute(name, value));
    return () => Object.keys(COMBOBOX).forEach((name) => input == null ? void 0 : input.removeAttribute(name));
  }, [hasGrid]);
  useEffect(() => {
    var _a, _b;
    const input = document.querySelector(SHEET_INPUT);
    if (active < 0) return;
    input == null ? void 0 : input.setAttribute("aria-activedescendant", TILE_ID + active);
    (_b = (_a = document.getElementById(TILE_ID + active)) == null ? void 0 : _a.scrollIntoView) == null ? void 0 : _b.call(_a, { block: "nearest" });
    return () => input == null ? void 0 : input.removeAttribute("aria-activedescendant");
  }, [active]);
  useEffect(() => {
    const setActive = (index) => setActiveId(shownIds.current[index] ?? null);
    const onSheetInput = (e) => {
      var _a, _b;
      return !!((_b = (_a = e.target).matches) == null ? void 0 : _b.call(_a, SHEET_INPUT));
    };
    const onInput = (e) => {
      if (onSheetInput(e)) setActive(-1);
    };
    const onKey = (e) => {
      var _a;
      const links = Array.from(((_a = grid.current) == null ? void 0 : _a.querySelectorAll(".omniguide-sheet__tile-link")) ?? []).filter((link) => {
        var _a2;
        return ((_a2 = link.checkVisibility) == null ? void 0 : _a2.call(link)) ?? true;
      });
      if (!links.length || !onSheetInput(e) || e.isComposing || e.keyCode === 229) return;
      const next = e.key === "ArrowDown" ? Math.min(active + 1, links.length - 1) : e.key === "ArrowUp" ? Math.max(active - 1, -1) : null;
      if (next !== null && next !== active) setActive(next);
      else if (e.key === "Enter" && active >= 0) links[active].click();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("input", onInput, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("input", onInput, true);
    };
  }, [active]);
  return [active, grid];
}
const ProductTile = ({ hit, index, active, ...props }) => {
  const priceState = useHitPriceState(hit);
  return /* @__PURE__ */ React.createElement("li", { role: "none", className: `omniguide-sheet__tile${active ? " omniguide-sheet__tile--active" : ""}` }, /* @__PURE__ */ React.createElement(
    HitLink,
    {
      ...props,
      hit,
      sectionKey: "products",
      className: "omniguide-sheet__tile-link",
      linkProps: { id: TILE_ID + index, role: "option", "aria-selected": active, tabIndex: -1 }
    },
    /* @__PURE__ */ React.createElement(SaveBadge, { hit, state: priceState }),
    /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__tile-image", "aria-hidden": "true" }, hit.image_url && isValidNavigationUrl(hit.image_url) && /* @__PURE__ */ React.createElement("img", { src: hit.image_url, alt: "", loading: "lazy" })),
    /* @__PURE__ */ React.createElement(FlagBadges, { flags: hit.flags, max: 1, listClassName: "omniguide-flag-badges" }),
    /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__tile-name", "data-title": hit.title }, hit.title),
    hit.brand && /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__tile-meta" }, hit.brand),
    /* @__PURE__ */ React.createElement(TileRating, { rating: hit.avg_rating, count: hit.review_count }),
    /* @__PURE__ */ React.createElement(TilePriceRow, { hit, state: priceState, currency: props.currency })
  ), hit.ranking && /* @__PURE__ */ React.createElement(TypeaheadRankingPanel, { ranking: hit.ranking }));
};
const TileOverriddenPrice = ({ hit, override, format }) => /* @__PURE__ */ React.createElement("span", { className: `omniguide-sheet__tile-price${override.regularPrice !== void 0 ? " omniguide-sheet__tile-price--sale" : ""}` }, /* @__PURE__ */ React.createElement(OverriddenPrice, { override, sku: hit.sku, format, wasClassName: "omniguide-sheet__tile-was" }));
const TileSalePrice = ({ hit, sale, pending: pending2, format }) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__tile-price omniguide-sheet__tile-price--sale" }, /* @__PURE__ */ React.createElement(Price, { value: sale.now, role: "current", sku: hit.sku, pending: pending2, format }), /* @__PURE__ */ React.createElement(
    StruckPrice,
    {
      value: sale.was,
      role: sale.kind === "msrp" ? "msrp" : "was",
      label: t("price.was"),
      sku: hit.sku,
      pending: pending2,
      format,
      className: "omniguide-sheet__tile-was"
    }
  ));
};
const TilePriceRow = ({ hit, state, currency }) => {
  const format = { currency };
  if (state.status === "overridden") return /* @__PURE__ */ React.createElement(TileOverriddenPrice, { hit, override: state.override, format });
  const pending2 = state.status === "pending";
  const sale = markdownOf(hit);
  if (sale) return /* @__PURE__ */ React.createElement(TileSalePrice, { hit, sale, pending: pending2, format });
  return /* @__PURE__ */ React.createElement(HitRangePrice, { hit, pending: pending2, format, className: "omniguide-sheet__tile-price" });
};
const SaveBadge = ({ hit, state }) => {
  const t = useT();
  const pct = discountPercent(state, markdownOf(hit));
  return pct ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__save-badge" }, t("price.save", { percent: pct })) : null;
};
const STAR_PATH = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";
const starClass = (n, rating) => {
  if (n <= Math.floor(rating)) return "is-filled";
  return n === Math.ceil(rating) && rating % 1 >= 0.25 ? "is-half" : void 0;
};
const TileRating = ({ rating, count }) => {
  const t = useT();
  if (!rating) return null;
  const shown = rating.toLocaleString(t.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const label2 = count ? t("sheet.ratingWithCount", { rating: shown, count }) : t("sheet.rating", { rating: shown });
  return /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__rating", role: "img", "aria-label": label2 }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__stars", "aria-hidden": "true" }, [1, 2, 3, 4, 5].map((n) => /* @__PURE__ */ React.createElement("svg", { key: n, viewBox: "0 0 24 24", className: starClass(n, rating) }, /* @__PURE__ */ React.createElement("path", { d: STAR_PATH }), /* @__PURE__ */ React.createElement("path", { className: "omniguide-sheet__star-half", d: STAR_PATH })))), /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__rating-value", "aria-hidden": "true" }, rating.toFixed(1)), !!count && /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__rating-count", "aria-hidden": "true" }, "(", count, ")"));
};
const HitLink = ({ hit, sectionKey, className, children, hrefFor, onSelect, linkProps }) => /* @__PURE__ */ React.createElement(
  "a",
  {
    ...linkProps,
    className,
    href: hrefFor(hit, sectionKey),
    onMouseDown: (e) => {
      if (e.button === 0) e.preventDefault();
    },
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      onSelect(hit, sectionKey);
    }
  },
  children
);
const AskButton = ({ label: label2, query, disabled, onClick }) => /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-sheet__ask", disabled, onMouseDown: keepFocus$1, onClick }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__ask-icon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" }), /* @__PURE__ */ React.createElement("path", { d: "M19 3v4M17 5h4", strokeLinecap: "round" }))), /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__ask-label" }, label2, query && /* @__PURE__ */ React.createElement("span", { className: "omniguide-sheet__ask-query" }, ": ", query)));
function keepFocus$1(e) {
  e.preventDefault();
}
const keepFocus = (e) => e.preventDefault();
const QuickFilterPills = ({ quickFilter, onPick, chips = [], onRemoveChip }) => {
  const shownChips = onRemoveChip ? chips : [];
  const offer = quickFilter && onPick && !chips.some((c) => c.attribute_id === quickFilter.attribute_id) ? quickFilter : null;
  if (!offer && shownChips.length === 0) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-quick-filters" }, onRemoveChip && /* @__PURE__ */ React.createElement(AppliedChips, { chips: shownChips, onRemove: onRemoveChip }), offer && /* @__PURE__ */ React.createElement(Offer, { key: offer.attribute_id, quickFilter: offer, onPick }));
};
const Offer = ({ quickFilter, onPick }) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "omniguide-quick-filters__offer",
      role: "group",
      "aria-label": quickFilter.name ? t("quickFilter.by", { label: quickFilter.name }) : t("quickFilter.results")
    },
    quickFilter.name && /* @__PURE__ */ React.createElement("span", { className: "omniguide-quick-filters__name", "aria-hidden": "true" }, quickFilter.name),
    quickFilter.values.map((value) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: value.value_ids.join(","),
        type: "button",
        className: "omniguide-quick-filters__pill",
        "aria-label": t("quickFilter.by", { label: value.label }),
        onMouseDown: keepFocus,
        onClick: (e) => onPick({ attribute_id: quickFilter.attribute_id, label: value.label, value_ids: value.value_ids }, isTouchClick(e))
      },
      value.label
    ))
  );
};
const AppliedChips = ({ chips, onRemove }) => {
  const t = useT();
  if (chips.length === 0) return null;
  return /* @__PURE__ */ React.createElement("ul", { className: "omniguide-chat__chips", "aria-label": t("quickFilter.applied") }, chips.map((chip, i) => /* @__PURE__ */ React.createElement("li", { key: chip.value_ids.join(","), className: "omniguide-chat__chip" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-chat__chip-label" }, chip.label), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-chat__chip-remove",
      "aria-label": t("quickFilter.remove", { label: chip.label }),
      onMouseDown: keepFocus,
      onClick: (e) => onRemove(i, isTouchClick(e))
    },
    /* @__PURE__ */ React.createElement("svg", { width: "12", height: "12", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M18 6 6 18M6 6l12 12" }))
  ))));
};
const TYPEAHEAD_DEBOUNCE_MS = 300;
const TYPEAHEAD_DEFAULT_PER_PAGE = 8;
const EMPTY_SECTIONS = {
  products: { found: 0, hits: [] },
  categories: { found: 0, hits: [] },
  content: { found: 0, hits: [] },
  brands: { found: 0, hits: [] }
};
function normalizeGuide(data) {
  const g = data == null ? void 0 : data.guide;
  if (!g || typeof g.product_type_id !== "number" || !g.name) return null;
  return {
    product_type_id: g.product_type_id,
    name: g.name,
    name_plural: g.name_plural || g.name,
    stated: Array.isArray(g.stated) ? g.stated : []
  };
}
function normalizeQuickFilter(data) {
  const q = data == null ? void 0 : data.quick_filter;
  if (!q || typeof q.attribute_id !== "number" || !Array.isArray(q.values)) return null;
  const seen = /* @__PURE__ */ new Set();
  const values = q.values.filter((v) => typeof (v == null ? void 0 : v.label) === "string" && v.label.trim() !== "" && Array.isArray(v.value_ids) && v.value_ids.length > 0 && v.value_ids.every(Number.isInteger) && !seen.has(v.value_ids.join(",")) && Boolean(seen.add(v.value_ids.join(","))));
  if (values.length < 2) return null;
  return { attribute_id: q.attribute_id, name: typeof q.name === "string" ? q.name : "", values };
}
function normalizeJump(data) {
  if (!data || typeof data !== "object") return null;
  const raw = data.jump;
  if (!raw || typeof raw !== "object") return null;
  const j = raw;
  const url = typeof j["url"] === "string" ? j["url"].trim() : "";
  const label2 = typeof j["label"] === "string" ? j["label"].trim() : "";
  if (!url || !label2) return null;
  return {
    term: typeof j["term"] === "string" ? j["term"] : "",
    url,
    // Clamped: the label reaches an aria-label, and CSS ellipsis bounds what is
    // SEEN but not what is announced — an unbounded label is read in full.
    label: label2.slice(0, 120),
    source: typeof j["source"] === "string" ? j["source"] : ""
  };
}
function normalizeSections(data) {
  if (!data || typeof data !== "object") return EMPTY_SECTIONS;
  const sections = data.sections;
  if (!sections || typeof sections !== "object") return EMPTY_SECTIONS;
  const obj = sections;
  const coerce = (v) => {
    if (!v || typeof v !== "object") return { found: 0, hits: [] };
    const sect = v;
    const hits = Array.isArray(sect.hits) ? sect.hits : [];
    const found = typeof sect.found === "number" ? sect.found : hits.length;
    return { found, hits };
  };
  return {
    products: coerce(obj["products"]),
    categories: coerce(obj["categories"]),
    content: coerce(obj["content"]),
    brands: coerce(obj["brands"]),
    searches: coerce(obj["searches"]),
    order: sectionOrder(data)
  };
}
function withNewArrivals(rows, arrivals) {
  const ids = new Set(arrivals.map((a) => a.id));
  const out = rows.filter((r) => !ids.has(r.id));
  const at = (a) => a.position ?? Number.MAX_SAFE_INTEGER;
  for (const arrival of [...arrivals].sort((a, b) => at(a) - at(b))) {
    out.splice(rowIndexOf(out, at(arrival)), 0, arrival);
  }
  return out.slice(0, rows.length);
}
function rowIndexOf(rows, position) {
  let drawn = 0;
  for (const [i, row] of rows.entries()) {
    if (drawn >= position - 1) return i;
    if (isDrawn(row)) drawn++;
  }
  return rows.length;
}
const isDrawn = (hit) => Boolean(hit.url);
function sectionOrder(data) {
  const raw = data.section_order;
  return Array.isArray(raw) ? raw.filter((k) => typeof k === "string") : void 0;
}
function isAllEmpty(s) {
  return s.products.hits.length === 0 && s.categories.hits.length === 0 && s.content.hits.length === 0 && s.brands.hits.length === 0;
}
const disabledTenants = /* @__PURE__ */ new Set();
const disabledListeners = /* @__PURE__ */ new Set();
function markDisabled(tenantKey) {
  disabledTenants.add(tenantKey);
  disabledListeners.forEach((notify) => notify());
}
function useTypeaheadSearch(options = {}) {
  var _a;
  const { config } = useOmniguideContext();
  const apiBaseUrl = config.apiBaseUrl;
  const websiteCode = config.websiteId;
  const tenantKey = `${apiBaseUrl}|${websiteCode}`;
  const hideContent = ((_a = config.ui) == null ? void 0 : _a.hideTypeaheadContent) === true;
  const [sections, setSections] = useState(EMPTY_SECTIONS);
  const [resolvedQuery, setResolvedQuery] = useState("");
  const [settledQuery, setSettledQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDisabled, setIsDisabled] = useState(() => disabledTenants.has(tenantKey));
  const [isQuestion, setIsQuestion] = useState(false);
  const [hasResolvedEmpty, setHasResolvedEmpty] = useState(false);
  const [jump, setJump] = useState(null);
  const [guide, setGuide] = useState(null);
  const [quickFilter, setQuickFilter] = useState(null);
  const filtersRef = useRef([]);
  const nextIdRef = useRef(0);
  const lastRenderedIdRef = useRef(-1);
  const debounceTimerRef = useRef(null);
  const latestQueryRef = useRef("");
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const clearTimer = () => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  };
  const clearResults = () => {
    setSections(EMPTY_SECTIONS);
    setIsQuestion(false);
    setHasResolvedEmpty(false);
    setJump(null);
    setGuide(null);
    setQuickFilter(null);
    setResolvedQuery("");
  };
  const ignoreInFlight = () => {
    lastRenderedIdRef.current = nextIdRef.current;
  };
  const reset = useCallback(() => {
    clearTimer();
    ignoreInFlight();
    clearResults();
    setSettledQuery("");
    setIsLoading(false);
  }, []);
  const fire = useCallback(
    async (query) => {
      if (!apiBaseUrl || !websiteCode || disabledTenants.has(tenantKey)) {
        setIsLoading(false);
        return;
      }
      const myId = ++nextIdRef.current;
      const filters = filtersRef.current;
      setIsLoading(true);
      const origin = sanitizeUrl(getCurrentPage()) || void 0;
      const result = await fetchTypeaheadSearch({
        apiBaseUrl,
        request: {
          website_code: websiteCode,
          query,
          per_page: optionsRef.current.perPage ?? TYPEAHEAD_DEFAULT_PER_PAGE,
          allow_oos: optionsRef.current.allowOos ?? false,
          ...isRankingDebug() && { debug: true },
          ...filters.length > 0 && { filters }
        },
        origin
      });
      if (result.kind === "disabled") markDisabled(tenantKey);
      if (myId <= lastRenderedIdRef.current || result.kind === "aborted") return;
      const latest = myId === nextIdRef.current;
      if (result.kind === "error" && !latest) return;
      lastRenderedIdRef.current = myId;
      if (latest && debounceTimerRef.current === null) setIsLoading(false);
      if (result.kind === "error") {
        clearResults();
        setResolvedQuery("");
        setSettledQuery("");
        return;
      }
      setSettledQuery(query);
      if (result.kind === "disabled") {
        clearResults();
        return;
      }
      const data = result.data;
      setResolvedQuery(typeof (data == null ? void 0 : data.query) === "string" ? data.query : query);
      if (data == null ? void 0 : data.is_question) {
        setIsQuestion(true);
        setSections(EMPTY_SECTIONS);
        setHasResolvedEmpty(false);
        setJump(null);
        setGuide(null);
        setQuickFilter(null);
        return;
      }
      const parsed = normalizeSections(data);
      const normalized = hideContent ? { ...parsed, content: EMPTY_SECTIONS.content } : parsed;
      setIsQuestion(false);
      setSections(normalized);
      setHasResolvedEmpty(isAllEmpty(normalized));
      setJump(query === latestQueryRef.current ? normalizeJump(data) : null);
      setGuide(query === latestQueryRef.current ? normalizeGuide(data) : null);
      setQuickFilter(normalizeQuickFilter(data));
      if (!latest || debounceTimerRef.current !== null) return;
      const shown = normalized.products.hits.filter(isDrawn).map((hit) => hit.id);
      const arrivals = await fetchTypeaheadNewArrivals({ apiBaseUrl, websiteCode, productIds: shown, origin, filters });
      if (arrivals.length === 0) return;
      setSections((current) => current !== normalized ? current : {
        ...current,
        products: { ...current.products, hits: withNewArrivals(current.products.hits, arrivals) }
      });
    },
    [apiBaseUrl, websiteCode, tenantKey, hideContent]
  );
  const setQuery = useCallback(
    (rawQuery) => {
      if (disabledTenants.has(tenantKey)) return;
      clearTimer();
      const trimmed = rawQuery.trim();
      latestQueryRef.current = trimmed;
      setJump(null);
      setGuide(null);
      if (trimmed.length < TYPEAHEAD_MIN_QUERY_LENGTH) {
        ignoreInFlight();
        clearResults();
        setResolvedQuery("");
        setSettledQuery("");
        setIsLoading(false);
        return;
      }
      if (detectQuestion(trimmed)) {
        ignoreInFlight();
        clearResults();
        setIsQuestion(true);
        setResolvedQuery(trimmed);
        setSettledQuery(trimmed);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        void fire(trimmed);
      }, TYPEAHEAD_DEBOUNCE_MS);
    },
    [fire, tenantKey]
  );
  const setFilters = useCallback(
    (filters) => {
      if (JSON.stringify(filters) === JSON.stringify(filtersRef.current)) return;
      filtersRef.current = filters;
      if (disabledTenants.has(tenantKey) || latestQueryRef.current.length < TYPEAHEAD_MIN_QUERY_LENGTH) return;
      clearTimer();
      ignoreInFlight();
      void fire(latestQueryRef.current);
    },
    [fire, tenantKey]
  );
  useEffect(() => clearTimer, []);
  useEffect(() => {
    const sync = () => {
      const off = disabledTenants.has(tenantKey);
      setIsDisabled(off);
      if (off) reset();
    };
    disabledListeners.add(sync);
    sync();
    return () => {
      disabledListeners.delete(sync);
    };
  }, [tenantKey, reset]);
  return {
    sections,
    jump,
    guide,
    quickFilter,
    resolvedQuery,
    settledQuery,
    isLoading,
    isDisabled,
    isQuestion,
    hasResolvedEmpty,
    setQuery,
    setFilters,
    reset
  };
}
const RAIL_ROWS = 5;
function buildHitUrl(base, url, sectionKey) {
  return sectionKey === "products" || sectionKey === "categories" ? buildPageUrl(base, url) : buildSafeUrl(base, url);
}
const NO_CHIPS = [];
const SearchEmptyState = ({
  onExampleClick,
  onAskAssistant,
  variant = "search",
  suggestedQuestions = [],
  seedQuestions = [],
  welcomeText = "",
  hideTitle = false,
  defaultSearchExamples,
  disabled = false,
  connectionStatus,
  reconnectInfo,
  liveQuery = "",
  aiSearchStoreUrl,
  onSelectHit,
  onSeeAllResults,
  assistantLabel,
  emptyStateFooter,
  onJumpChange,
  onQuestionChange,
  popularTerms,
  currency,
  onFillQuery,
  guideOffer,
  chips = NO_CHIPS,
  onPickPill,
  onRemoveChip
}) => {
  const t = useT();
  const defaultExamples = [t("empty.exampleBestOptions"), t("empty.exampleCompare"), t("empty.exampleHelpChoose")];
  const isConnectionDisabled = connectionStatus === "connecting" || connectionStatus === "reconnecting" || connectionStatus === "disconnected";
  const countdown = useCountdown(reconnectInfo, connectionStatus === "reconnecting");
  const isCategory = variant === "category";
  const ta = useTypeaheadSearch({ perPage: SHEET_PRODUCT_COUNT });
  const taSetQuery = ta.setQuery;
  const typeaheadActive = !isCategory && !ta.isDisabled;
  useEffect(() => {
    if (typeaheadActive) taSetQuery(liveQuery);
  }, [typeaheadActive, liveQuery, taSetQuery]);
  const taSetFilters = ta.setFilters;
  useEffect(() => {
    taSetFilters(chipFilters(chips));
  }, [chips, taSetFilters]);
  const quickFilters = /* @__PURE__ */ React.createElement(
    QuickFilterPills,
    {
      quickFilter: typeaheadActive ? ta.quickFilter : null,
      onPick: onPickPill,
      chips,
      onRemoveChip
    }
  );
  const jumpForInput = typeaheadActive ? ta.jump : null;
  useEffect(() => {
    onJumpChange == null ? void 0 : onJumpChange(jumpForInput);
    return () => onJumpChange == null ? void 0 : onJumpChange(null);
  }, [jumpForInput, onJumpChange]);
  const resolveHitHref = (hit, sectionKey) => {
    if (!("url" in hit) || !hit.url) return void 0;
    const base = aiSearchStoreUrl || (typeof document !== "undefined" ? document.baseURI : void 0);
    return buildHitUrl(base, hit.url, sectionKey) ?? void 0;
  };
  const linkableSections = useMemo(() => {
    const keep = (section) => ({
      found: section.found,
      hits: section.hits.filter(
        (hit) => resolveHitHref(hit) !== void 0
      )
    });
    const cap = (section) => ({
      found: section.found,
      hits: section.hits.slice(0, RAIL_ROWS)
    });
    return {
      products: keep(ta.sections.products),
      categories: cap(keep(ta.sections.categories)),
      content: keep(ta.sections.content),
      // A brand click refines the query rather than following its URL
      // (SOI-2967), so a URL-less brand still works wherever there is a
      // query to refine. The rule above applies to every other section.
      brands: cap(onFillQuery ? ta.sections.brands : keep(ta.sections.brands)),
      // Phrases, not destinations: nothing to link, so nothing to drop.
      searches: ta.sections.searches,
      order: ta.sections.order
    };
  }, [ta.sections, aiSearchStoreUrl, onFillQuery]);
  const taHasHits = typeaheadActive && (linkableSections.products.hits.length > 0 || linkableSections.categories.hits.length > 0 || linkableSections.content.hits.length > 0 || linkableSections.brands.hits.length > 0);
  const sheetAsksAll = !isCategory && !typeaheadActive;
  const answered = ta.resolvedQuery.trim() === liveQuery.trim();
  const emptyResults = !taHasHits && !ta.jump;
  const questionForInput = liveQuery.trim() !== "" && (sheetAsksAll || typeaheadActive && (answered ? ta.isQuestion || emptyResults : detectQuestion(liveQuery)));
  useEffect(() => {
    onQuestionChange == null ? void 0 : onQuestionChange(questionForInput);
    return () => onQuestionChange == null ? void 0 : onQuestionChange(false);
  }, [questionForInput, onQuestionChange]);
  const handleSelectHit = (hit, sectionKey) => {
    if (sectionKey === "brands" && onFillQuery && "name" in hit) {
      onFillQuery(refineByBrand(hit.name, liveQuery));
      return;
    }
    if (onSelectHit) {
      onSelectHit(hit, sectionKey);
      return;
    }
    if ("url" in hit && hit.url) {
      const base = aiSearchStoreUrl || (typeof document !== "undefined" ? document.baseURI : void 0);
      const target2 = buildHitUrl(base, hit.url, sectionKey) ?? hit.url;
      safeNavigate(target2);
    }
  };
  const examples = isCategory ? suggestedQuestions.length > 0 ? suggestedQuestions.slice(0, 3) : defaultExamples : seedQuestions.length > 0 ? seedQuestions.slice(0, 6) : defaultSearchExamples || defaultExamples;
  const connectionNotice = isConnectionDisabled && /* @__PURE__ */ React.createElement("p", { className: "omniguide-chat__connection-notice" }, connectionStatus === "disconnected" ? t("connection.unableToConnectAssistant") : connectionStatus === "reconnecting" && reconnectInfo && reconnectInfo.attempt >= 2 ? countdown !== null && countdown > 0 ? t("connection.nextTry", { seconds: countdown, attempt: reconnectInfo.attempt, max: reconnectInfo.maxAttempts }) : t("connection.reconnectingCount", { attempt: reconnectInfo.attempt, max: reconnectInfo.maxAttempts }) : rich(t("connection.connecting"), { dots: /* @__PURE__ */ React.createElement(ConnectingDots, null) }));
  if (!isCategory) {
    const trimmedQuery = liveQuery.trim();
    const countedQuery = ta.resolvedQuery.trim() || trimmedQuery;
    const typed = trimmedQuery.length > 0;
    const isQuestion = typeaheadActive ? ta.isQuestion : detectQuestion(liveQuery);
    const taResolved = typeaheadActive && ta.resolvedQuery.trim().length > 0;
    const taNoMatches = taResolved && typed && !isQuestion && !taHasHits;
    const totalFound = taHasHits ? ta.sections.products.found : 0;
    const askLabel = t.withProp("search.askAssistant", assistantLabel);
    return /* @__PURE__ */ React.createElement(React.Fragment, null, connectionNotice, /* @__PURE__ */ React.createElement(
      StickySearchSheet,
      {
        settled: !typed || !typeaheadActive || ta.settledQuery !== "",
        loading: typeaheadActive && typed && ta.isLoading,
        query: trimmedQuery,
        countedQuery,
        sections: linkableSections,
        totalFound,
        isQuestion: isQuestion || typed && sheetAsksAll,
        noMatches: taNoMatches,
        askLabel,
        disabled,
        popularTerms,
        currency,
        examples,
        onAsk: onAskAssistant ?? onExampleClick,
        onFillQuery,
        onSeeAll: onSeeAllResults ? (q) => withChips(onSeeAllResults, q, chips) : void 0,
        onSelect: handleSelectHit,
        hrefFor: resolveHitHref,
        guide: typeaheadActive ? ta.guide : null,
        guideOffer,
        quickFilters,
        chips,
        footer: emptyStateFooter
      }
    ));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-chat__empty-state" }, !hideTitle && /* @__PURE__ */ React.createElement("h3", { className: "omniguide-chat__empty-state-title" }, t("empty.askPrompt")), /* @__PURE__ */ React.createElement(React.Fragment, null, welcomeText && /* @__PURE__ */ React.createElement("div", { className: "omniguide-qa__answer", style: { marginBottom: "16px" } }, welcomeText), connectionNotice, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: `omniguide-chips ${disabled ? "omniguide-chips--disabled" : ""}`,
      role: "group",
      "aria-label": t("empty.examplesLabel"),
      "aria-disabled": disabled || void 0
    },
    examples.map((example) => /* @__PURE__ */ React.createElement(
      SearchCategoryChip,
      {
        key: example,
        text: example,
        onClick: disabled ? () => {
        } : () => onExampleClick(example),
        isSelected: false
      }
    ))
  )));
};
const SearchConnectionError = ({
  onRetry
}) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "omniguide-connection-error",
      role: "alert"
    },
    /* @__PURE__ */ React.createElement("div", { className: "omniguide-connection-error__icon" }, /* @__PURE__ */ React.createElement("svg", { width: "24", height: "24", viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
      "path",
      {
        fillRule: "evenodd",
        d: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z",
        clipRule: "evenodd"
      }
    ))),
    /* @__PURE__ */ React.createElement("h3", { className: "omniguide-connection-error__title" }, t("common.unableToConnect")),
    /* @__PURE__ */ React.createElement("p", { className: "omniguide-connection-error__text" }, t("connection.couldNotReach")),
    onRetry && /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "omniguide-connection-error__retry-btn",
        onClick: onRetry
      },
      /* @__PURE__ */ React.createElement("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("polyline", { points: "23 4 23 10 17 10" }), /* @__PURE__ */ React.createElement("path", { d: "M20.49 15a9 9 0 1 1-2.12-9.36L23 10" })),
      /* @__PURE__ */ React.createElement("span", null, t("common.tryAgain"))
    )
  );
};
const SearchConnectionBanner = ({
  status,
  onRetry,
  reconnectInfo
}) => {
  const t = useT();
  const countdown = useCountdown(reconnectInfo, status === "reconnecting");
  const reconnecting = status === "reconnecting";
  const attemptText = reconnecting && reconnectInfo ? ` (${reconnectInfo.attempt}/${reconnectInfo.maxAttempts})` : "";
  const visible = !reconnecting ? t("common.unableToConnect") : countdown !== null && countdown > 0 ? `${t("connection.retryIn", { seconds: countdown })}${attemptText}` : `${t("connection.reconnecting")}${attemptText}`;
  return /* @__PURE__ */ React.createElement("div", { className: `omniguide-connection-banner omniguide-connection-banner--${reconnecting ? "reconnecting" : "disconnected"}` }, reconnecting ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-connection-banner__dot", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement("svg", { className: "omniguide-connection-banner__icon", width: "14", height: "14", viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
    "path",
    {
      fillRule: "evenodd",
      d: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z",
      clipRule: "evenodd"
    }
  )), /* @__PURE__ */ React.createElement("span", { className: "omniguide-connection-banner__text" }, visible), !reconnecting && onRetry && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-connection-banner__retry-btn",
      onClick: onRetry
    },
    t("common.tryAgain")
  ));
};
function AnswerPrice({ sku, role, text: text2 }) {
  const state = usePriceOverride({ sku });
  const format = { currency: useStoreCurrency() };
  if (state.status === "overridden") {
    return /* @__PURE__ */ React.createElement(OverriddenAnswerPrice, { override: state.override, sku, role, text: text2, format });
  }
  return /* @__PURE__ */ React.createElement(CatalogAnswerPrice, { sku, role, text: text2, pending: state.status === "pending" });
}
function CatalogAnswerPrice({ sku, role, text: text2, pending: pending2 }) {
  const className = `omniguide-price omniguide-price--${role}${pending2 ? " omniguide-price--pending" : ""}`;
  return /* @__PURE__ */ React.createElement("span", { className, "data-omniguide-sku": sku, "data-omniguide-price-role": role, "aria-busy": pending2 || void 0 }, pending2 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(LoadingLabel, null), /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, text2)) : text2);
}
function OverriddenAnswerPrice({ override, sku, role, format }) {
  if (role === "current") {
    return /* @__PURE__ */ React.createElement(Price, { value: override.price, role: override.from ? "min" : "current", sku, format });
  }
  if (override.regularPrice === void 0) return null;
  return /* @__PURE__ */ React.createElement(Price, { value: override.regularPrice, role: "was", sku, format });
}
const ANSWER_PRICE_SLOT = "data[data-omniguide-answer-price]";
function slotOf(element) {
  const { omniguideAnswerRole: role, omniguideAnswerPrice: sku, omniguideAnswerText: text2 } = element.dataset;
  return { element, sku: sku ?? "", role: role === "was" ? "was" : "current", text: text2 ?? "" };
}
function claim(slot) {
  if (slot.element.dataset["omniguideAnswerClaimed"]) return;
  slot.element.textContent = "";
  slot.element.dataset["omniguideAnswerClaimed"] = "1";
}
function useAnswerPriceSlots(container, html2) {
  const [slots2, setSlots] = useState([]);
  useLayoutEffect(() => {
    var _a;
    const found = Array.from(((_a = container.current) == null ? void 0 : _a.querySelectorAll(ANSWER_PRICE_SLOT)) ?? []).map(slotOf).filter((slot) => slot.sku);
    found.forEach(claim);
    setSlots(found);
  }, [container, html2]);
  return slots2;
}
function AnswerPriceSlots({ container, html: html2 }) {
  const slots2 = useAnswerPriceSlots(container, html2);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, slots2.map((slot, index) => createPortal(/* @__PURE__ */ React.createElement(AnswerPrice, { sku: slot.sku, role: slot.role, text: slot.text }), slot.element, `${index}:${slot.sku}`)));
}
const STANDALONE_BEFORE = /(^|\n|[.!?]\s)\s*$/;
const withoutTrailing = (text2, tail) => {
  const body = text2.trimEnd();
  const end = tail.trim();
  const head = body.slice(0, body.length - end.length);
  return end && body.endsWith(end) && STANDALONE_BEFORE.test(head) ? head.trimEnd() : text2;
};
const MessageFeedback = ({ userMessage, assistantMessage, conversationId, FeedbackWidgetComponent }) => {
  if (!assistantMessage || assistantMessage.isStreaming || assistantMessage.isError || !assistantMessage.id || !FeedbackWidgetComponent) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-message__feedback", "aria-live": "off" }, /* @__PURE__ */ React.createElement(
    FeedbackWidgetComponent,
    {
      entityId: assistantMessage.id,
      entityType: "message",
      context: {
        query: userMessage.content,
        conversation_id: conversationId,
        message_role: "assistant",
        has_sources: assistantMessage.sources && assistantMessage.sources.length > 0
      }
    }
  ));
};
const SearchQAMessage = ({
  userMessage,
  assistantMessage,
  onSuggestionClick,
  onIntentAnswer,
  onCustomIntentAnswer,
  onClarificationAnswer,
  onCustomClarificationAnswer,
  forms,
  selectedSuggestions = [],
  pipelineStatus,
  isLoading,
  variant = "search",
  productUrls = {},
  connectionStatus,
  reconnectInfo,
  conversationId,
  FeedbackWidgetComponent,
  onInlineProductLinkClick
}) => {
  var _a, _b, _c, _d, _e, _f;
  const [isQuestionExpanded, setIsQuestionExpanded] = useState(false);
  const questionRef = useRef(null);
  const answerRef = useRef(null);
  const [isTruncated, setIsTruncated] = useState(false);
  useEffect(() => {
    if (questionRef.current) {
      const element = questionRef.current;
      setIsTruncated(element.scrollHeight > element.clientHeight);
    }
  }, [userMessage.content, userMessage.shown]);
  const { sourceProductUrls, sourceProductNames } = useMemo(() => {
    const urlMap = { ...productUrls };
    const nameMap = {};
    const sources = (assistantMessage == null ? void 0 : assistantMessage.sources) || [];
    sources.forEach((source) => {
      if (source.type === "product" && source.data) {
        const { sku, url, path, display_name, name, product_line, brand } = source.data;
        if (sku) {
          if (url || path) {
            urlMap[String(sku)] = url || path;
          }
          const shortName = name || display_name;
          if (shortName) {
            if (!name && display_name) {
              const brandName = product_line || (typeof brand === "object" ? brand == null ? void 0 : brand.name : typeof brand === "string" ? brand : null);
              nameMap[String(sku)] = brandName ? `${brandName} ${shortName}` : shortName;
            } else {
              nameMap[String(sku)] = shortName;
            }
          }
        }
      }
    });
    return { sourceProductUrls: urlMap, sourceProductNames: nameMap };
  }, [assistantMessage == null ? void 0 : assistantMessage.sources, productUrls]);
  const isStreaming = assistantMessage == null ? void 0 : assistantMessage.isStreaming;
  const question = ((_a = assistantMessage == null ? void 0 : assistantMessage.intentQuestion) == null ? void 0 : _a.question_text) || ((_b = assistantMessage == null ? void 0 : assistantMessage.intentQuestion) == null ? void 0 : _b.question);
  const content = variant === "search" && !isStreaming && question ? withoutTrailing((assistantMessage == null ? void 0 : assistantMessage.content) || "", question) : (assistantMessage == null ? void 0 : assistantMessage.content) || "";
  const hasProductUrls = Object.keys(sourceProductUrls).length > 0;
  const sanitizedContent = parseMarkdown(content, {
    linkColor: "var(--omniguide-color-primary)",
    productUrls: sourceProductUrls,
    productNames: sourceProductNames,
    requireCorrectUrls: !hasProductUrls
  }) || "";
  const hasContent = (((_c = assistantMessage == null ? void 0 : assistantMessage.content) == null ? void 0 : _c.length) ?? 0) > 0;
  const hasSubstantialContent = (((_d = assistantMessage == null ? void 0 : assistantMessage.content) == null ? void 0 : _d.length) ?? 0) > 100;
  const isConnectionDisabled = connectionStatus === "connecting" || connectionStatus === "reconnecting" || connectionStatus === "disconnected";
  const progress = [assistantMessage == null ? void 0 : assistantMessage.plan, ...(assistantMessage == null ? void 0 : assistantMessage.progress) ?? []].filter((s) => Boolean(s));
  const showProgress = !hasContent && !isConnectionDisabled && progress.length > 0 && Boolean(isStreaming || isLoading);
  useTurnStatusAnnouncement(!hasContent && Boolean(isStreaming || isLoading), progress, isLoading ? pipelineStatus ?? null : null);
  const showInlineStatus = !showProgress && isLoading && pipelineStatus && pipelineStatus !== "idle" && pipelineStatus !== "generating" && !(hasSubstantialContent && pipelineStatus === "finalizing" && !isStreaming);
  const questionClassName = [
    "omniguide-qa__question",
    variant === "category" && "omniguide-qa__question--category",
    isTruncated && "omniguide-qa__question--truncated",
    isTruncated && isQuestionExpanded && "omniguide-qa__question--expanded"
  ].filter(Boolean).join(" ");
  const toggleProps = isTruncated ? {
    role: "button",
    tabIndex: 0,
    "aria-expanded": isQuestionExpanded,
    onKeyDown: (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      setIsQuestionExpanded(!isQuestionExpanded);
    }
  } : {};
  const handleQuestionClick = () => {
    if (isTruncated) {
      setIsQuestionExpanded(!isQuestionExpanded);
    }
  };
  const handleAnswerClick = useCallback((event) => {
    var _a2;
    if (!onInlineProductLinkClick) return;
    const anchor = (_a2 = event.target) == null ? void 0 : _a2.closest("a[data-omniguide-sku]");
    if (!anchor) return;
    const sku = anchor.getAttribute("data-omniguide-sku") || "";
    if (!sku) return;
    onInlineProductLinkClick({
      sku,
      href: anchor.getAttribute("href") || "",
      messageId: assistantMessage == null ? void 0 : assistantMessage.id,
      queryContext: userMessage.content
    });
  }, [onInlineProductLinkClick, assistantMessage == null ? void 0 : assistantMessage.id, userMessage.content]);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-qa" }, /* @__PURE__ */ React.createElement("h3", { ref: questionRef, className: questionClassName }, /* @__PURE__ */ React.createElement("span", { onClick: handleQuestionClick, ...toggleProps }, userMessage.shown ?? userMessage.content)), assistantMessage && /* @__PURE__ */ React.createElement(React.Fragment, null, !isStreaming && forms && ((_e = assistantMessage.questions) == null ? void 0 : _e.length) ? /* @__PURE__ */ React.createElement(
    HeldAnswers,
    {
      frames: assistantMessage.questions,
      forms,
      fits: (assistantMessage.sources ?? []).flatMap((s) => s.type === "product" && s.data ? cardFits(s.data) : [])
    }
  ) : null, /* @__PURE__ */ React.createElement("div", { className: "omniguide-qa__answer", onClick: handleAnswerClick }, hasContent ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { ref: answerRef, dangerouslySetInnerHTML: { __html: sanitizedContent } }), /* @__PURE__ */ React.createElement(AnswerPriceSlots, { container: answerRef, html: sanitizedContent })) : showProgress ? /* @__PURE__ */ React.createElement(SearchProgressTicker, { steps: progress }) : !hasContent && isConnectionDisabled ? /* @__PURE__ */ React.createElement(SearchAnswerSkeleton, { connectionLost: true, connectionStatus, reconnectInfo }) : isStreaming || isLoading ? /* @__PURE__ */ React.createElement(SearchAnswerSkeleton, null) : null, isStreaming && hasContent && /* @__PURE__ */ React.createElement("span", { className: "omniguide-streaming-cursor" }), showInlineStatus && /* @__PURE__ */ React.createElement(
    SearchPipelineStatusIndicator,
    {
      status: pipelineStatus,
      plan: hasContent ? void 0 : assistantMessage.plan
    }
  )), !isStreaming && assistantMessage.intentQuestion && /* @__PURE__ */ React.createElement(
    SearchIntentQuestionUI,
    {
      intentQuestion: assistantMessage.intentQuestion,
      onAnswerClick: onIntentAnswer,
      onCustomAnswer: onCustomIntentAnswer,
      variant
    }
  ), !isStreaming && assistantMessage.clarificationQuestion && /* @__PURE__ */ React.createElement(
    SearchClarificationQuestionUI,
    {
      clarificationQuestion: assistantMessage.clarificationQuestion,
      onAnswerClick: onClarificationAnswer,
      onCustomAnswer: onCustomClarificationAnswer,
      variant
    }
  ), !isStreaming && !assistantMessage.intentQuestion && !assistantMessage.clarificationQuestion && /* @__PURE__ */ React.createElement(
    SearchSuggestionChips,
    {
      suggestions: assistantMessage.suggestions,
      onSuggestionClick,
      selectedSuggestions,
      variant
    }
  ), !isStreaming && forms && ((_f = assistantMessage.questions) == null ? void 0 : _f.length) ? /* @__PURE__ */ React.createElement(OfferedQuestions, { frames: assistantMessage.questions, forms }) : null, !isStreaming && /* @__PURE__ */ React.createElement(
    MessageFeedback,
    {
      userMessage,
      assistantMessage,
      conversationId,
      FeedbackWidgetComponent
    }
  )));
};
function useProductUrlFetching({
  messages,
  fetchProductUrls
}) {
  const [productUrls, setProductUrls] = useState({});
  const fetchedSkusRef = useRef(/* @__PURE__ */ new Set());
  const pendingFetchRef = useRef(null);
  const allSkus = useMemo(() => {
    const skus = /* @__PURE__ */ new Set();
    messages.forEach((msg) => {
      if (msg.role === "assistant" && msg.content) {
        const extractedSkus = extractSkusFromMarkdown(msg.content);
        extractedSkus.forEach((sku) => skus.add(sku));
      }
    });
    return Array.from(skus);
  }, [messages]);
  useEffect(() => {
    const fetchedSkus = fetchedSkusRef.current;
    const pendingFetch = pendingFetchRef;
    return () => {
      fetchedSkus.clear();
      if (pendingFetch.current) {
        clearTimeout(pendingFetch.current);
      }
    };
  }, []);
  useEffect(() => {
    if (!fetchProductUrls) return;
    const newSkus = allSkus.filter((sku) => !fetchedSkusRef.current.has(sku));
    if (newSkus.length === 0) return;
    if (pendingFetchRef.current) {
      clearTimeout(pendingFetchRef.current);
    }
    pendingFetchRef.current = setTimeout(() => {
      const skusToFetch = allSkus.filter((sku) => !fetchedSkusRef.current.has(sku));
      if (skusToFetch.length > 0) {
        skusToFetch.forEach((sku) => fetchedSkusRef.current.add(sku));
        fetchProductUrls(skusToFetch).then((urls) => {
          setProductUrls((prev) => ({ ...prev, ...urls }));
        });
      }
    }, 150);
    return () => {
      if (pendingFetchRef.current) {
        clearTimeout(pendingFetchRef.current);
      }
    };
  }, [allSkus, fetchProductUrls]);
  return { productUrls };
}
function useChatNavigation({
  messages,
  controlledIndex,
  onMessageIndexChange
}) {
  const [internalMessageIndex, setInternalMessageIndex] = useState(0);
  const prevQaPairsLengthRef = useRef(0);
  const userNavigatedRef = useRef(false);
  const currentMessageIndex = controlledIndex !== void 0 ? controlledIndex : internalMessageIndex;
  const qaPairs = useMemo(() => {
    const pairs = [];
    let currentPair = null;
    const chronologicalMessages = [...messages].reverse();
    for (const message of chronologicalMessages) {
      const msgType = message["type"];
      if (msgType === "thinking") {
        pairs.push({ type: "thinking", id: message.id });
      } else if (message.role === "user") {
        currentPair = { userMessage: message, assistantMessage: null };
        pairs.push(currentPair);
      } else if (message.role === "assistant" && currentPair && !currentPair.assistantMessage) {
        currentPair.assistantMessage = message;
      }
    }
    return pairs;
  }, [messages]);
  useEffect(() => {
    const prevLength = prevQaPairsLengthRef.current;
    if (!onMessageIndexChange && qaPairs.length > 0) {
      if (qaPairs.length > prevLength) {
        setInternalMessageIndex(qaPairs.length - 1);
        userNavigatedRef.current = false;
      } else if (qaPairs.length < prevLength) {
        setInternalMessageIndex(qaPairs.length - 1);
      }
    }
    prevQaPairsLengthRef.current = qaPairs.length;
  }, [qaPairs.length, onMessageIndexChange]);
  const canGoUp = currentMessageIndex > 0;
  const canGoDown = currentMessageIndex < qaPairs.length - 1;
  const currentIndexRef = useRef(currentMessageIndex);
  const qaPairsLengthRef = useRef(qaPairs.length);
  currentIndexRef.current = currentMessageIndex;
  qaPairsLengthRef.current = qaPairs.length;
  const handleNavigateUp = useCallback(() => {
    const idx = currentIndexRef.current;
    if (idx <= 0) return;
    const newIndex = idx - 1;
    if (onMessageIndexChange) {
      onMessageIndexChange(newIndex);
    } else {
      setInternalMessageIndex(newIndex);
      userNavigatedRef.current = true;
    }
  }, [onMessageIndexChange]);
  const handleNavigateDown = useCallback(() => {
    const idx = currentIndexRef.current;
    const maxIdx = qaPairsLengthRef.current - 1;
    if (idx >= maxIdx) return;
    const newIndex = idx + 1;
    if (onMessageIndexChange) {
      onMessageIndexChange(newIndex);
    } else {
      setInternalMessageIndex(newIndex);
      userNavigatedRef.current = true;
    }
  }, [onMessageIndexChange]);
  const setMessageIndex = useCallback((index) => {
    if (onMessageIndexChange) {
      onMessageIndexChange(index);
    } else {
      setInternalMessageIndex(index);
      userNavigatedRef.current = true;
    }
  }, [onMessageIndexChange]);
  return {
    qaPairs,
    currentMessageIndex,
    canGoUp,
    canGoDown,
    handleNavigateUp,
    handleNavigateDown,
    setMessageIndex
  };
}
function connectionAnnouncement(t, status, info, hasMessages) {
  if (status === "disconnected") return hasMessages ? t("common.unableToConnect") : null;
  const retrying = status === "reconnecting" || status === "connecting" && hasMessages;
  if (!retrying) return null;
  return `${t("connection.reconnecting")}${info ? ` (${info.attempt}/${info.maxAttempts})` : ""}`;
}
const SearchChatPanel = ({
  messages,
  onSendMessage,
  isCollapsed = false,
  isLoading = false,
  pipelineStatus = "idle",
  onIntentAnswer,
  onCustomIntentAnswer,
  onAskAssistant,
  onClarificationAnswer,
  forms,
  onCustomClarificationAnswer,
  onCollapseToggle,
  onResetChat,
  variant = "search",
  suggestedQuestions = [],
  seedQuestions = [],
  welcomeText = "",
  currentMessageIndex: controlledIndex,
  onMessageIndexChange,
  isCompactMode = false,
  showNavigation = true,
  fetchProductUrls,
  conversationId,
  FeedbackWidgetComponent,
  privacySettingsProps,
  defaultSearchExamples,
  connectionStatus,
  onRetryConnection,
  reconnectInfo,
  onInlineProductLinkClick,
  liveQuery = "",
  aiSearchStoreUrl,
  emptyStateFooter,
  feedbackBelowInput = false,
  popularTerms,
  currency,
  onFillQuery,
  onJumpChange,
  chips,
  onPickPill,
  onRemoveChip,
  onQuestionChange,
  guideOffer,
  askInitiallyExpanded = false,
  submitLabel,
  askPlaceholder,
  onSeeAllResults,
  assistantLabel
}) => {
  var _a, _b, _c, _d;
  const t = useT();
  const SearchEmptyState$1 = useComponent("SearchEmptyState", SearchEmptyState);
  const SearchQAMessage$1 = useComponent("SearchQAMessage", SearchQAMessage);
  const SearchConnectionError$1 = useComponent("SearchConnectionError", SearchConnectionError);
  const SearchConnectionBanner$1 = useComponent("SearchConnectionBanner", SearchConnectionBanner);
  const isConnectionDisabled = connectionStatus === "connecting" || connectionStatus === "reconnecting" || connectionStatus === "disconnected";
  useAnnounce(connectionAnnouncement(t, connectionStatus, reconnectInfo, messages.length > 0));
  const [selectedSuggestions, setSelectedSuggestions] = useState([]);
  const chatPanelRef = useRef(null);
  const { productUrls } = useProductUrlFetching({ messages, fetchProductUrls });
  const {
    qaPairs,
    currentMessageIndex,
    canGoUp,
    canGoDown,
    handleNavigateUp,
    handleNavigateDown
  } = useChatNavigation({
    messages,
    controlledIndex,
    onMessageIndexChange
  });
  const currentPair = qaPairs[currentMessageIndex];
  const currentMessageId = ((_a = currentPair == null ? void 0 : currentPair.assistantMessage) == null ? void 0 : _a.id) ?? ((_b = currentPair == null ? void 0 : currentPair.userMessage) == null ? void 0 : _b.id) ?? "";
  const handleExampleClick = (example) => {
    onSendMessage(example);
  };
  const handleSuggestionClick = (suggestion) => {
    setSelectedSuggestions((prev) => [...prev, suggestion]);
    onSendMessage(suggestion);
  };
  const handleIntentAnswer = (answerText, answerId, options = {}) => {
    if (onIntentAnswer) onIntentAnswer(answerText, answerId, options);
  };
  const handleCustomIntentAnswer = (customText) => {
    if (onCustomIntentAnswer) {
      onCustomIntentAnswer(customText);
    } else {
      onSendMessage(customText);
    }
  };
  const handleClarificationAnswer = (answerText, optionId, paramName, params) => {
    if (onClarificationAnswer) onClarificationAnswer(answerText, optionId, paramName, params);
  };
  const handleCustomClarificationAnswer = (customText) => {
    if (onCustomClarificationAnswer) {
      onCustomClarificationAnswer(customText);
    } else {
      onSendMessage(customText);
    }
  };
  const renderMessages = () => {
    var _a2;
    if (qaPairs.length === 0) return null;
    const pair = qaPairs[currentMessageIndex];
    if (!pair) return null;
    const key = pair.type === "thinking" ? pair.id : (_a2 = pair.userMessage) == null ? void 0 : _a2.id;
    const isLatest = currentMessageIndex === qaPairs.length - 1;
    return /* @__PURE__ */ React.createElement("div", { key }, pair.type === "thinking" ? /* @__PURE__ */ React.createElement(SearchThinkingIndicator, null) : pair.userMessage ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(AskedOnPage, { page: pair.userMessage.page }), /* @__PURE__ */ React.createElement(
      SearchQAMessage$1,
      {
        userMessage: pair.userMessage,
        assistantMessage: pair.assistantMessage,
        onSuggestionClick: handleSuggestionClick,
        onIntentAnswer: handleIntentAnswer,
        onCustomIntentAnswer: handleCustomIntentAnswer,
        onClarificationAnswer: handleClarificationAnswer,
        onCustomClarificationAnswer: handleCustomClarificationAnswer,
        forms: isLatest ? forms : void 0,
        selectedSuggestions,
        pipelineStatus: isLatest ? pipelineStatus : void 0,
        isLoading: isLatest ? isLoading : false,
        variant,
        productUrls,
        connectionStatus: isLatest ? connectionStatus : void 0,
        reconnectInfo: isLatest ? reconnectInfo : void 0,
        conversationId,
        FeedbackWidgetComponent: feedbackBelowInput ? void 0 : FeedbackWidgetComponent,
        onInlineProductLinkClick
      }
    )) : null);
  };
  const isCategory = variant === "category";
  const autoFocusAfterSend = variant === "search";
  const chatClassName = isCategory ? `omniguide-chat omniguide-chat--category ${isCollapsed ? "omniguide-chat--collapsed" : ""}` : `omniguide-chat ${isCompactMode ? "omniguide-chat--compact" : ""} ${isCollapsed ? "omniguide-chat--collapsed" : ""}`;
  const handleChatAreaClick = (e) => {
    var _a2;
    const target2 = e.target;
    if (target2 === chatPanelRef.current || target2.classList.contains("omniguide-chat__messages")) {
      const inputEl = (_a2 = chatPanelRef.current) == null ? void 0 : _a2.querySelector("#chat-input");
      inputEl == null ? void 0 : inputEl.focus({ preventScroll: true });
    }
  };
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      ref: chatPanelRef,
      className: chatClassName,
      onClick: handleChatAreaClick,
      role: "region",
      "aria-label": t("chat.label"),
      "aria-busy": isLoading
    },
    !isCollapsed && onCollapseToggle && isCategory && /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "omniguide-chat__header omniguide-chat__header--collapsed",
        role: "region",
        "aria-label": t("chat.askSection")
      },
      /* @__PURE__ */ React.createElement("h3", { className: "omniguide-chat__header-title omniguide-chat__header-title--category" }, t("empty.askPrompt")),
      /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          className: "omniguide-chat__collapse-btn",
          onClick: onCollapseToggle,
          "aria-label": t("chat.collapseSuggestions"),
          "aria-expanded": "true"
        },
        /* @__PURE__ */ React.createElement(SearchCollapseToggleIcon, { isCollapsed: false })
      )
    ),
    showNavigation && !isCollapsed && messages.length > 0 && /* @__PURE__ */ React.createElement(
      SearchNavigationButtons,
      {
        canGoUp,
        canGoDown,
        onNavigateUp: handleNavigateUp,
        onNavigateDown: handleNavigateDown,
        currentIndex: currentMessageIndex,
        totalCount: qaPairs.length,
        timestamp: (_d = (_c = qaPairs[currentMessageIndex]) == null ? void 0 : _c.userMessage) == null ? void 0 : _d.timestamp
      }
    ),
    !isCollapsed && /* @__PURE__ */ React.createElement(
      "div",
      {
        className: `omniguide-chat__messages ${isCategory ? "omniguide-chat__messages--category" : ""}`,
        style: onCollapseToggle && isCategory ? { paddingTop: "16px" } : {}
      },
      messages.length === 0 && (connectionStatus === "disconnected" ? /* @__PURE__ */ React.createElement(SearchConnectionError$1, { onRetry: onRetryConnection }) : /* @__PURE__ */ React.createElement(SearchEmptyState$1, { onAskAssistant, onExampleClick: handleExampleClick, variant, suggestedQuestions, seedQuestions, welcomeText, hideTitle: !!onCollapseToggle, defaultSearchExamples, disabled: isConnectionDisabled, connectionStatus, reconnectInfo, liveQuery, aiSearchStoreUrl, onSeeAllResults, assistantLabel, emptyStateFooter, onJumpChange, onQuestionChange, guideOffer, chips, onPickPill, onRemoveChip, popularTerms, currency, onFillQuery })),
      /* @__PURE__ */ React.createElement("div", { role: "log", "aria-live": "polite", "aria-label": t("chat.messages"), "aria-relevant": "additions", tabIndex: -1, "data-focus-landing": true }, messages.length > 0 && /* @__PURE__ */ React.createElement("div", { className: `omniguide-chat__message-content${isCategory ? " omniguide-chat__message-content--category" : ""}` }, renderMessages())),
      messages.length > 0 && isConnectionDisabled && /* @__PURE__ */ React.createElement(
        SearchConnectionBanner$1,
        {
          status: connectionStatus === "disconnected" ? "disconnected" : "reconnecting",
          onRetry: onRetryConnection,
          reconnectInfo
        }
      )
    ),
    !isCompactMode && /* @__PURE__ */ React.createElement(
      SearchChatInput,
      {
        onSendMessage,
        isLoading,
        isCategory,
        isCollapsed,
        onCollapseToggle,
        onResetChat,
        hasConversation: messages.length > 0,
        autoFocusAfterSend,
        privacySettingsProps,
        connectionStatus,
        reconnectInfo,
        askInitiallyExpanded,
        submitLabel,
        placeholder: askPlaceholder
      }
    ),
    feedbackBelowInput && /* @__PURE__ */ React.createElement(CurrentFeedback, { key: currentMessageId, pair: currentPair, conversationId, FeedbackWidgetComponent })
  );
};
function CurrentFeedback({ pair, ...rest }) {
  if ((pair == null ? void 0 : pair.type) === "thinking" || !(pair == null ? void 0 : pair.userMessage)) return null;
  return /* @__PURE__ */ React.createElement(MessageFeedback, { userMessage: pair.userMessage, assistantMessage: pair.assistantMessage, ...rest });
}
function AskedOnPage({ page }) {
  const href = (page == null ? void 0 : page.url) ? safeHref(page.url) : null;
  if (!href || samePage(href, window.location.href)) return null;
  return /* @__PURE__ */ React.createElement("p", { className: "omniguide-chat__asked-on" }, "Asked on ", /* @__PURE__ */ React.createElement("a", { href }, (page == null ? void 0 : page.title) || href));
}
const samePage = (a, b) => sanitizeUrl(a) === sanitizeUrl(b);
function ChevronIcon() {
  return /* @__PURE__ */ React.createElement(
    "svg",
    {
      width: "13",
      height: "13",
      viewBox: "0 0 12 12",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ React.createElement("path", { d: "M4.5 2.5l4 3.5-4 3.5" })
  );
}
function ChevronDownIcon() {
  return /* @__PURE__ */ React.createElement(
    "svg",
    {
      width: "14",
      height: "14",
      viewBox: "0 0 14 14",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ React.createElement("path", { d: "M3.5 5.5L7 9l3.5-3.5" })
  );
}
function CloseIcon() {
  return /* @__PURE__ */ React.createElement(
    "svg",
    {
      width: "13",
      height: "13",
      viewBox: "0 0 14 14",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ React.createElement("path", { d: "M2 2l10 10M12 2L2 12" })
  );
}
function DefaultMark() {
  return /* @__PURE__ */ React.createElement("svg", { width: "22", height: "22", viewBox: "0 0 600 583", fill: "currentColor", xmlns: "http://www.w3.org/2000/svg", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M570.746 170.699C556.464 140.767 536.93 112.67 512.11 87.8792C487.29 63.0883 459.239 43.5494 429.315 29.2257C347.731 -9.74192 252.195 -9.74192 170.648 29.2257C140.725 43.5127 112.637 63.0516 87.853 87.8792C63.0695 112.707 43.5364 140.767 29.217 170.699C-9.73901 252.307 -9.73901 347.872 29.217 429.443C43.4997 459.376 63.0328 487.472 87.853 512.263L158.569 583L170.648 570.917L300 441.526L158.569 300.053L300 158.579L441.431 300.053L300 441.526L429.352 570.917L441.431 583L512.147 512.263C536.931 487.472 556.464 459.376 570.783 429.443C609.739 347.835 609.739 252.271 570.783 170.699H570.746Z" }));
}
function ResponsiveLabel({ className, full, short }) {
  if (!short) return /* @__PURE__ */ React.createElement(React.Fragment, null, full);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: `${className}-full` }, full), /* @__PURE__ */ React.createElement("span", { className: `${className}-short` }, short));
}
function QuestionnaireTeaser({
  children,
  eyebrow: eyebrowProp,
  headline: headlineProp,
  headlineShort,
  subtitle: subtitleProp,
  ctaLabel: ctaLabelProp,
  ctaLabelShort,
  askLabel: askLabelProp,
  merchantLogoUrl,
  onExpand,
  onAsk,
  onClose,
  collapsed = false,
  onToggleCollapse,
  inline = false
}) {
  const t = useT();
  const eyebrow = eyebrowProp ?? t("guide.title");
  const headline = headlineProp ?? t("teaser.headlineNoType");
  const subtitle = subtitleProp ?? t("teaser.quickQuestions");
  const ctaLabel = ctaLabelProp ?? t("guide.startGuide");
  const askLabel = askLabelProp ?? t("guide.askQuestion");
  const base = "omniguide-guide-teaser";
  const mark = /* @__PURE__ */ React.createElement("span", { className: merchantLogoUrl ? `${base}__mark ${base}__mark--image` : `${base}__mark`, "aria-hidden": "true" }, merchantLogoUrl ? /* @__PURE__ */ React.createElement("img", { className: `${base}__mark-img`, src: merchantLogoUrl, alt: "" }) : /* @__PURE__ */ React.createElement(DefaultMark, null));
  if (collapsed) {
    return /* @__PURE__ */ React.createElement("div", { className: `${base} ${base}--collapsed` }, mark, /* @__PURE__ */ React.createElement("span", { className: `${base}__text` }, eyebrow && /* @__PURE__ */ React.createElement("span", { className: `${base}__eyebrow` }, eyebrow), /* @__PURE__ */ React.createElement("span", { className: `${base}__headline` }, /* @__PURE__ */ React.createElement(ResponsiveLabel, { className: `${base}__headline`, full: headline, short: headlineShort })), subtitle && /* @__PURE__ */ React.createElement("span", { className: `${base}__subtitle` }, subtitle)), /* @__PURE__ */ React.createElement("span", { className: `${base}__actions` }, /* @__PURE__ */ React.createElement("button", { type: "button", className: `${base}__cta`, onClick: () => onExpand == null ? void 0 : onExpand() }, /* @__PURE__ */ React.createElement("span", { className: `${base}__cta-label` }, /* @__PURE__ */ React.createElement(ResponsiveLabel, { className: `${base}__cta-label`, full: ctaLabel, short: ctaLabelShort })), /* @__PURE__ */ React.createElement(ChevronIcon, null)), onAsk ? /* @__PURE__ */ React.createElement("button", { type: "button", className: `${base}__ask`, onClick: () => onAsk() }, askLabel) : null, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: `${base}__toggle`,
        "data-focus-landing": true,
        "aria-label": t("teaser.expand"),
        "aria-expanded": "false",
        onClick: () => onToggleCollapse == null ? void 0 : onToggleCollapse()
      },
      /* @__PURE__ */ React.createElement(ChevronDownIcon, null)
    )));
  }
  if (inline) {
    return /* @__PURE__ */ React.createElement("div", { className: `${base} ${base}--inline` }, /* @__PURE__ */ React.createElement("div", { className: `${base}__header` }, /* @__PURE__ */ React.createElement("button", { type: "button", className: `${base}__cta`, "data-focus-landing": true, onClick: () => onExpand == null ? void 0 : onExpand() }, mark, /* @__PURE__ */ React.createElement("span", { className: `${base}__cta-label` }, headline)), (subtitle || onAsk) && /* @__PURE__ */ React.createElement("span", { className: `${base}__subtitle` }, subtitle && /* @__PURE__ */ React.createElement("span", null, subtitle), subtitle && onAsk && /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true" }, "·"), onAsk && /* @__PURE__ */ React.createElement("button", { type: "button", className: `${base}__ask`, onClick: () => onAsk() }, askLabel))), /* @__PURE__ */ React.createElement("div", { className: `${base}__body`, hidden: true }, children));
  }
  return /* @__PURE__ */ React.createElement("div", { className: base }, onToggleCollapse || onClose ? /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: `${base}__close`,
      "aria-label": t(onToggleCollapse ? "teaser.collapse" : "teaser.dismiss"),
      onClick: () => onToggleCollapse ? onToggleCollapse() : onClose == null ? void 0 : onClose()
    },
    /* @__PURE__ */ React.createElement(CloseIcon, null)
  ) : null, /* @__PURE__ */ React.createElement("div", { className: `${base}__header` }, mark, /* @__PURE__ */ React.createElement("span", { className: `${base}__text` }, eyebrow && /* @__PURE__ */ React.createElement("span", { className: `${base}__eyebrow` }, eyebrow), /* @__PURE__ */ React.createElement("span", { className: `${base}__headline` }, /* @__PURE__ */ React.createElement(ResponsiveLabel, { className: `${base}__headline`, full: headline, short: headlineShort })), subtitle && /* @__PURE__ */ React.createElement("span", { className: `${base}__subtitle` }, subtitle)), /* @__PURE__ */ React.createElement("span", { className: `${base}__actions` }, /* @__PURE__ */ React.createElement("button", { type: "button", className: `${base}__cta`, "data-focus-landing": true, onClick: () => onExpand == null ? void 0 : onExpand() }, /* @__PURE__ */ React.createElement(ResponsiveLabel, { className: `${base}__cta-label`, full: ctaLabel, short: ctaLabelShort }), /* @__PURE__ */ React.createElement(ChevronIcon, null)), onAsk ? /* @__PURE__ */ React.createElement("button", { type: "button", className: `${base}__ask`, onClick: () => onAsk() }, askLabel) : null)), /* @__PURE__ */ React.createElement("div", { className: `${base}__body` }, children));
}
const log$8 = createScopedLogger("useChatMessageHandler");
const generateId$1 = () => `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
function normalizeDiscoveryQuestion(raw) {
  const answers = raw["answers"] || [];
  const rawChoices = raw["answer_choices"] || [];
  const choices = rawChoices.map((choice) => answerChoiceFrom(choice));
  const mappedAnswers = answers.map((answer) => ({
    id: answer["id"],
    answer_text: answer["answer_text"],
    explanation: answer["explanation"],
    examples: answer["examples"],
    is_other_option: answer["is_other_option"],
    has_child_question: answer["has_child_question"],
    answer: answer["answer_text"]
  }));
  const renderHint = raw["answer_render_hint"];
  const effectiveAnswers = mappedAnswers.length === 0 && (renderHint ?? "choice") === "choice" && choices.length > 0 ? choices.map((choice) => ({
    id: choice.id,
    answer_text: choice.value,
    answer: choice.value
  })) : mappedAnswers;
  return {
    question_id: raw["question_id"],
    question_text: raw["question_text"],
    question_summary: raw["question_summary"],
    sort_order: raw["sort_order"],
    is_root: raw["is_root"],
    parent_answer_id: raw["parent_answer_id"],
    answer_render_hint: raw["answer_render_hint"],
    answer_choices: choices,
    // Legacy field mappings
    id: raw["question_id"],
    question: raw["question_text"],
    summary: raw["question_summary"],
    answers: effectiveAnswers,
    _isDiscoveryQuestion: true
  };
}
function discoveryFrame(type, raw) {
  if (type !== "discovery_questions") return normalizeDiscoveryQuestion(raw);
  const asked = (raw["questions"] || []).map(normalizeDiscoveryQuestion);
  if (asked.length === 0) {
    log$8.warn("discovery_questions frame with no questions; ignored");
    return null;
  }
  return asked.length === 1 ? asked[0] : { _isDiscoveryQuestion: true, question_text: asked[0]["question_text"], answers: [], questions: asked };
}
function askedFrame(raw) {
  const list = (v) => Array.isArray(v) ? v : [];
  const asked = list(raw["fields"]).map((f) => ({
    question_id: f["topic"],
    question_text: f["text"],
    question_summary: f["summary"] ?? null,
    answers: list(f["options"]).map((o) => ({ id: o["id"], answer_text: o["label"] }))
  }));
  return asked.length === 1 ? discoveryFrame("discovery_question", asked[0]) : discoveryFrame("discovery_questions", { questions: asked });
}
const useChatMessageHandler = ({
  websiteId,
  setMessages,
  setIsLoading,
  setPipelineStatus,
  setIsThinking,
  setIsTimedOut,
  setError,
  setConversationId: setConversationId2,
  setSessionId: setSessionId$1,
  setPendingIntentQuestion,
  setPendingClarificationQuestion,
  currentMessageIdRef,
  hydration,
  query,
  messages,
  buildFallbackSearchUrl
}) => {
  const tokenBufferRef = useRef("");
  const tokenFlushTimeoutRef = useRef(null);
  const streamingResponseRef = useRef("");
  const hydrationRef = useRef(hydration);
  const queryRef = useRef(query);
  const messagesRef = useRef(messages);
  hydrationRef.current = hydration;
  queryRef.current = query;
  messagesRef.current = messages;
  const buildFallbackSearchUrlRef = useRef(buildFallbackSearchUrl);
  buildFallbackSearchUrlRef.current = buildFallbackSearchUrl;
  const responseTimerRef = useRef(null);
  useEffect(() => {
    responseTimerRef.current = createResponseTimer({
      onThinking: () => {
        log$8.debug('Entering "thinking" state after 3s');
        setIsThinking(true);
      },
      onTimeout: () => {
        log$8.debug("Response timed out after 10s");
        setIsTimedOut(true);
        setIsLoading(false);
        setError(ERROR_MESSAGES.TIMEOUT);
      },
      onCancel: () => {
        setIsThinking(false);
        setIsTimedOut(false);
      }
    });
    return () => {
      if (responseTimerRef.current) {
        responseTimerRef.current.destroy();
      }
    };
  }, [setIsThinking, setIsTimedOut, setIsLoading, setError]);
  useEffect(() => {
    return () => {
      if (tokenFlushTimeoutRef.current) {
        clearTimeout(tokenFlushTimeoutRef.current);
        tokenFlushTimeoutRef.current = null;
      }
    };
  }, []);
  const flushTokenBuffer = useCallback(() => {
    if (tokenBufferRef.current && currentMessageIdRef.current) {
      const bufferedContent = tokenBufferRef.current;
      tokenBufferRef.current = "";
      setMessages((prev) => prev.map(
        (m) => m.id === currentMessageIdRef.current ? { ...m, content: m.content + bufferedContent, isStreaming: true } : m
      ));
    }
  }, [setMessages, currentMessageIdRef]);
  const bufferToken = useCallback((token) => {
    tokenBufferRef.current += token;
    streamingResponseRef.current += token;
    if (tokenFlushTimeoutRef.current) {
      clearTimeout(tokenFlushTimeoutRef.current);
    }
    tokenFlushTimeoutRef.current = setTimeout(flushTokenBuffer, 50);
  }, [flushTokenBuffer]);
  const startResponseTimer = useCallback(() => {
    if (responseTimerRef.current) {
      responseTimerRef.current.start();
    }
  }, []);
  const resetStreamingState = useCallback(() => {
    streamingResponseRef.current = "";
    tokenBufferRef.current = "";
  }, []);
  const handleMessage = useCallback((msg) => {
    if (responseTimerRef.current) {
      responseTimerRef.current.cancel();
    }
    switch (msg.type) {
      case "status": {
        const status = msg.status || msg.content;
        if (status === "plan") {
          const plan = msg.message;
          if (plan && currentMessageIdRef.current) {
            setMessages((prev) => prev.map(
              (m) => m.id === currentMessageIdRef.current ? { ...m, plan } : m
            ));
          }
          break;
        }
        setPipelineStatus(status === "done" ? "idle" : status);
        if (status === "done") {
          flushTokenBuffer();
          setIsLoading(false);
          if (currentMessageIdRef.current) {
            setMessages((prev) => prev.map(
              (m) => m.id === currentMessageIdRef.current ? { ...m, isStreaming: false } : m
            ));
          }
        }
        break;
      }
      case "token":
        if (msg.content) {
          bufferToken(msg.content);
        }
        break;
      case "answer":
        flushTokenBuffer();
        if (currentMessageIdRef.current && msg.content) {
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, content: msg.content, isStreaming: false } : m
          ));
          streamingResponseRef.current = msg.content;
        }
        break;
      case "sources":
        if (msg.content && Array.isArray(msg.content)) {
          hydrationRef.current.hydrateSources(msg.content);
        }
        break;
      case "suggestions":
        if (currentMessageIdRef.current && msg.content) {
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, suggestions: msg.content } : m
          ));
        }
        break;
      case "intermediate_message":
        if (currentMessageIdRef.current && typeof msg.content === "string" && msg.content) {
          const step = msg.content;
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, progress: [...m.progress ?? [], step] } : m
          ));
        }
        break;
      case "metadata":
        if (currentMessageIdRef.current && msg.content) {
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, metadata: msg.content } : m
          ));
        }
        break;
      case "intent_question":
        if (msg.content) {
          setPendingIntentQuestion(msg.content);
          setIsLoading(false);
          setPipelineStatus("idle");
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, intentQuestion: msg.content, isStreaming: false } : m
          ));
        }
        break;
      case "discovery_question":
      case "discovery_questions":
      case "questions": {
        const raw = msg.content;
        if (msg.type === "questions" && (raw == null ? void 0 : raw["delivery"]) !== "ask") {
          if (!currentMessageIdRef.current || !Array.isArray(raw == null ? void 0 : raw["fields"])) {
            log$8.warn("questions frame with no fields or no reply to attach to; ignored");
            break;
          }
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, questions: [...m.questions ?? [], raw] } : m
          ));
          break;
        }
        const discoveryQuestion = !raw ? null : msg.type === "questions" ? askedFrame(raw) : discoveryFrame(msg.type, raw);
        if (discoveryQuestion) {
          setPendingIntentQuestion(discoveryQuestion);
          setIsLoading(false);
          setPipelineStatus("idle");
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, intentQuestion: discoveryQuestion, isStreaming: false } : m
          ));
        }
        break;
      }
      case "clarification_question":
        if (msg.content) {
          setPendingClarificationQuestion(msg.content);
          setIsLoading(false);
          setPipelineStatus("idle");
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? { ...m, clarificationQuestion: msg.content, isStreaming: false } : m
          ));
        }
        break;
      case "session_id": {
        if (msg.content || msg.session_id) {
          const contentObj = msg.content;
          const serverSessionId = (typeof contentObj === "object" && contentObj !== null ? contentObj["session_id"] : void 0) || msg.session_id || contentObj;
          log$8.debug("Syncing session ID from server:", serverSessionId);
          setSessionId$1(serverSessionId);
          setSessionId(websiteId, serverSessionId);
        }
        break;
      }
      case "user": {
        if (msg.content) {
          const content = msg.content;
          if (content["conversation_id"]) {
            setConversationId2(content["conversation_id"]);
          }
          if (content["session_id"]) {
            const serverSessionId = content["session_id"];
            log$8.debug("Syncing session ID from user message:", serverSessionId);
            setSessionId$1(serverSessionId);
            setSessionId(websiteId, serverSessionId);
          }
          if (content["message_id"] && currentMessageIdRef.current) {
            setMessages((prev) => prev.map(
              (m) => m.id === currentMessageIdRef.current ? { ...m, serverMessageId: content["message_id"] } : m
            ));
          }
        }
        break;
      }
      case "error": {
        const rawError = msg.content || "An error occurred";
        log$8.error("Search WebSocket error:", rawError);
        setError(shopperErrorText(msg, "We encountered an error while processing your request. Please try again."));
        setIsLoading(false);
        setPipelineStatus("idle");
        const lastUserMessage = messagesRef.current.filter((m) => m.role === "user").pop();
        const userQuery = (lastUserMessage == null ? void 0 : lastUserMessage.content) || queryRef.current || "";
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.type !== "thinking");
          const placeholderId = currentMessageIdRef.current;
          const errorMessage = {
            id: placeholderId ?? generateId$1(),
            role: "assistant",
            content: shopperErrorText(msg, ERROR_MESSAGES.GENERIC),
            isError: true,
            timestamp: /* @__PURE__ */ new Date(),
            fallbackSearch: userQuery ? {
              query: userQuery,
              url: buildFallbackSearchUrlRef.current ? buildFallbackSearchUrlRef.current(userQuery) : `?q=${encodeURIComponent(userQuery)}`
            } : void 0
          };
          const pending2 = filtered.some((m) => m.id === placeholderId && m.isStreaming);
          return pending2 ? filtered.map((m) => m.id === placeholderId ? errorMessage : m) : [{ ...errorMessage, id: generateId$1() }, ...filtered];
        });
        break;
      }
      case "products":
        if (currentMessageIdRef.current && msg.content && Array.isArray(msg.content)) {
          log$8.debug("Hydrating products:", msg.content.length);
          hydrationRef.current.hydrateProducts(msg.content);
        } else {
          log$8.debug("Products received but skipped:", {
            hasMessageId: !!currentMessageIdRef.current,
            hasContent: !!msg.content,
            isArray: Array.isArray(msg.content)
          });
        }
        break;
      case "categories":
        if (currentMessageIdRef.current && msg.content && Array.isArray(msg.content)) {
          log$8.debug("Categories received:", msg.content.length);
          hydrationRef.current.hydrateCategories(msg.content);
        }
        break;
      case "documentation":
        if (currentMessageIdRef.current && msg.content && Array.isArray(msg.content)) {
          hydrationRef.current.hydrateDocumentation(msg.content);
        }
        break;
      case "recommendations":
        if (currentMessageIdRef.current && msg.content) {
          const recContent = msg.content;
          const keyFilterQuestions = recContent["key_filter_questions"];
          setMessages((prev) => prev.map(
            (m) => m.id === currentMessageIdRef.current ? {
              ...m,
              recommendations: recContent,
              ...keyFilterQuestions ? { keyFilterQuestions } : {}
            } : m
          ));
        }
        break;
      default:
        log$8.debug("Unhandled WebSocket message type:", msg.type);
    }
  }, [
    setMessages,
    setIsLoading,
    setPipelineStatus,
    setPendingIntentQuestion,
    setPendingClarificationQuestion,
    setConversationId2,
    setSessionId$1,
    setError,
    currentMessageIdRef,
    flushTokenBuffer,
    bufferToken,
    // websiteId is a config-level identifier that doesn't change at
    // runtime in practice — including it keeps the lint rule happy
    // without destabilizing handleMessage.
    websiteId
    // hydration, query, messages, buildFallbackSearchUrl accessed via refs to keep handleMessage stable.
    // This prevents infinite reconnection loops in useChatConnection.
  ]);
  return {
    handleMessage,
    startResponseTimer,
    resetStreamingState,
    flushTokenBuffer,
    streamingResponseRef
  };
};
const log$7 = createScopedLogger("useChatConnection");
const useChatConnection = ({
  websiteId,
  apiBaseUrl,
  sessionId,
  onMessage,
  conversationIdRef,
  autoConnect = true,
  connectionTimeout,
  priceMarkers = false
}) => {
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  const [reconnectInfo, setReconnectInfo] = useState(null);
  const [hasAttemptedConnection, setHasAttemptedConnection] = useState(false);
  const isConnectingRef = useRef(false);
  const connectGenerationRef = useRef(0);
  const wsRef = useRef(null);
  const connect = useCallback(async () => {
    var _a;
    if (!sessionId) {
      log$7.debug("Skipping connect: session id not ready");
      return;
    }
    setHasAttemptedConnection(true);
    if ((_a = wsRef.current) == null ? void 0 : _a.isConnected()) {
      return;
    }
    if (isConnectingRef.current) {
      return;
    }
    isConnectingRef.current = true;
    const generation = connectGenerationRef.current;
    if (wsRef.current) {
      wsRef.current.disconnect();
      wsRef.current = null;
    }
    try {
      wsRef.current = new ChatStream({
        websiteCode: websiteId,
        apiBaseUrl,
        sessionId: sessionId || "",
        connectionTimeout,
        onMessage,
        onStatusChange: (status) => {
          setConnectionStatus(status);
          if (status === "connected" || status === "disconnected" || status === "idle") {
            setReconnectInfo(null);
          }
        },
        onError: (err) => {
          log$7.debug("Chat connection error:", err.message);
        },
        onReconnectAttempt: setReconnectInfo
      });
      wsRef.current.setConversationId(conversationIdRef.current || "");
      log$7.debug("Opening chat connection:", { websiteId, apiBaseUrl });
      const pending2 = wsRef.current;
      await pending2.connect();
      if (generation !== connectGenerationRef.current) {
        pending2.disconnect();
        if (wsRef.current === pending2) wsRef.current = null;
      }
    } finally {
      if (generation === connectGenerationRef.current) {
        isConnectingRef.current = false;
      }
    }
  }, [websiteId, apiBaseUrl, sessionId, onMessage, conversationIdRef, connectionTimeout]);
  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.disconnect();
      wsRef.current = null;
    }
  }, []);
  const sendQuery = useCallback((content, metadata = {}) => {
    if (wsRef.current) {
      wsRef.current.sendQuery(content, priceMarkers ? { ...metadata, price_markers: true } : metadata);
    }
  }, [priceMarkers]);
  const resetConnection = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.disconnect();
      wsRef.current = null;
    }
    connectGenerationRef.current += 1;
    isConnectingRef.current = false;
    setHasAttemptedConnection(false);
  }, []);
  const isConnected = useCallback(() => {
    var _a;
    return ((_a = wsRef.current) == null ? void 0 : _a.isConnected()) || false;
  }, []);
  const setWebSocketConversationId = useCallback((conversationId) => {
    if (wsRef.current) {
      wsRef.current.setConversationId(conversationId || "");
    }
  }, []);
  useEffect(() => {
    if (autoConnect) {
      connect().catch((err) => {
        log$7.debug("Auto-connect failed:", err.message);
      });
    }
    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);
  return {
    connectionStatus,
    hasAttemptedConnection,
    reconnectInfo,
    connect,
    disconnect,
    sendQuery,
    resetConnection,
    isConnected,
    setWebSocketConversationId
  };
};
function useQuestionsFetch({
  key,
  enabled,
  fetcher,
  mapResponse,
  log: log2
}) {
  var _a;
  const { config } = useOmniguideContext();
  const { locale } = useT();
  const [questions, setQuestions] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const retry = useCallback(() => {
    setLoading(true);
    setRetryCount((c) => c + 1);
  }, []);
  useEffect(() => {
    var _a2;
    if (!enabled) {
      setLoading(false);
      return;
    }
    let current = true;
    const questionConfig = {
      apiBaseUrl: config.apiBaseUrl,
      websiteId: config.websiteId,
      sessionStorageKey: (_a2 = config.storageKeys) == null ? void 0 : _a2.sessionId
    };
    setLoading(true);
    setError(null);
    fetcher(questionConfig, key).then((response) => {
      if (!current) return;
      setData(mapResponse(response, key));
      setQuestions(response.questions);
    }).catch((err) => {
      if (!current) return;
      log2.error("Error loading questions:", err);
      setError(err instanceof Error ? err : new Error(String(err)));
      setData(null);
      setQuestions([]);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => {
      current = false;
    };
  }, [key, enabled, fetcher, mapResponse, log2, config.apiBaseUrl, config.websiteId, (_a = config.storageKeys) == null ? void 0 : _a.sessionId, retryCount, locale]);
  return { questions, data, loading, error, retry };
}
function buildBCHydrationConfig(config, platformAdapter) {
  const readToken = () => platformAdapter.getCredentials()["graphQLToken"] ?? null;
  const direct = config.directGraphQL;
  return {
    apiBaseUrl: config.apiBaseUrl,
    websiteId: config.websiteId,
    getGraphQLToken: readToken,
    source: resolveHydrationSource(platformAdapter),
    ...(direct == null ? void 0 : direct.enabled) ? {
      directGraphQL: {
        enabled: true,
        endpoint: direct.endpoint,
        getToken: direct.getToken ?? readToken
      }
    } : {}
  };
}
const log$6 = createScopedLogger("useAnalyticsTracking");
function _buildAdapterPayload(websiteId, payload) {
  return {
    timestamp: Date.now(),
    session_id: getSessionId(websiteId),
    conversation_id: getConversationId(websiteId),
    ...payload,
    [SDK_ORIGIN_MARKER]: true
  };
}
function useAnalyticsTracking({
  websiteId
}) {
  const { config, consentService, eventService } = useOmniguideContext();
  const hasProductClickRef = useRef(false);
  const isDebug = typeof window !== "undefined" && (() => {
    try {
      return localStorage.getItem("omniguide_debug_tracking") === "true";
    } catch {
      return false;
    }
  })();
  const canTrack = useCallback((eventName) => {
    const state = consentService ? consentService.getState() : null;
    const hasConsent = state ? state.analytics : true;
    if (hasConsent) {
      if (isDebug && eventName) {
        console.log(`[Omniguide Tracking] BACKEND OK "${eventName}" | consent: initialized=${state == null ? void 0 : state.initialized} websiteConsent=${state == null ? void 0 : state.websiteConsent} omniguideConsent=${state == null ? void 0 : state.omniguideConsent}`);
      }
      return true;
    }
    if (typeof window !== "undefined" && window.location.hostname === "localhost") {
      try {
        if (localStorage.getItem("ai-debug") === "true") {
          log$6.debug("canTrack: consent=NO but bypassed (localhost + ai-debug)");
          return true;
        }
      } catch {
      }
    }
    if (isDebug && eventName) {
      console.warn(`[Omniguide Tracking] BACKEND BLOCKED "${eventName}" | consent: initialized=${state == null ? void 0 : state.initialized} websiteConsent=${state == null ? void 0 : state.websiteConsent} omniguideConsent=${state == null ? void 0 : state.omniguideConsent}`);
    }
    return false;
  }, [consentService, isDebug]);
  const track = useCallback((eventName, payload = {}) => {
    const adapter = config.analyticsAdapter;
    if (!checkAnalyticsAdapter(adapter, eventName)) return;
    if (isDebug) console.log(`[Omniguide Tracking] ADAPTER "${eventName}" -> dataLayer + PostHog`);
    try {
      adapter.track(eventName, _buildAdapterPayload(websiteId, payload));
    } catch (error) {
      reportAnalyticsAdapterThrew(eventName, error);
    }
  }, [config.analyticsAdapter, websiteId, isDebug]);
  useEffect(() => {
    checkAnalyticsAdapter(config.analyticsAdapter);
  }, [config.analyticsAdapter]);
  const sessionId = getSessionId(websiteId);
  const conversationId = getConversationId(websiteId);
  useEffect(() => {
    if (!eventService) return;
    eventService.updateContext({
      sessionId: sessionId ?? void 0,
      // NOT `?? undefined`. "Start over" sets this to null, and `undefined`
      // means "leave it alone" — so flattening the two kept the previous
      // conversation's id alive for the rest of the page.
      conversationId
    });
  }, [eventService, sessionId, conversationId]);
  const trackBackend = useCallback((eventName, data) => {
    if (!canTrack(eventName)) return;
    if (!eventService) {
      if (isDebug) console.warn(`[Omniguide Tracking] BACKEND SKIP "${eventName}" | no eventService`);
      return;
    }
    eventService.track(eventName, data);
  }, [canTrack, eventService, isDebug]);
  const getJourneyMetrics = useCallback(() => {
    const sessionStart = getSessionStart(websiteId) || Date.now();
    const timeInConversation = Math.round((Date.now() - sessionStart) / 1e3);
    return {
      time_in_conversation_sec: timeInConversation,
      has_clicked_product: hasProductClickRef.current
    };
  }, [websiteId]);
  const buildAnalyticsProperties = useCallback((baseProps) => {
    return {
      ...baseProps,
      conversation_id: getConversationId(websiteId),
      session_id: getSessionId(websiteId),
      ...getJourneyMetrics()
    };
  }, [getJourneyMetrics, websiteId]);
  const trackMessageSent = useCallback(
    ({ messageLength, isFollowUp, turnNumber, context, messageType }) => {
      const data = {
        message_length: messageLength,
        is_followup: isFollowUp,
        turn_number: turnNumber,
        context,
        message_type: messageType
      };
      trackBackend("ai_search_message_sent", data);
      track("ai_search_message_sent", data);
    },
    [trackBackend, track]
  );
  const trackProductClick = useCallback(
    ({ messageId, productId, productSku, position, queryContext }) => {
      hasProductClickRef.current = true;
      track("ai_search_product_click", buildAnalyticsProperties({
        message_id: messageId,
        product_id: productId,
        product_sku: productSku,
        position,
        query: queryContext
      }));
    },
    [buildAnalyticsProperties, track]
  );
  const trackCategoryClick = useCallback(
    ({ messageId, categoryId, name, url, position, queryContext }) => {
      hasProductClickRef.current = true;
      const backendData = {
        message_id: messageId,
        category_id: categoryId,
        category_name: name,
        category_url: url,
        category_position: position,
        query_context: queryContext
      };
      trackBackend("ai_search_category_click", backendData);
      track("ai_search_category_click", buildAnalyticsProperties({
        message_id: messageId,
        category_id: categoryId,
        category_name: name,
        category_url: url,
        position,
        query: queryContext
      }));
    },
    [trackBackend, buildAnalyticsProperties, track]
  );
  const trackContentClick = useCallback(
    ({ messageId, contentId, title, url, position, queryContext }) => {
      hasProductClickRef.current = true;
      const backendData = {
        message_id: messageId,
        content_id: contentId,
        content_title: title,
        content_url: url,
        content_position: position,
        query_context: queryContext
      };
      trackBackend("ai_search_content_click", backendData);
      track("ai_search_content_click", buildAnalyticsProperties({
        message_id: messageId,
        content_id: contentId,
        content_title: title,
        content_url: url,
        position,
        query: queryContext
      }));
    },
    [trackBackend, buildAnalyticsProperties, track]
  );
  const trackFeedback = useCallback(
    ({ messageId, feedbackType, turnNumber }) => {
      const data = {
        message_id: messageId,
        feedback_type: feedbackType,
        conversation_turn: turnNumber
      };
      trackBackend("ai_search_feedback", data);
      track("ai_search_feedback", data);
    },
    [trackBackend, track]
  );
  const trackComponentClose = useCallback(
    ({ sessionDurationMs, totalMessages }) => {
      const durationSeconds = Math.round(sessionDurationMs / 1e3);
      const data = {
        session_duration_ms: sessionDurationMs,
        session_duration: durationSeconds,
        message_count: totalMessages,
        product_clicked: hasProductClickRef.current
      };
      trackBackend("ai_search_closed", data);
      track("ai_search_closed", data);
      hasProductClickRef.current = false;
    },
    [trackBackend, track]
  );
  const trackSearchOpened = useCallback(
    ({ source, page_type }) => {
      const data = { source, page_type };
      trackBackend("ai_search_opened", data);
      track("ai_search_opened", data);
    },
    [trackBackend, track]
  );
  const trackQuestionAnswered = useCallback(
    ({ questionId, questionText, answer, context }) => {
      const data = {
        question_id: questionId,
        question_text: questionText,
        answer,
        context
      };
      trackBackend("ai_search_question_answered", data);
      track("ai_search_question_answered", data);
    },
    [trackBackend, track]
  );
  const trackRecommendationProvided = useCallback(
    ({ messageId, recommendationType, itemCount, context }) => {
      const data = {
        message_id: messageId,
        recommendation_type: recommendationType,
        item_count: itemCount,
        context
      };
      trackBackend("ai_search_recommendation_provided", data);
      track("ai_search_recommendation_provided", data);
    },
    [trackBackend, track]
  );
  const trackStartOver = useCallback(
    ({ context, messageCount }) => {
      const data = { context, message_count: messageCount };
      trackBackend("ai_search_start_over", data);
      track("ai_search_start_over", data);
    },
    [trackBackend, track]
  );
  const trackProductRecClick = useCallback(
    ({ productName, productSku, productUrl }) => {
      track("product_rec_product_click", {
        product_name: productName,
        product_sku: productSku,
        product_url: productUrl
      });
    },
    [track]
  );
  const trackProductRecStartOver = useCallback(
    () => {
      trackBackend("product_rec_start_over", {});
      track("product_rec_start_over", {});
    },
    [trackBackend, track]
  );
  const trackCategoryRecClick = useCallback(
    ({ productName, productSku, productUrl, position }) => {
      track("category_rec_product_click", {
        product_name: productName,
        product_sku: productSku,
        product_url: productUrl,
        product_position: position
      });
    },
    [track]
  );
  const trackCategoryRecStartOver = useCallback(
    () => {
      trackBackend("category_rec_start_over", {});
      track("category_rec_start_over", {});
    },
    [trackBackend, track]
  );
  const trackRecProductClick = useCallback(
    ({ sku, recSource, recPageArea, recPosition, messageId, productName, productUrl, queryContext }) => {
      const data = {
        sku,
        rec_source: recSource,
        rec_page_area: recPageArea,
        rec_position: recPosition,
        message_id: messageId,
        product_name: productName,
        product_url: productUrl,
        // `query_context`, matching `ai_search_category_click` and
        // `ai_search_content_click`, which already carry the query under that
        // key on their backend leg. One key for one concept across every search
        // click beats matching SOI-2373's `query` wording and leaving the
        // sibling events spelling it differently.
        query_context: queryContext
      };
      trackBackend("rec_product_clicked", data);
      track("rec_product_clicked", data);
      if (sku) {
        try {
          const key = "omniguide_rec_clicks";
          const existing = JSON.parse(sessionStorage.getItem(key) || "[]");
          existing.push({ sku, rec_source: recSource, rec_page_area: recPageArea, timestamp: Date.now(), message_id: messageId });
          sessionStorage.setItem(key, JSON.stringify(existing.slice(-50)));
        } catch {
        }
      }
    },
    [trackBackend, track]
  );
  const trackInlineProductLink = useCallback(
    ({ sku, productUrl, messageId, recPageArea, queryContext }) => {
      track("ai_chat_inline_product_click", {
        sku,
        product_url: productUrl,
        message_id: messageId,
        rec_page_area: recPageArea,
        query_context: queryContext
      });
      trackRecProductClick({
        sku,
        recSource: "chat_msg",
        recPageArea,
        messageId,
        productUrl,
        queryContext
      });
    },
    [track, trackRecProductClick]
  );
  return {
    trackMessageSent,
    trackProductClick,
    trackCategoryClick,
    trackContentClick,
    trackFeedback,
    trackComponentClose,
    trackSearchOpened,
    trackQuestionAnswered,
    trackRecommendationProvided,
    trackStartOver,
    trackProductRecClick,
    trackProductRecStartOver,
    trackCategoryRecClick,
    trackCategoryRecStartOver,
    trackRecProductClick,
    trackInlineProductLink
  };
}
const RESULTS_GRACE_MS = 600;
function useHeldQuestion(flowState, wsQuestion, firstQuestion, hasQuestions) {
  const last = useRef(null);
  const opening = flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.LOADING_FIRST || flowState === FLOW_STATES.SHOWING_FIRST;
  const displayed = wsQuestion ?? (opening ? firstQuestion : null);
  if (displayed) last.current = displayed;
  else if (flowState === FLOW_STATES.IDLE) last.current = null;
  const holdingForLateQuestion = useResultsGrace(flowState) && !!last.current;
  const inFlight = flowState === FLOW_STATES.QUESTIONING || flowState === FLOW_STATES.CONNECTING || holdingForLateQuestion;
  const resultsPhase = flowState === FLOW_STATES.LOADING_RESULTS || flowState === FLOW_STATES.COMPLETE || flowState === FLOW_STATES.ERROR;
  const idleOrFirst = flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST;
  return {
    currentQuestion: opening ? firstQuestion : wsQuestion ?? last.current,
    showQuestionnaire: hasQuestions && (idleOrFirst && !!firstQuestion || inFlight && !!last.current),
    showResults: resultsPhase && !holdingForLateQuestion,
    awaitingNextQuestion: inFlight && !wsQuestion && !!last.current,
    held: !!last.current
  };
}
function useResultsGrace(flowState) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (flowState !== FLOW_STATES.LOADING_RESULTS) {
      setOver(false);
      return void 0;
    }
    const id = setTimeout(() => setOver(true), RESULTS_GRACE_MS);
    return () => clearTimeout(id);
  }, [flowState]);
  return flowState === FLOW_STATES.LOADING_RESULTS && !over;
}
const guideMarkUrl = (ui) => (ui == null ? void 0 : ui.searchIconUrl) ?? (ui == null ? void 0 : ui.merchantLogoUrl);
const log$5 = createScopedLogger("productUrls");
async function fetchProductUrlsBySkus(skus, config) {
  const endpoint = productHydrationUrl(config);
  if (!endpoint || !skus || skus.length === 0) return {};
  const products = await fetchDataByIds(
    config,
    skus,
    endpoint,
    "skus",
    "products",
    (ids, options) => fetchProductsDirectGraphQL(ids.map(String), options)
  );
  const urlMap = {};
  products.forEach((product) => {
    var _a;
    const productUrl = product["url"] ?? product["path"] ?? ((_a = product["custom_url"]) == null ? void 0 : _a["url"]);
    if (product["sku"] && productUrl) {
      urlMap[String(product["sku"])] = productUrl;
    }
  });
  const missingSkus = skus.filter((sku) => !urlMap[String(sku)]);
  if (missingSkus.length > 0) {
    log$5.warn("Product URLs not found for SKUs:", missingSkus);
  }
  return urlMap;
}
const log$4 = createScopedLogger("useBCChatHydration");
function getPageContext() {
  if (typeof window === "undefined") return "search";
  if (window.location.pathname.includes("/products/")) return "product";
  if (window.location.pathname.includes("/category/")) return "category";
  return "search";
}
function parseEntityId(source) {
  return parseInt(
    String(source["id"] ?? source["product_id"] ?? source["entityId"] ?? ""),
    10
  );
}
function matchById(source, candidates) {
  const id = parseEntityId(source);
  if (isNaN(id)) return void 0;
  return candidates.find(
    (c) => c["entityId"] === id || c["id"] === id || parseInt(String(c["id"]), 10) === id
  );
}
function mergeProduct(omniguideProduct, bcProduct, searchPage) {
  const merged = {
    ...omniguideProduct,
    ...bcProduct,
    // Preserve Omniguide-specific fields
    score: omniguideProduct["score"],
    is_recommended: omniguideProduct["is_recommended"],
    llm_relevance: omniguideProduct["llm_relevance"],
    tag: omniguideProduct["tag"],
    url: (bcProduct == null ? void 0 : bcProduct["path"]) ?? (bcProduct == null ? void 0 : bcProduct["url"]) ?? omniguideProduct["url"] ?? omniguideProduct["path"],
    path: (bcProduct == null ? void 0 : bcProduct["path"]) ?? omniguideProduct["path"] ?? omniguideProduct["url"]
  };
  return withSearchFallback(merged, searchPage);
}
function withSearchFallback(product, searchPage) {
  if (product["url"] || product["path"] || !searchPage) return product;
  const url = searchPage(String(product["sku"] ?? product["name"] ?? ""));
  return { ...product, url, path: url };
}
function mergeCategory(omniguideCategory, bcCategory) {
  return {
    ...omniguideCategory,
    ...bcCategory,
    tag: omniguideCategory["tag"],
    url: (bcCategory == null ? void 0 : bcCategory["path"]) ?? (bcCategory == null ? void 0 : bcCategory["url"]) ?? omniguideCategory["url"] ?? omniguideCategory["path"],
    path: (bcCategory == null ? void 0 : bcCategory["path"]) ?? omniguideCategory["path"] ?? omniguideCategory["url"]
  };
}
function buildFallbackProductSource(product, searchPage) {
  return { type: "product", data: withSearchFallback({ ...product }, searchPage) };
}
function useBCChatHydration({
  storefrontToken,
  setMessages,
  currentMessageIdRef,
  trackRecommendationProvided,
  api,
  redundantContentUrls,
  searchPage
}) {
  const hydrateProducts2 = useCallback(async (products) => {
    const items = products;
    if (!items || items.length === 0) return;
    const messageId = currentMessageIdRef.current;
    if (!messageId) return;
    setMessages((prev) => prev.map(
      (m) => m.id === messageId ? { ...m, isLoadingSources: true } : m
    ));
    try {
      const hydratedProducts = await api.fetchProductData(items, storefrontToken);
      const productSources2 = items.map((omniguideProduct) => ({
        type: "product",
        data: mergeProduct(omniguideProduct, matchById(omniguideProduct, hydratedProducts), searchPage)
      }));
      setMessages((prev) => prev.map(
        (m) => m.id === messageId ? { ...m, sources: [...m.sources ?? [], ...productSources2], isLoadingSources: false } : m
      ));
      if (trackRecommendationProvided) {
        trackRecommendationProvided({
          messageId,
          recommendationType: "products",
          itemCount: items.length,
          context: getPageContext()
        });
      }
    } catch (err) {
      log$4.error("Failed to hydrate products:", err);
      const productSources2 = items.map((item) => buildFallbackProductSource(item, searchPage));
      setMessages((prev) => prev.map(
        (m) => m.id === messageId ? { ...m, sources: [...m.sources ?? [], ...productSources2], isLoadingSources: false } : m
      ));
    }
  }, [storefrontToken, setMessages, currentMessageIdRef, trackRecommendationProvided, api, searchPage]);
  const hydrateCategories2 = useCallback(async (categories) => {
    const items = categories;
    if (!items || items.length === 0) return;
    const messageId = currentMessageIdRef.current;
    if (!messageId) return;
    setMessages((prev) => prev.map(
      (m) => m.id === messageId ? { ...m, isLoadingSources: true } : m
    ));
    try {
      const hydratedCategories = await api.fetchCategoryData(items, storefrontToken);
      const categorySources = items.map((omniguideCategory) => ({
        type: "category",
        data: mergeCategory(omniguideCategory, matchById(omniguideCategory, hydratedCategories))
      }));
      setMessages((prev) => prev.map(
        (m) => m.id === messageId ? { ...m, sources: [...m.sources ?? [], ...categorySources], isLoadingSources: false } : m
      ));
      if (trackRecommendationProvided) {
        trackRecommendationProvided({
          messageId,
          recommendationType: "categories",
          itemCount: items.length,
          context: getPageContext()
        });
      }
    } catch (err) {
      log$4.error("Failed to hydrate categories:", err);
      const categorySources = items.map((category) => ({ type: "category", data: category }));
      setMessages((prev) => prev.map(
        (m) => m.id === messageId ? { ...m, sources: [...m.sources ?? [], ...categorySources], isLoadingSources: false } : m
      ));
    }
  }, [storefrontToken, setMessages, currentMessageIdRef, trackRecommendationProvided, api]);
  const hydrateSources = useCallback(async (apiSources) => {
    const items = apiSources;
    if (!items || items.length === 0) return;
    const messageId = currentMessageIdRef.current;
    if (!messageId) return;
    setMessages((prev) => prev.map(
      (m) => m.id === messageId ? { ...m, isLoadingSources: true, pendingSources: items } : m
    ));
    try {
      const productData = items.filter((s) => s["type"] === "product");
      const categoryData = items.filter((s) => s["type"] === "category");
      const contentDocuments = items.filter((s) => s["type"] === "content");
      const [products, categories, content] = await Promise.all([
        productData.length > 0 ? api.fetchProductData(productData, storefrontToken) : [],
        categoryData.length > 0 ? api.fetchCategoryData(categoryData, storefrontToken) : [],
        contentDocuments.length > 0 ? api.fetchContentData(contentDocuments) : []
      ]);
      const finalSources = items.map((source) => {
        const id = parseEntityId(source);
        switch (source["type"]) {
          case "product": {
            const product = products.find(
              (p) => p["entityId"] === id || p["id"] === id || parseInt(String(p["id"]), 10) === id
            );
            return product ? { type: "product", data: product } : null;
          }
          case "category": {
            const category = categories.find(
              (c) => c["entityId"] === id || c["id"] === id || parseInt(String(c["id"]), 10) === id
            );
            return category ? { type: "category", data: category } : null;
          }
          case "content": {
            const wpcontent = content.find((c) => c["id"] === id);
            return wpcontent ? { type: "content", data: wpcontent } : null;
          }
          default:
            return null;
        }
      }).filter(Boolean);
      setMessages((prev) => prev.map(
        (m) => m.id === messageId ? { ...m, sources: [...m.sources ?? [], ...finalSources], isLoadingSources: false } : m
      ));
    } catch (err) {
      log$4.error("Failed to hydrate sources:", err);
      setMessages((prev) => prev.map(
        (m) => m.id === messageId ? { ...m, isLoadingSources: false } : m
      ));
    }
  }, [storefrontToken, setMessages, currentMessageIdRef, api]);
  const hydrateDocumentation = useCallback((content) => {
    const messageId = currentMessageIdRef.current;
    const docs = content;
    if (!messageId || !docs || !Array.isArray(docs)) return;
    let contentSources = filterEmptyContent(docs.map((doc) => ({
      type: "content",
      data: {
        id: doc["id"],
        name: doc["title"] ?? doc["name"] ?? "",
        url: doc["url"],
        summary: doc["summary"] ?? "",
        image: doc["image"] ? { url: doc["image"], altText: doc["title"] ?? doc["name"] ?? "" } : null
      }
    })));
    if (redundantContentUrls == null ? void 0 : redundantContentUrls.length) {
      contentSources = filterRedundantContent(contentSources, redundantContentUrls);
    }
    setMessages((prev) => prev.map(
      (m) => m.id === messageId ? { ...m, sources: [...m.sources ?? [], ...contentSources], isLoadingSources: false } : m
    ));
    if (trackRecommendationProvided) {
      trackRecommendationProvided({
        messageId,
        recommendationType: "content",
        itemCount: docs.length,
        context: "search"
      });
    }
  }, [setMessages, currentMessageIdRef, trackRecommendationProvided, redundantContentUrls]);
  return {
    hydrateProducts: hydrateProducts2,
    hydrateCategories: hydrateCategories2,
    hydrateSources,
    hydrateDocumentation
  };
}
const log$3 = createScopedLogger("chatTranscript");
const MAX_TRANSCRIPT_MESSAGES = 50;
const storageKey = (websiteId) => `omniguide_transcript_${websiteId}`;
function settled(message) {
  const { isStreaming: _s, isLoadingSources: _l, pendingSources: _p, progress: _g, plan: _n, ...rest } = message;
  return rest;
}
function withHistory(messages, history) {
  const held = new Set(messages.map((m) => m.id));
  return [...messages, ...history.filter((m) => !held.has(m.id))];
}
function saveTranscript(websiteId, conversationId, messages) {
  const stored = readSaved(websiteId);
  const history = (stored == null ? void 0 : stored.conversationId) === conversationId ? stored.messages : [];
  const all = withHistory(messages, history);
  const saved = { conversationId, messages: all.slice(0, MAX_TRANSCRIPT_MESSAGES).map(settled) };
  try {
    localStorage.setItem(storageKey(websiteId), JSON.stringify(saved));
  } catch (err) {
    log$3.warn("Could not save the chat transcript:", err);
    clearTranscript(websiteId);
  }
}
function loadTranscript(websiteId, conversationId) {
  const saved = readSaved(websiteId);
  if (!saved || !conversationId || saved.conversationId !== conversationId) return [];
  return saved.messages.map((m) => ({ ...m, restored: true, timestamp: m.timestamp ? new Date(m.timestamp) : void 0 }));
}
function clearTranscript(websiteId) {
  try {
    localStorage.removeItem(storageKey(websiteId));
  } catch (err) {
    log$3.warn("Could not clear the chat transcript:", err);
  }
}
async function refreshProductSources(messages, fetchProducts) {
  const products = messages.flatMap((m) => productSources(m.sources).map((s) => s.data));
  if (products.length === 0) return /* @__PURE__ */ new Map();
  const fresh = await fetchProducts(products);
  let next = 0;
  const refreshed = /* @__PURE__ */ new Map();
  for (const m of messages) {
    if (productSources(m.sources).length === 0) continue;
    refreshed.set(m.id, m.sources.map((s) => isProduct(s) ? { ...s, data: fresh[next++] ?? s.data } : s));
  }
  return refreshed;
}
const isProduct = (s) => {
  var _a;
  return s.type === "product" && !!((_a = s.data) == null ? void 0 : _a["sku"]);
};
function productSources(sources) {
  return (sources ?? []).filter(isProduct);
}
function readSaved(websiteId) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(websiteId)) ?? "null");
    const valid = typeof (saved == null ? void 0 : saved.conversationId) === "string" && Array.isArray(saved.messages);
    return valid ? saved : null;
  } catch (err) {
    log$3.warn("Could not read the saved chat transcript:", err);
    return null;
  }
}
const log$2 = createScopedLogger("useBCSearchChat");
const generateId = () => `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
function sharedConversationId(websiteId, conversationKey) {
  return getConversationId(websiteId) ?? localStorage.getItem(conversationKey) ?? null;
}
function saveIntents(key, intents) {
  if (!Object.keys(intents).length) return;
  try {
    const raw = localStorage.getItem(key);
    localStorage.setItem(key, JSON.stringify({ ...raw ? JSON.parse(raw) : {}, ...intents }));
  } catch (e) {
    log$2.warn("Failed to save answered intent:", e);
  }
}
function useBCSearchChat({
  trackMessageSent,
  trackQuestionAnswered,
  trackRecommendationProvided,
  trackStartOver,
  autoConnect = true,
  sessionId: externalSessionId,
  persistTranscript = false,
  resumableConversationId
} = {}) {
  var _a, _b;
  const { config, platformAdapter, components } = useOmniguideContext();
  const { websiteId, apiBaseUrl, storageKeys, connectionTimeout } = config;
  const conversationStorageKey = (storageKeys == null ? void 0 : storageKeys.conversationId) ?? "aiSearchConversationId";
  const sessionStorageKey = (storageKeys == null ? void 0 : storageKeys.sessionId) ?? DEFAULT_STORAGE_KEYS.sessionId;
  const [pipelineStatus, setPipelineStatus] = useState("idle");
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId$1] = useState(() => sharedConversationId(websiteId, conversationStorageKey));
  const [sessionId, setSessionId2] = useState(() => {
    return localStorage.getItem(sessionStorageKey) ?? null;
  });
  const [error, setError] = useState(null);
  const [isThinking, setIsThinking] = useState(false);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const [pendingIntentQuestion, setPendingIntentQuestion] = useState(null);
  const [pendingClarificationQuestion, setPendingClarificationQuestion] = useState(null);
  const currentMessageIdRef = useRef(null);
  const conversationIdRef = useRef(conversationId);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  useEffect(() => {
    conversationIdRef.current = conversationId;
    if (!conversationId) return;
    setConversationId(websiteId, conversationId);
    localStorage.setItem(conversationStorageKey, conversationId);
  }, [conversationId, conversationStorageKey, websiteId]);
  const hydrationConfig = useMemo(
    () => buildBCHydrationConfig(config, platformAdapter),
    [config, platformAdapter]
  );
  const api = useMemo(() => ({
    fetchProductData: (products) => hydrateProducts(hydrationConfig, products),
    fetchCategoryData: (categories) => hydrateCategories(hydrationConfig, categories),
    fetchContentData: async (content) => {
      if (!content || content.length === 0) return [];
      return filterEmptyContent(
        content.map((article) => ({
          id: article["id"],
          name: article["title"] || "",
          url: article["url"],
          summary: article["summary"] ? transformSummary(article["summary"]) : "",
          image: { url: article["image"], altText: article["name"] }
        }))
      );
    }
  }), [hydrationConfig]);
  const storefrontToken = platformAdapter.getCredentials()["storefrontToken"] ?? "";
  const searchPage = useMemo(() => resolveSearchPage(platformAdapter), [platformAdapter]);
  const hydration = useBCChatHydration({
    searchPage,
    storefrontToken,
    setMessages,
    currentMessageIdRef,
    trackRecommendationProvided,
    api,
    redundantContentUrls: (_a = config.ui) == null ? void 0 : _a.redundantContentUrls
  });
  const { handleMessage, startResponseTimer, resetStreamingState } = useChatMessageHandler({
    websiteId,
    setMessages,
    setIsLoading,
    setPipelineStatus,
    setIsThinking,
    setIsTimedOut,
    setError,
    setConversationId: setConversationId$1,
    setSessionId: setSessionId2,
    setPendingIntentQuestion,
    setPendingClarificationQuestion,
    currentMessageIdRef,
    hydration,
    query,
    messages,
    buildFallbackSearchUrl: searchPage ?? void 0
  });
  const {
    connectionStatus,
    hasAttemptedConnection,
    reconnectInfo,
    connect,
    disconnect,
    sendQuery,
    resetConnection,
    isConnected,
    setWebSocketConversationId
  } = useChatConnection({
    websiteId,
    apiBaseUrl,
    sessionId: externalSessionId ?? localStorage.getItem(sessionStorageKey) ?? void 0,
    onMessage: handleMessage,
    conversationIdRef,
    autoConnect,
    connectionTimeout,
    // Its answers render through the SDK's SearchQAMessage, which shows price markers, unless the host replaced
    // that component, which may not (SOI-3100).
    priceMarkers: !(components == null ? void 0 : components["SearchQAMessage"])
  });
  useEffect(() => {
    setWebSocketConversationId(conversationId);
  }, [conversationId, setWebSocketConversationId]);
  const answeredIntentsKey = ((_b = config.storageKeys) == null ? void 0 : _b.answeredIntents) ?? "aiAnsweredIntents";
  useEffect(() => {
    if (!persistTranscript || !conversationId || messages.length === 0) return;
    if (messages.slice(0, 2).some((m) => m.isStreaming || m.isLoadingSources)) return;
    saveTranscript(websiteId, conversationId, messages);
  }, [persistTranscript, messages, conversationId, websiteId]);
  const shownConversationRef = useRef(conversationId);
  useEffect(() => {
    const shown = shownConversationRef.current;
    shownConversationRef.current = conversationId;
    if (persistTranscript && shown && conversationId && shown !== conversationId) {
      clearTranscript(websiteId);
      setMessages((prev) => prev.slice(0, 2));
    }
  }, [persistTranscript, conversationId, websiteId]);
  const restoreSettledRef = useRef(false);
  useEffect(() => {
    if (!persistTranscript || resumableConversationId === void 0 || restoreSettledRef.current) return;
    restoreSettledRef.current = true;
    const saved = resumableConversationId === conversationIdRef.current ? loadTranscript(websiteId, resumableConversationId) : [];
    if (saved.length === 0) return clearTranscript(websiteId);
    setMessages((prev) => withHistory(prev, saved));
    refreshProductSources(saved, (products) => api.fetchProductData(products, storefrontToken)).then((fresh) => setMessages((prev) => prev.map((m) => fresh.has(m.id) ? { ...m, sources: fresh.get(m.id) } : m))).catch((err) => log$2.warn("Could not refresh restored product prices:", err));
  }, [persistTranscript, resumableConversationId, websiteId, api, storefrontToken]);
  const sendMessage = useCallback(
    async (content, metadata = {}, shown) => {
      if (!(content == null ? void 0 : content.trim())) return;
      const userMessages = messagesRef.current.filter(
        (m) => m.role === "user"
      );
      const isFollowUp = userMessages.length > 0;
      const turnNumber = userMessages.length + 1;
      trackMessageSent == null ? void 0 : trackMessageSent({
        messageLength: content.trim().length,
        isFollowUp,
        turnNumber
      });
      resetStreamingState();
      setPendingIntentQuestion(null);
      setPendingClarificationQuestion(null);
      setError(null);
      setIsLoading(true);
      setIsThinking(false);
      setIsTimedOut(false);
      startResponseTimer();
      const userMessage = {
        id: generateId(),
        role: "user",
        content: content.trim(),
        ...(shown == null ? void 0 : shown.trim()) ? { shown: shown.trim() } : {},
        timestamp: /* @__PURE__ */ new Date(),
        page: { url: sanitizeUrl(window.location.href), title: document.title }
      };
      const assistantMessageId = generateId();
      currentMessageIdRef.current = assistantMessageId;
      const assistantMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        timestamp: /* @__PURE__ */ new Date(),
        isStreaming: true,
        sources: [],
        queryContext: content.trim(),
        suggestions: []
      };
      setMessages((prev) => [assistantMessage, userMessage, ...prev]);
      if (!isConnected()) {
        try {
          await connect();
        } catch (err) {
          log$2.error("Failed to connect WebSocket:", err);
          setError("Unable to connect. Please try again.");
          setIsLoading(false);
          setMessages(
            (prev) => prev.filter((m) => m.id !== assistantMessageId)
          );
          return;
        }
      }
      if (!isConnected()) {
        log$2.error("Cannot send: no WebSocket after connect (session not ready?)");
        setError("Still getting ready — please try that again in a moment.");
        setIsLoading(false);
        setMessages(
          (prev) => prev.filter((m) => m.id !== assistantMessageId && m.id !== userMessage.id)
        );
        return;
      }
      try {
        sendQuery(content.trim(), metadata);
      } catch (err) {
        log$2.error("Failed to send message:", err);
        setError("Failed to send message");
        setIsLoading(false);
        setMessages(
          (prev) => prev.filter((m) => m.id !== assistantMessageId)
        );
      }
    },
    [
      isConnected,
      connect,
      sendQuery,
      trackMessageSent,
      resetStreamingState,
      startResponseTimer
    ]
  );
  const sendIntentAnswer = useCallback(
    (answerText, answerId, options = {}) => {
      const question = pendingIntentQuestion;
      if (question == null ? void 0 : question["_isDiscoveryQuestion"]) {
        const answer = discoveryAnswer(question, answerText, answerId, options);
        saveIntents(answeredIntentsKey, answer.intents);
        answer.tracked.forEach((t) => trackQuestionAnswered == null ? void 0 : trackQuestionAnswered({ ...t, context: "discovery" }));
        sendMessage(answerText, answer.metadata, answer.shown);
        return;
      }
      const questionId = (question == null ? void 0 : question["question_id"]) ?? (question == null ? void 0 : question["id"]);
      if (questionId) {
        saveIntents(answeredIntentsKey, { [questionId]: { answer_id: answerId ?? null, answer: answerText } });
      }
      if (trackQuestionAnswered && question) {
        trackQuestionAnswered({
          questionId,
          questionText: question["question_text"] ?? question["question"] ?? "",
          answer: answerText,
          context: "intent"
        });
      }
      sendMessage(answerText, answerId != null ? { intent_question_answer_id: answerId } : {});
    },
    [sendMessage, pendingIntentQuestion, trackQuestionAnswered, answeredIntentsKey]
  );
  const sendClarificationAnswer = useCallback(
    (answerText, optionId, paramName, params) => {
      const question = pendingClarificationQuestion;
      if (trackQuestionAnswered && question) {
        trackQuestionAnswered({
          questionId: question["id"] ?? paramName,
          questionText: question["question_text"] ?? question["question"] ?? "",
          answer: answerText,
          context: "clarification"
        });
      }
      sendMessage(answerText, params ?? { [paramName]: optionId });
    },
    [sendMessage, pendingClarificationQuestion, trackQuestionAnswered]
  );
  const clearError = useCallback(() => {
    setError(null);
  }, []);
  const handleResetChat = useCallback((options) => {
    if (trackStartOver && (options == null ? void 0 : options.track) !== false) {
      trackStartOver({
        context: window.location.pathname.includes("/products/") ? "product" : window.location.pathname.includes("/category/") ? "category" : "search",
        messageCount: messagesRef.current.length
      });
    }
    if (persistTranscript) clearTranscript(websiteId);
    setConversationId(websiteId, null);
    localStorage.removeItem(conversationStorageKey);
    shownConversationRef.current = null;
    setMessages([]);
    setConversationId$1(null);
    setIsLoading(false);
    setIsThinking(false);
    setIsTimedOut(false);
    setPipelineStatus("idle");
    setQuery("");
    setPendingIntentQuestion(null);
    setPendingClarificationQuestion(null);
    setError(null);
    currentMessageIdRef.current = null;
    resetStreamingState();
    resetConnection();
  }, [trackStartOver, resetStreamingState, resetConnection, persistTranscript, websiteId, conversationStorageKey]);
  return {
    // Connection state
    connectionStatus,
    hasAttemptedConnection,
    reconnectInfo,
    pipelineStatus,
    isConnected: connectionStatus === "connected",
    // Chat state
    messages,
    query,
    setQuery,
    isLoading,
    conversationId,
    sessionId,
    error,
    // Latency states (Non-Negotiable #4)
    isThinking,
    isTimedOut,
    // Intent questions
    pendingIntentQuestion,
    // Clarification questions
    pendingClarificationQuestion,
    // Actions
    connect,
    disconnect,
    sendMessage,
    sendIntentAnswer,
    sendClarificationAnswer,
    handleResetChat,
    clearError,
    // Compatibility
    fetchResults: sendMessage
  };
}
function useUserConsent() {
  var _a;
  const { config, consentService } = useOmniguideContext();
  const getState = useCallback(() => {
    if (!consentService) {
      return {
        analytics: true,
        advertising: true,
        initialized: true,
        websiteConsent: true,
        omniguideConsent: true
      };
    }
    return consentService.getState();
  }, [consentService]);
  const [state, setState] = useState(getState);
  const refreshState = useCallback(() => {
    setState(getState());
  }, [getState]);
  useEffect(() => {
    var _a2;
    if (!((_a2 = config.consent) == null ? void 0 : _a2.enabled)) return;
    const handleConsentChange = () => {
      consentService == null ? void 0 : consentService.syncFromCookie();
      refreshState();
    };
    window.addEventListener("consent-state-changed", handleConsentChange);
    const id = setInterval(refreshState, 52e4);
    return () => {
      window.removeEventListener("consent-state-changed", handleConsentChange);
      clearInterval(id);
    };
  }, [(_a = config.consent) == null ? void 0 : _a.enabled, refreshState, consentService]);
  return {
    analytics: state.analytics,
    advertising: state.advertising,
    initialized: state.initialized,
    canTrack: consentService ? consentService.canSendAnalytics() : true,
    websiteConsent: state.websiteConsent,
    omniguideConsent: state.omniguideConsent
  };
}
const log$1 = createScopedLogger("useFeedbackWidget");
const VALID_ENTITY_TYPES = ["message", "product_recommendation", "category_recommendation"];
function isEntityType(value) {
  return VALID_ENTITY_TYPES.includes(value);
}
function isVote(value) {
  return value === 1 || value === -1;
}
function useFeedbackWidget(options) {
  const { feedbackApi } = useOmniguideContext();
  const onFeedbackSubmitted = options == null ? void 0 : options.onFeedbackSubmitted;
  return useCallback(
    function FeedbackWidget(props) {
      const handleFeedbackSubmit = async (data) => {
        if (!feedbackApi) throw new Error("Feedback API not available");
        if (!isEntityType(data.entity_type)) {
          throw new Error(`Invalid entity_type: "${data.entity_type}"`);
        }
        if (!isVote(data.vote)) {
          throw new Error(`Invalid vote value: ${data.vote}`);
        }
        const result = await feedbackApi.submitFeedback({
          entityId: data.entity_id,
          entityType: data.entity_type,
          vote: data.vote,
          comment: data.comment ?? "",
          context: data.context ?? {}
        });
        onFeedbackSubmitted == null ? void 0 : onFeedbackSubmitted({
          entityId: data.entity_id,
          entityType: data.entity_type,
          vote: data.vote
        });
        return result;
      };
      if (!isEntityType(props.entityType)) {
        log$1.error(`Invalid entityType prop: "${props.entityType}"`);
        return null;
      }
      return /* @__PURE__ */ React.createElement(
        DiscoveryFeedbackWidget,
        {
          ...props,
          entityType: props.entityType,
          onSubmit: handleFeedbackSubmit
        }
      );
    },
    [feedbackApi, onFeedbackSubmitted]
  );
}
const BUNDLE_PLATFORMS = ["bigcommerce", "generic", "shopify", "magento2"];
function readPlatform(raw) {
  if (raw === void 0 || raw === null) return { platform: "bigcommerce", recognised: true };
  const name = String(raw).trim().toLowerCase();
  const known = BUNDLE_PLATFORMS.find((platform) => platform === name);
  return known ? { platform: known, recognised: true } : { platform: "bigcommerce", recognised: false };
}
function knownPlatformNames() {
  return BUNDLE_PLATFORMS.join(", ");
}
const log = createScopedLogger("bundle");
function buildConfig(userConfig) {
  const apiBaseUrl = getApiBaseUrl(userConfig.apiBaseUrl);
  return {
    websiteId: userConfig.websiteId,
    websiteCode: userConfig.websiteCode,
    apiBaseUrl,
    aiSearchStoreUrl: userConfig.aiSearchStoreUrl,
    features: {
      search: true,
      productFit: true,
      categoryGuide: true,
      discoveryQuestions: true,
      ...userConfig.features,
      // Last: a productSkuSelector that finds no SKU means no product page.
      ...productFitOverride(userConfig)
    },
    selectors: userConfig.selectors,
    fallbackImages: userConfig.fallbackImages,
    ui: userConfig.ui,
    callbacks: userConfig.callbacks,
    analyticsAdapter: resolveAnalyticsAdapter(userConfig),
    consent: userConfig.consent,
    storageKeys: userConfig.storageKeys ?? DEFAULT_STORAGE_KEYS,
    categoryUrl: userConfig.categoryUrl,
    connectionTimeout: userConfig.connectionTimeout,
    currentPage: userConfig.currentPage,
    priceOverrides: userConfig.priceOverrides
  };
}
function buildPlatformAdapter(userConfig) {
  const { platform, recognised } = readPlatform(userConfig.platform);
  if (!recognised) {
    log.warn(
      `Unrecognised platform "${String(userConfig.platform)}"; using the BigCommerce adapter. Known platforms: ${knownPlatformNames()}.`
    );
  }
  return platform === "bigcommerce" ? buildBigCommerceAdapter(userConfig) : buildGenericAdapter(userConfig, platform);
}
function buildBigCommerceAdapter(userConfig) {
  return createBigCommerceAdapter({
    apiBaseUrl: getApiBaseUrl(userConfig.apiBaseUrl),
    websiteId: userConfig.websiteId,
    // The SKU productSkuSelector found, too: the selector already decides whether product fit runs.
    productSku: resolveProductSku(userConfig),
    productHydrationEndpoint: userConfig.productHydrationEndpoint,
    categoryHydrationEndpoint: userConfig.categoryHydrationEndpoint
  });
}
function buildGenericAdapter(userConfig, platform) {
  const productSku = resolveProductSku(userConfig) ?? null;
  const source = genericHydrationSource(userConfig);
  return createPlatformAdapter({
    getPlatformName: () => platform,
    isInitialized: () => true,
    getProductSku: () => productSku,
    getHydrationSource: () => source,
    // No platform search page is known for these stores, so nothing navigates to one.
    getSearchPage: () => null
  });
}
function genericHydrationSource(userConfig) {
  return {
    products: userConfig.productHydrationEndpoint || null,
    categories: null,
    bigCommerceStorefront: false
  };
}
export {
  GuideErrorState as $,
  buildBCHydrationConfig as A,
  fetchProductUrlsBySkus as B,
  guideMarkUrl as C,
  OmniguideProvider as D,
  buildConfig as E,
  FlagBadges as F,
  buildPlatformAdapter as G,
  useAnnounce as H,
  CategoryProductCard as I,
  fitmentChosenValues as J,
  fitmentChoiceLine as K,
  FitmentChoiceLine as L,
  CheckIcon$2 as M,
  splitComplianceNote as N,
  OverriddenPrice as O,
  Price as P,
  QuestionnaireTeaser as Q,
  ReviewInsightsToggle as R,
  StruckPrice as S,
  parseMarkdownToHtml as T,
  GuideAvatar as U,
  AnswerChips as V,
  answerChips as W,
  XIcon as X,
  CollapseIcon as Y,
  StartOverIcon as Z,
  DiscoveryFeedbackWidget as _,
  useStoreCurrency as a,
  ExpandIcon as a0,
  useDiscoveryAnswerStorage as a1,
  useStatusMessage as a2,
  useHeldGear as a3,
  shopperError as a4,
  useQuestionsFetch as a5,
  hydrateAlternativeProduct as a6,
  hydrateCurrentProduct as a7,
  useFocusHandoff as a8,
  useHeldQuestion as a9,
  GuideSkeleton as aa,
  GearChips as ab,
  DiscoveryQuestionnaire as ac,
  GuideAskPanel as ad,
  hydrateProducts as ae,
  useCategoryWebSocket as af,
  purify as ag,
  CategoryResultsPanel as ah,
  _buildAdapterPayload as ai,
  PriceRange as aj,
  usePriceOverride as b,
  cardFits as c,
  discountPercent as d,
  ProductTag as e,
  fitLabel as f,
  FitBadge as g,
  ReviewInsightsPanel as h,
  buildPageUrl as i,
  isValidNavigationUrl as j,
  useComponent as k,
  localizedTagValue as l,
  SearchChatPanel as m,
  useChatNavigation as n,
  SearchPrivacySettings as o,
  SearchChatInput as p,
  useOmniguideContext as q,
  renderableFlags as r,
  safeNavigate as s,
  useLocalizedList as t,
  useT as u,
  useAnalyticsTracking as v,
  withChip as w,
  useFeedbackWidget as x,
  useBCSearchChat as y,
  useUserConsent as z
};
