import { C, R, e, g, a, n, o } from "./shared-D0OB4ZZA.js";
import { a as setSessionId, Y as clearSessionId, n as normalizeSessionResponse, R as RestSessionResponseSchema, Z as SdkParseError, b as getCurrentPage } from "./shared-Bz5jiQDZ.js";
import { _, $, a0, a1, B, a2, a3, P, a4, a5, a6, a7, a8, a9, aa, ab, ac, ad, ae, N, af, ag, ah, ai, aj, ak, al, am, an, ao, ap, U, aq, ar, as, at, au, T, K, av, G, aw, ax, ay, u, y, az, aA, aB, aC, aD, C as C2, q, M, aE, F, A, aF, L, k, h, J, H, V, W, aG, v, D, aH, aI, o as o2, aJ, aK, g as g2, j, S, aL, i, aM, aN, aO, aP, aQ, aR, I, aS, aT, aU, aV, m, aW, f, O, p, aX, z, E, aY, aZ, a_, Q, w, r, s, a$, e as e2, b0, c, X, d, b1, b2, b3, t, l, x, b4, b5, b6, b7 } from "./shared-Bz5jiQDZ.js";
import { A as API_ENDPOINTS, n as nativeFetch, s as setRecognizedLocale, G as recognizedLocaleKey } from "./shared-BITFGHVu.js";
import { H as H2, b, I as I2, D as D2, E as E2, F as F2, J as J2, L as L2, M as M2, P as P2, K as K2, R as R2, N as N2, S as S2, O as O2, T as T2, W as W2, _ as _2, Q as Q2, U as U2, u as u2, V as V2, z as z2, o as o3, x as x2, c as c2, X as X2, d as d2, Y, f as f2, Z, C as C3, $ as $2, h as h2, a0 as a02, g as g3, k as k2, a1 as a12, a2 as a22, a3 as a32, a4 as a42, a5 as a52, q as q2, a6 as a62, a7 as a72, a as a10, m as m2, l as l2, a8 as a82, a9 as a92, aa as aa2, ab as ab2, y as y2, ac as ac2, B as B2, ad as ad2, ae as ae2, j as j2, af as af2, p as p2, v as v2, r as r2, ag as ag2, e as e3, i as i2, ah as ah2, t as t2, w as w2, ai as ai2 } from "./shared-BITFGHVu.js";
import { r as r3 } from "./shared-2BGWnT-d.js";
import { c as c3 } from "./shared-CoJwjrgy.js";
import { C as C4, a as a11, b as b8, c as c4, d as d3, e as e4, f as f3, g as g4, h as h3, i as i3, j as j3, k as k3 } from "./shared-LFfbTjJ3.js";
import { F as F3, P as P3, a as a13, b as b9, c as c5, d as d4, e as e5, f as f4, g as g5, h as h4, i as i4, j as j4, k as k4, n as n2, r as r4 } from "./shared-DKrXEAjI.js";
import { P as P4 } from "./shared-B9nMVd72.js";
import { e as e6 } from "./shared-Ge9hlnyu.js";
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
        current_page: currentPage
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
  H2 as API_URLS,
  a0 as AnswerOptionSchema,
  b as AnsweredIntentsStorage,
  a1 as ApiClient,
  B as BIGCOMMERCE_HYDRATION_SOURCE,
  a2 as BaseWebSocket,
  I2 as CONTEXT_TOKEN_HEADER,
  C4 as CarouselAnchorSchema,
  a11 as CarouselEventBatchSchema,
  b8 as CarouselEventItemSchema,
  c4 as CarouselEventSchema,
  d3 as CarouselNarrativeSchema,
  e4 as CarouselNotAvailableSchema,
  f3 as CarouselPriceSchema,
  g4 as CarouselResponseSchema,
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
  D2 as DEFAULT_STORAGE_KEYS,
  a9 as DiscoveryQuestionMessageSchema,
  E2 as ERROR_MESSAGES,
  aa as ErrorMessageSchema,
  ab as EventService,
  F2 as FLOW_STATES,
  F3 as FacetsValuesResponseSchema,
  ac as FeedbackAPI,
  ad as FitEvaluationMessageSchema,
  J2 as LATENCY,
  L2 as LocalStorageAdapter,
  ae as MaxReconnectsError,
  M2 as MemoryStorageAdapter,
  N as NullPlatformAdapter,
  af as OmniguideError,
  P3 as PLPBrandSchema,
  a13 as PLPBulkPricingTierSchema,
  b9 as PLPCategorySchema,
  c5 as PLPFacetSchema,
  d4 as PLPFacetValueSchema,
  e5 as PLPFlagSchema,
  f4 as PLPPaginationSchema,
  g5 as PLPProductSchema,
  h4 as PLPRatingSchema,
  i4 as PLPResponseSchema,
  j4 as PLPReviewsSchema,
  k4 as PLPVariantImageSchema,
  P2 as PRICES_REQUESTED_EVENT,
  K2 as PRICES_RESOLVED_EVENT,
  ag as PingMessageSchema,
  ah as PlatformNotInitializedError,
  ai as ProductSchema,
  P4 as ProductWebSocket,
  aj as QuestionMessageSchema,
  ak as RANKING_DEBUG_PARAM,
  R2 as RECOGNIZED_LOCALE_STORAGE_KEY,
  R as RECOMMENDATIONS_EVENT,
  N2 as RECONNECTION,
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
  O2 as SessionStorage,
  ar as SourcesMessageSchema,
  as as StorageError,
  at as StreamChunkSchema,
  T2 as TIMEOUTS,
  au as TYPEAHEAD_ENDPOINT,
  T as TYPEAHEAD_MAX_FILTERS,
  K as TYPEAHEAD_MIN_QUERY_LENGTH,
  av as TYPEAHEAD_NEW_ARRIVALS_ENDPOINT,
  G as TYPEAHEAD_SECTION_ORDER,
  W2 as WS_ENDPOINTS,
  aw as WebSocketError,
  ax as WebSocketMessageSchema,
  _2 as __resetContextTokenForTests,
  Q2 as __resetPriceOverridesForTests,
  U2 as _resetAnalyticsAdapterHealth,
  u2 as applyUiI18n,
  ay as asErrorLike,
  V2 as availableLocales,
  u as bigCommerceSearchPage,
  y as capturePageContext,
  z2 as checkAnalyticsAdapter,
  az as cleanText,
  o3 as clearPreviewApiUrl,
  aA as clearRegistrySession,
  clearSessionId as clearRegistrySessionId,
  x2 as configurePriceOverrides,
  aB as createAPIWithRetry,
  aC as createConsentService,
  c3 as createEventQueue,
  aD as createEventService,
  C2 as createFeedbackAPI,
  q as createPlatformAdapter,
  M as createResponseTimer,
  c2 as createScopedLogger,
  createSessionService,
  X2 as currencyMinorUnits,
  aE as dedupeByUrl,
  F as displayPriceRange,
  d2 as dropsCents,
  e as emitRecommendations,
  e6 as enMessages,
  Y as enablePreview,
  A as ensurePageEventService,
  aF as esMessages,
  L as extractSkusFromMarkdown,
  k as fetchCategoryQuestions,
  h as fetchProductQuestions,
  J as fetchTypeaheadNewArrivals,
  H as fetchTypeaheadSearch,
  V as filterEmptyContent,
  W as filterRedundantContent,
  aG as formatMessage,
  f2 as formatPrice,
  v as formatPriceParts,
  Z as getAnalyticsAdapterHealth,
  C3 as getApiBaseUrl,
  D as getConsentService,
  aH as getConsentState,
  $2 as getContextToken,
  getCurrentPage,
  aI as getEventService,
  o2 as getFeatureStatus,
  h2 as getI18nSnapshot,
  g as getLastRecommendations,
  a02 as getLocale,
  aJ as getPageContext,
  aK as getPlatformAdapter,
  g3 as getPreviewApiUrl,
  k2 as getPriceState,
  g2 as getRegistryConversationId,
  j as getRegistrySessionId,
  S as getRegistrySessionStart,
  aL as getWebSocketBaseUrl,
  a12 as initPreviewFromQueryParam,
  i as inlineTypeName,
  aM as isAbortError,
  a22 as isContextTokenEnabled,
  aN as isDataLayerBridgeEnabled,
  aO as isDiscoveryQuestion,
  a32 as isDiscoveryQuestionId,
  aP as isErrorMessage,
  a42 as isLanguageTag,
  a52 as isLocalhost,
  aQ as isOmniguideError,
  aR as isPingMessage,
  q2 as isPreviewMode,
  I as isRankingDebug,
  aS as isSafeNavigationUrl,
  aT as isSessionIdMessage,
  aU as isSourcesMessage,
  aV as isStreamChunk,
  a62 as isWholeAmount,
  a72 as legacyOverrides,
  a10 as localeMemory,
  m2 as localizedList,
  l2 as logger,
  m as markdownOf,
  a82 as matchLocale,
  n2 as narrowFacetValue,
  nativeFetch,
  aW as normalizeFeedbackResponse,
  f as normalizeQuestions,
  a as normalizeRecommendedProduct,
  n as normalizeRecommendedProducts,
  normalizeSessionResponse,
  a92 as normalizeTag,
  O as numericCount,
  p as onFeatureStatusChange,
  o as onRecommendations,
  aX as parseAndValidateMessage,
  z as platformRegistry,
  aa2 as primarySubtag,
  ab2 as publishI18n,
  y2 as publishPriceOverrides,
  E as quotesRange,
  recognizedLocaleKey,
  ac2 as refreshPrices,
  aY as registerConsentService,
  aZ as registerEventService,
  B2 as reportAnalyticsAdapterThrew,
  a_ as requirePlatformAdapter,
  ad2 as resetI18n,
  r3 as resolveContainer,
  Q as resolveHydrationSource,
  ae2 as resolveLocale,
  w as resolvePriceFormat,
  r4 as resolveProductRating,
  r as resolveSearchPage,
  s as safeHref,
  a$ as safeJsonParse,
  e2 as sanitizeUrl,
  j2 as savePercent,
  b0 as setCurrentPageOverride,
  c as setFeatureStatus,
  af2 as setI18n,
  setRecognizedLocale,
  X as setRegistryConversationId,
  setSessionId as setRegistrySessionId,
  d as setRegistrySessionStart,
  p2 as setWholePrices,
  b1 as shortenText,
  v2 as stagePriceOverrides,
  r2 as stageUiI18n,
  ag2 as startContextToken,
  b2 as startDataLayerBridge,
  e3 as subscribeI18n,
  i2 as subscribePriceOverrides,
  ah2 as toDiscoveryId,
  t2 as toPriceNumber,
  b3 as trackEvent,
  t as transformSummary,
  l as translate,
  x as translateWithProp,
  b4 as updateEventContext,
  b5 as validateMessage,
  b6 as validateWebSocketMessage,
  w2 as watchPrice,
  ai2 as withContextToken,
  b7 as wrapError
};
