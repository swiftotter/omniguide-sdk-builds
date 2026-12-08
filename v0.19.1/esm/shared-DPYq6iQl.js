import { a as setSessionId, a0 as clearSessionId, n as normalizeSessionResponse, R as RestSessionResponseSchema, a1 as SdkParseError, b as getCurrentPage } from "./shared-UtrCGi3k.js";
import { a2, a3, a4, a5, B, a6, a7, S, a8, a9, aa, ab, ac, ad, ae, af, ag, ah, ai, N, aj, ak, al, am, an, ao, ap, aq, ar, as, at, Y, au, av, aw, ax, ay, T, M, az, I, aA, aB, Q, aC, v, z, aD, aE, aF, aG, aH, D, u, P, aI, aJ, H, C, aK, j, O, o, h, L, J, Z, _, aL, w, aM, F, aN, aO, p, aP, aQ, g, E, X, aR, k, i, aS, aT, aU, aV, aW, aX, K, aY, aZ, a_, a$, m, b0, f, V, b1, U, q, b2, A, G, b3, b4, b5, W, x, r, s, b6, e, b7, c, $, d, b8, b9, ba, t, l, y, bb, bc, bd, be } from "./shared-UtrCGi3k.js";
import { C as C2, R, e as e2, g as g2, l as l2, a, n, o as o2 } from "./shared-BUth68LU.js";
import { D as DEFAULT_STORAGE_KEYS, A as API_ENDPOINTS, n as nativeFetch, g as getStatedLocale, s as setRecognizedLocale, H as recognizedLocaleKey } from "./shared-CSfzUKb-.js";
import { I as I2, b, J as J2, E as E2, F as F2, K as K2, L as L2, M as M2, O as O2, P as P2, N as N2, R as R2, Q as Q2, S as S2, T as T2, U as U2, W as W2, _ as _2, V as V2, X as X2, v as v2, Y as Y2, B as B2, p as p2, y as y2, c as c2, Z as Z2, e as e3, $ as $2, f as f2, a0, G as G2, a1, a2 as a22, i as i2, a3 as a32, d as d2, m as m2, a4 as a42, a5 as a52, a6 as a62, a7 as a72, a8 as a82, r as r2, a9 as a92, aa as aa2, a as a10, o as o3, l as l3, ab as ab2, ac as ac2, ad as ad2, ae as ae2, z as z2, af as af2, C as C3, ag as ag2, ah as ah2, k as k2, ai as ai2, aj as aj2, q as q2, x as x2, u as u2, ak as ak2, h as h2, j as j2, al as al2, t as t2, w as w2, am as am2 } from "./shared-CSfzUKb-.js";
import { r as r3 } from "./shared-2BGWnT-d.js";
import { c as c3 } from "./shared-BXfhWoFu.js";
import { C as C4, a as a11, b as b10, c as c4, d as d3, e as e4, f as f3, g as g3, h as h3, i as i3, j as j3, k as k3 } from "./shared-obYpIuRo.js";
import { F as F3, P as P3, a as a12, b as b11, c as c5, d as d4, e as e5, f as f4, g as g4, h as h4, i as i4, j as j4, k as k4, n as n2, r as r4 } from "./shared-UbeSMXWq.js";
import { P as P4 } from "./shared-BzyGTtc_.js";
import { e as e6 } from "./shared-DIgFTR_3.js";
function localeMemoryFor(config, storage) {
  const storageKeys = { recognizedLocale: config.recognizedLocaleKey };
  return { storage, key: recognizedLocaleKey({ websiteId: config.websiteId, storageKeys }) };
}
class SessionService {
  constructor(config) {
    this.initializationPromise = null;
    this.apiBaseUrl = config.apiBaseUrl.replace(/\/$/, "");
    this.websiteId = config.websiteId;
    this.storageKey = config.storageKey ?? DEFAULT_STORAGE_KEYS.sessionId;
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
  a2 as APIError,
  a3 as APITimeoutError,
  API_ENDPOINTS,
  I2 as API_URLS,
  a4 as AnswerOptionSchema,
  b as AnsweredIntentsStorage,
  a5 as ApiClient,
  B as BIGCOMMERCE_HYDRATION_SOURCE,
  a6 as BaseWebSocket,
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
  a7 as CategorySchema,
  C2 as CategoryWebSocket,
  S as ChatStream,
  a8 as ChatWebSocket,
  a9 as ConfigurationError,
  aa as ConnectionTimeoutError,
  ab as ConsentService,
  ac as ConversationIdMessageSchema,
  DEFAULT_STORAGE_KEYS,
  ad as DiscoveryQuestionMessageSchema,
  E2 as ERROR_MESSAGES,
  ae as ErrorMessageSchema,
  af as EventService,
  F2 as FLOW_STATES,
  F3 as FacetsValuesResponseSchema,
  ag as FeedbackAPI,
  ah as FitEvaluationMessageSchema,
  K2 as LATENCY,
  L2 as LocalStorageAdapter,
  ai as MaxReconnectsError,
  M2 as MemoryStorageAdapter,
  N as NullPlatformAdapter,
  O2 as OPT_IN_LOCALES,
  aj as OmniguideError,
  P3 as PLPBrandSchema,
  a12 as PLPBulkPricingTierSchema,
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
  ak as PingMessageSchema,
  al as PlatformNotInitializedError,
  am as ProductSchema,
  P4 as ProductWebSocket,
  an as QuestionMessageSchema,
  ao as RANKING_DEBUG_PARAM,
  R2 as RECOGNIZED_LOCALE_STORAGE_KEY,
  R as RECOMMENDATIONS_EVENT,
  Q2 as RECONNECTION,
  ap as ResponseTimer,
  aq as RestDiscoveryAnswerSchema,
  ar as RestDiscoveryQuestionSchema,
  as as RestFeedbackResponseSchema,
  at as RestQuestionsResponseSchema,
  RestSessionResponseSchema,
  Y as SDK_ORIGIN_MARKER,
  S2 as SHIPPED_LOCALES,
  SdkParseError,
  au as SessionIdMessageSchema,
  SessionService,
  T2 as SessionStorage,
  av as SourcesMessageSchema,
  aw as StorageError,
  ax as StreamChunkSchema,
  U2 as TIMEOUTS,
  ay as TYPEAHEAD_ENDPOINT,
  T as TYPEAHEAD_MAX_FILTERS,
  M as TYPEAHEAD_MIN_QUERY_LENGTH,
  az as TYPEAHEAD_NEW_ARRIVALS_ENDPOINT,
  I as TYPEAHEAD_SECTION_ORDER,
  W2 as WS_ENDPOINTS,
  aA as WebSocketError,
  aB as WebSocketMessageSchema,
  _2 as __resetContextTokenForTests,
  V2 as __resetPriceOverridesForTests,
  X2 as _resetAnalyticsAdapterHealth,
  Q as answerChoiceFrom,
  v2 as applyUiI18n,
  aC as asErrorLike,
  Y2 as availableLocales,
  v as bigCommerceSearchPage,
  z as capturePageContext,
  B2 as checkAnalyticsAdapter,
  aD as cleanText,
  p2 as clearPreviewApiUrl,
  aE as clearRegistrySession,
  clearSessionId as clearRegistrySessionId,
  y2 as configurePriceOverrides,
  aF as createAPIWithRetry,
  aG as createConsentService,
  c3 as createEventQueue,
  aH as createEventService,
  D as createFeedbackAPI,
  u as createPlatformAdapter,
  P as createResponseTimer,
  c2 as createScopedLogger,
  createSessionService,
  Z2 as currencyMinorUnits,
  aI as deMessages,
  aJ as dedupeByUrl,
  H as displayPriceRange,
  e3 as dropsCents,
  e2 as emitRecommendations,
  e6 as enMessages,
  $2 as enablePreview,
  C as ensurePageEventService,
  aK as esMessages,
  j as existingSessionId,
  O as extractSkusFromMarkdown,
  o as fetchCategoryQuestions,
  h as fetchProductQuestions,
  L as fetchTypeaheadNewArrivals,
  J as fetchTypeaheadSearch,
  Z as filterEmptyContent,
  _ as filterRedundantContent,
  aL as formatMessage,
  f2 as formatPrice,
  w as formatPriceParts,
  aM as frMessages,
  a0 as getAnalyticsAdapterHealth,
  G2 as getApiBaseUrl,
  F as getConsentService,
  aN as getConsentState,
  a1 as getContextToken,
  getCurrentPage,
  aO as getEventService,
  a22 as getExperimentArm,
  p as getFeatureStatus,
  i2 as getI18nSnapshot,
  g2 as getLastRecommendations,
  a32 as getLocale,
  aP as getPageContext,
  aQ as getPlatformAdapter,
  d2 as getPreviewApiUrl,
  m2 as getPriceState,
  g as getRegistryConversationId,
  E as getRegistrySessionId,
  X as getRegistrySessionStart,
  getStatedLocale,
  aR as getWebSocketBaseUrl,
  k as heldGear,
  a42 as initPreviewFromQueryParam,
  i as inlineTypeName,
  aS as isAbortError,
  a52 as isContextTokenEnabled,
  aT as isDataLayerBridgeEnabled,
  aU as isDiscoveryQuestion,
  a62 as isDiscoveryQuestionId,
  aV as isErrorMessage,
  a72 as isLanguageTag,
  a82 as isLocalhost,
  aW as isOmniguideError,
  aX as isPingMessage,
  r2 as isPreviewMode,
  K as isRankingDebug,
  aY as isSafeNavigationUrl,
  aZ as isSessionIdMessage,
  a_ as isSourcesMessage,
  a$ as isStreamChunk,
  a92 as isWholeAmount,
  aa2 as legacyOverrides,
  a10 as localeMemory,
  o3 as localizedList,
  l2 as lockPageScroll,
  l3 as logger,
  m as markdownOf,
  ab2 as matchLocale,
  n2 as narrowFacetValue,
  nativeFetch,
  b0 as normalizeFeedbackResponse,
  f as normalizeQuestions,
  a as normalizeRecommendedProduct,
  n as normalizeRecommendedProducts,
  normalizeSessionResponse,
  ac2 as normalizeTag,
  V as notifyFactsCleared,
  b1 as numericCount,
  U as onFactsCleared,
  q as onFeatureStatusChange,
  o2 as onRecommendations,
  b2 as parseAndValidateMessage,
  A as platformRegistry,
  ad2 as primarySubtag,
  ae2 as publishI18n,
  z2 as publishPriceOverrides,
  G as quotesRange,
  recognizedLocaleKey,
  af2 as refreshPrices,
  b3 as registerConsentService,
  b4 as registerEventService,
  C3 as reportAnalyticsAdapterThrew,
  b5 as requirePlatformAdapter,
  ag2 as resetI18n,
  r3 as resolveContainer,
  W as resolveHydrationSource,
  ah2 as resolveLocale,
  x as resolvePriceFormat,
  r4 as resolveProductRating,
  r as resolveSearchPage,
  s as safeHref,
  b6 as safeJsonParse,
  e as sanitizeUrl,
  k2 as savePercent,
  b7 as setCurrentPageOverride,
  ai2 as setExperimentArm,
  c as setFeatureStatus,
  aj2 as setI18n,
  setRecognizedLocale,
  $ as setRegistryConversationId,
  setSessionId as setRegistrySessionId,
  d as setRegistrySessionStart,
  q2 as setWholePrices,
  b8 as shortenText,
  x2 as stagePriceOverrides,
  u2 as stageUiI18n,
  ak2 as startContextToken,
  b9 as startDataLayerBridge,
  h2 as subscribeI18n,
  j2 as subscribePriceOverrides,
  al2 as toDiscoveryId,
  t2 as toPriceNumber,
  ba as trackEvent,
  t as transformSummary,
  l as translate,
  y as translateWithProp,
  bb as updateEventContext,
  bc as validateMessage,
  bd as validateWebSocketMessage,
  w2 as watchPrice,
  am2 as withContextToken,
  be as wrapError
};
