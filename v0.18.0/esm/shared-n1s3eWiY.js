import { C, R, e, g, a, n, o } from "./shared-C501z9t4.js";
import { a as setSessionId, Y as clearSessionId, n as normalizeSessionResponse, R as RestSessionResponseSchema, Z as SdkParseError, b as getCurrentPage } from "./shared-BmjRS-xl.js";
import { _, $, a0, a1, B, a2, a3, P, a4, a5, a6, a7, a8, a9, aa, ab, ac, ad, ae, N, af, ag, ah, ai, aj, ak, al, am, an, ao, ap, U, aq, ar, as, at, au, T, K, av, G, aw, ax, ay, u, y, az, aA, aB, aC, aD, C as C2, q, M, aE, aF, F, A, aG, L, l, h, J, H, V, W, aH, v, aI, D, aJ, aK, o as o2, aL, aM, g as g2, j, S, aN, i, aO, aP, aQ, aR, aS, aT, I, aU, aV, aW, aX, m, aY, f, O, p, aZ, z, E, a_, a$, b0, Q, w, r, s, b1, e as e2, b2, c, X, d, b3, b4, b5, t, k, x, b6, b7, b8, b9 } from "./shared-BmjRS-xl.js";
import { A as API_ENDPOINTS, n as nativeFetch, g as getStatedLocale, s as setRecognizedLocale, H as recognizedLocaleKey } from "./shared-CkMdzGdx.js";
import { I as I2, b, J as J2, G as G2, E as E2, F as F2, K as K2, L as L2, M as M2, O as O2, P as P2, N as N2, R as R2, Q as Q2, S as S2, T as T2, U as U2, W as W2, _ as _2, V as V2, X as X2, v as v2, Y, B as B2, p as p2, y as y2, c as c2, Z, e as e3, $ as $2, f as f2, a0 as a02, D as D2, a1 as a12, i as i2, a2 as a22, d as d2, m as m2, a3 as a32, a4 as a42, a5 as a52, a6 as a62, a7 as a72, r as r2, a8 as a82, a9 as a92, a as a10, o as o3, l as l2, aa as aa2, ab as ab2, ac as ac2, ad as ad2, z as z2, ae as ae2, C as C3, af as af2, ag as ag2, k as k2, ah as ah2, q as q2, x as x2, u as u2, ai as ai2, h as h2, j as j2, aj as aj2, t as t2, w as w2, ak as ak2 } from "./shared-CkMdzGdx.js";
import { r as r3 } from "./shared-2BGWnT-d.js";
import { c as c3 } from "./shared-CcCHR7DG.js";
import { C as C4, a as a11, b as b10, c as c4, d as d3, e as e4, f as f3, g as g3, h as h3, i as i3, j as j3, k as k3 } from "./shared-I_EPg3VH.js";
import { F as F3, P as P3, a as a13, b as b11, c as c5, d as d4, e as e5, f as f4, g as g4, h as h4, i as i4, j as j4, k as k4, n as n2, r as r4 } from "./shared-BbrZOzmX.js";
import { P as P4 } from "./shared-B8PXXWf_.js";
import { e as e6 } from "./shared-C8f-TYE3.js";
const DEFAULT_STORAGE_KEY = "omniguideSessionId";
function localeMemoryFor(config, storage) {
  const storageKeys = { recognizedLocale: config.recognizedLocaleKey };
  return { storage, key: recognizedLocaleKey({ websiteId: config.websiteId, storageKeys }) };
}
class SessionService {
  constructor(config) {
    this.initializationPromise = null;
    this.apiBaseUrl = config.apiBaseUrl.replace(/\/$/, "");
    this.websiteId = config.websiteId;
    this.storageKey = config.storageKey ?? DEFAULT_STORAGE_KEY;
    if (config.storage) {
      this.storage = config.storage;
    } else if (typeof localStorage !== "undefined") {
      this.storage = localStorage;
    } else {
      const store = /* @__PURE__ */ new Map();
      this.storage = {
        getItem: (key) => store.get(key) ?? null,
        setItem: (key, value) => {
          store.set(key, value);
        },
        removeItem: (key) => {
          store.delete(key);
        }
      };
    }
    this.localeMemory = localeMemoryFor(config, this.storage);
  }
  /**
   * Get session ID from storage.
   */
  getSessionId() {
    return this.storage.getItem(this.storageKey) || "";
  }
  /**
   * Store session ID.
   */
  storeSessionId(sessionId) {
    this.storage.setItem(this.storageKey, sessionId);
    setSessionId(this.websiteId, sessionId);
  }
  /**
   * Clear the session ID.
   */
  clearSessionId() {
    this.storage.removeItem(this.storageKey);
    clearSessionId(this.websiteId);
  }
  /**
   * Update the session ID with a canonical ID from the server.
   */
  updateSessionId(newSessionId) {
    if (!newSessionId || typeof newSessionId !== "string") {
      return;
    }
    const currentSessionId = this.storage.getItem(this.storageKey);
    if (currentSessionId !== newSessionId) {
      this.storeSessionId(newSessionId);
    }
  }
  /**
   * Create a new session via the Omniguide API.
   * Uses normalize → validate → return pattern.
   *
   * Sends the storefront's stated language (`ui_language`) only here, at
   * creation: a host that switches language mid-session keeps the first
   * page's language until it starts a new session (SOI-3182).
   */
  async createSession() {
    var _a;
    const url = `${this.apiBaseUrl}${API_ENDPOINTS.CONVERSATIONAL_SEARCH_INIT}`;
    const currentPage = getCurrentPage();
    const response = await nativeFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        website_code: this.websiteId,
        session_id: null,
        current_page: currentPage,
        ui_language: getStatedLocale()
      })
    });
    if (!response.ok) {
      throw new Error(`Failed to create session: ${response.status}`);
    }
    const raw = await response.json();
    const normalized = normalizeSessionResponse(raw);
    const validated = RestSessionResponseSchema.safeParse(normalized);
    if (!validated.success) {
      throw new SdkParseError("conversational-search/initialize", validated.error);
    }
    if (!validated.data.sessionId) {
      throw new SdkParseError("conversational-search/initialize", "No sessionId in response");
    }
    this.storeSessionId(validated.data.sessionId);
    setRecognizedLocale(((_a = validated.data.language) == null ? void 0 : _a.recognized) ?? null, this.localeMemory);
    return validated.data.sessionId;
  }
  /**
   * Ensure a session ID is available — get existing or create new.
   * Multiple callers share the same initialization promise (deduplication).
   */
  async ensureSession() {
    const existingSession = this.getSessionId();
    if (existingSession) {
      return existingSession;
    }
    if (this.initializationPromise) {
      return this.initializationPromise;
    }
    this.initializationPromise = this.createSession().finally(() => {
      this.initializationPromise = null;
    });
    return this.initializationPromise;
  }
}
function createSessionService(config) {
  return new SessionService(config);
}
export {
  _ as APIError,
  $ as APITimeoutError,
  API_ENDPOINTS,
  I2 as API_URLS,
  a0 as AnswerOptionSchema,
  b as AnsweredIntentsStorage,
  a1 as ApiClient,
  B as BIGCOMMERCE_HYDRATION_SOURCE,
  a2 as BaseWebSocket,
  J2 as CONTEXT_TOKEN_HEADER,
  C4 as CarouselAnchorSchema,
  a11 as CarouselEventBatchSchema,
  b10 as CarouselEventItemSchema,
  c4 as CarouselEventSchema,
  d3 as CarouselNarrativeSchema,
  e4 as CarouselNotAvailableSchema,
  f3 as CarouselPriceSchema,
  g3 as CarouselResponseSchema,
  h3 as CarouselSlotPinSchema,
  i3 as CarouselSlotProductSchema,
  j3 as CarouselSlotSchema,
  k3 as CarouselSlotScoringSchema,
  a3 as CategorySchema,
  C as CategoryWebSocket,
  P as ChatStream,
  a4 as ChatWebSocket,
  a5 as ConfigurationError,
  a6 as ConnectionTimeoutError,
  a7 as ConsentService,
  a8 as ConversationIdMessageSchema,
  G2 as DEFAULT_STORAGE_KEYS,
  a9 as DiscoveryQuestionMessageSchema,
  E2 as ERROR_MESSAGES,
  aa as ErrorMessageSchema,
  ab as EventService,
  F2 as FLOW_STATES,
  F3 as FacetsValuesResponseSchema,
  ac as FeedbackAPI,
  ad as FitEvaluationMessageSchema,
  K2 as LATENCY,
  L2 as LocalStorageAdapter,
  ae as MaxReconnectsError,
  M2 as MemoryStorageAdapter,
  N as NullPlatformAdapter,
  O2 as OPT_IN_LOCALES,
  af as OmniguideError,
  P3 as PLPBrandSchema,
  a13 as PLPBulkPricingTierSchema,
  b11 as PLPCategorySchema,
  c5 as PLPFacetSchema,
  d4 as PLPFacetValueSchema,
  e5 as PLPFlagSchema,
  f4 as PLPPaginationSchema,
  g4 as PLPProductSchema,
  h4 as PLPRatingSchema,
  i4 as PLPResponseSchema,
  j4 as PLPReviewsSchema,
  k4 as PLPVariantImageSchema,
  P2 as PRICES_REQUESTED_EVENT,
  N2 as PRICES_RESOLVED_EVENT,
  ag as PingMessageSchema,
  ah as PlatformNotInitializedError,
  ai as ProductSchema,
  P4 as ProductWebSocket,
  aj as QuestionMessageSchema,
  ak as RANKING_DEBUG_PARAM,
  R2 as RECOGNIZED_LOCALE_STORAGE_KEY,
  R as RECOMMENDATIONS_EVENT,
  Q2 as RECONNECTION,
  al as ResponseTimer,
  am as RestDiscoveryAnswerSchema,
  an as RestDiscoveryQuestionSchema,
  ao as RestFeedbackResponseSchema,
  ap as RestQuestionsResponseSchema,
  RestSessionResponseSchema,
  U as SDK_ORIGIN_MARKER,
  S2 as SHIPPED_LOCALES,
  SdkParseError,
  aq as SessionIdMessageSchema,
  SessionService,
  T2 as SessionStorage,
  ar as SourcesMessageSchema,
  as as StorageError,
  at as StreamChunkSchema,
  U2 as TIMEOUTS,
  au as TYPEAHEAD_ENDPOINT,
  T as TYPEAHEAD_MAX_FILTERS,
  K as TYPEAHEAD_MIN_QUERY_LENGTH,
  av as TYPEAHEAD_NEW_ARRIVALS_ENDPOINT,
  G as TYPEAHEAD_SECTION_ORDER,
  W2 as WS_ENDPOINTS,
  aw as WebSocketError,
  ax as WebSocketMessageSchema,
  _2 as __resetContextTokenForTests,
  V2 as __resetPriceOverridesForTests,
  X2 as _resetAnalyticsAdapterHealth,
  v2 as applyUiI18n,
  ay as asErrorLike,
  Y as availableLocales,
  u as bigCommerceSearchPage,
  y as capturePageContext,
  B2 as checkAnalyticsAdapter,
  az as cleanText,
  p2 as clearPreviewApiUrl,
  aA as clearRegistrySession,
  clearSessionId as clearRegistrySessionId,
  y2 as configurePriceOverrides,
  aB as createAPIWithRetry,
  aC as createConsentService,
  c3 as createEventQueue,
  aD as createEventService,
  C2 as createFeedbackAPI,
  q as createPlatformAdapter,
  M as createResponseTimer,
  c2 as createScopedLogger,
  createSessionService,
  Z as currencyMinorUnits,
  aE as deMessages,
  aF as dedupeByUrl,
  F as displayPriceRange,
  e3 as dropsCents,
  e as emitRecommendations,
  e6 as enMessages,
  $2 as enablePreview,
  A as ensurePageEventService,
  aG as esMessages,
  L as extractSkusFromMarkdown,
  l as fetchCategoryQuestions,
  h as fetchProductQuestions,
  J as fetchTypeaheadNewArrivals,
  H as fetchTypeaheadSearch,
  V as filterEmptyContent,
  W as filterRedundantContent,
  aH as formatMessage,
  f2 as formatPrice,
  v as formatPriceParts,
  aI as frMessages,
  a02 as getAnalyticsAdapterHealth,
  D2 as getApiBaseUrl,
  D as getConsentService,
  aJ as getConsentState,
  a12 as getContextToken,
  getCurrentPage,
  aK as getEventService,
  o2 as getFeatureStatus,
  i2 as getI18nSnapshot,
  g as getLastRecommendations,
  a22 as getLocale,
  aL as getPageContext,
  aM as getPlatformAdapter,
  d2 as getPreviewApiUrl,
  m2 as getPriceState,
  g2 as getRegistryConversationId,
  j as getRegistrySessionId,
  S as getRegistrySessionStart,
  getStatedLocale,
  aN as getWebSocketBaseUrl,
  a32 as initPreviewFromQueryParam,
  i as inlineTypeName,
  aO as isAbortError,
  a42 as isContextTokenEnabled,
  aP as isDataLayerBridgeEnabled,
  aQ as isDiscoveryQuestion,
  a52 as isDiscoveryQuestionId,
  aR as isErrorMessage,
  a62 as isLanguageTag,
  a72 as isLocalhost,
  aS as isOmniguideError,
  aT as isPingMessage,
  r2 as isPreviewMode,
  I as isRankingDebug,
  aU as isSafeNavigationUrl,
  aV as isSessionIdMessage,
  aW as isSourcesMessage,
  aX as isStreamChunk,
  a82 as isWholeAmount,
  a92 as legacyOverrides,
  a10 as localeMemory,
  o3 as localizedList,
  l2 as logger,
  m as markdownOf,
  aa2 as matchLocale,
  n2 as narrowFacetValue,
  nativeFetch,
  aY as normalizeFeedbackResponse,
  f as normalizeQuestions,
  a as normalizeRecommendedProduct,
  n as normalizeRecommendedProducts,
  normalizeSessionResponse,
  ab2 as normalizeTag,
  O as numericCount,
  p as onFeatureStatusChange,
  o as onRecommendations,
  aZ as parseAndValidateMessage,
  z as platformRegistry,
  ac2 as primarySubtag,
  ad2 as publishI18n,
  z2 as publishPriceOverrides,
  E as quotesRange,
  recognizedLocaleKey,
  ae2 as refreshPrices,
  a_ as registerConsentService,
  a$ as registerEventService,
  C3 as reportAnalyticsAdapterThrew,
  b0 as requirePlatformAdapter,
  af2 as resetI18n,
  r3 as resolveContainer,
  Q as resolveHydrationSource,
  ag2 as resolveLocale,
  w as resolvePriceFormat,
  r4 as resolveProductRating,
  r as resolveSearchPage,
  s as safeHref,
  b1 as safeJsonParse,
  e2 as sanitizeUrl,
  k2 as savePercent,
  b2 as setCurrentPageOverride,
  c as setFeatureStatus,
  ah2 as setI18n,
  setRecognizedLocale,
  X as setRegistryConversationId,
  setSessionId as setRegistrySessionId,
  d as setRegistrySessionStart,
  q2 as setWholePrices,
  b3 as shortenText,
  x2 as stagePriceOverrides,
  u2 as stageUiI18n,
  ai2 as startContextToken,
  b4 as startDataLayerBridge,
  h2 as subscribeI18n,
  j2 as subscribePriceOverrides,
  aj2 as toDiscoveryId,
  t2 as toPriceNumber,
  b5 as trackEvent,
  t as transformSummary,
  k as translate,
  x as translateWithProp,
  b6 as updateEventContext,
  b7 as validateMessage,
  b8 as validateWebSocketMessage,
  w2 as watchPrice,
  ak2 as withContextToken,
  b9 as wrapError
};
