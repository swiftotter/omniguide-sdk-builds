import { a as setSessionId, a4 as clearSessionId, n as normalizeSessionResponse, R as RestSessionResponseSchema, a5 as SdkParseError, b as getCurrentPage } from "./shared-yaCun8cj.js";
import { a6, a7, a8, a9, B, aa, ab, Z, ac, ad, ae, af, ag, ah, ai, aj, ak, al, am, N, an, ao, ap, aq, ar, as, at, au, av, aw, ax, ay, a0, az, aA, aB, aC, aD, T, V, aE, P, aF, aG, Y, aH, y, D, aI, aJ, aK, aL, aM, G, x, X, aN, aO, O, e, F, aP, l, W, p, k, U, Q, a1, a2, aQ, z, aR, I, aS, aT, u, aU, aV, aW, g, H, $, aX, o, i, aY, h, aZ, a_, a$, b0, b1, S, b2, b3, b4, b5, m, b6, j, b7, L, K, b8, J, v, b9, ba, E, M, bb, bc, bd, _, A, r, s, be, f, bf, c, a3, d, bg, w, bh, bi, t, q, C, bj, bk, bl, bm } from "./shared-yaCun8cj.js";
import { P as P2 } from "./shared-CARDaIAN.js";
import { D as DEFAULT_STORAGE_KEYS, A as API_ENDPOINTS, n as nativeFetch, g as getStatedLocale, s as setRecognizedLocale, H as recognizedLocaleKey } from "./shared-DlDvJU4R.js";
import { I as I2, b, J as J2, E as E2, F as F2, K as K2, L as L2, M as M2, O as O2, P as P3, N as N2, R, Q as Q2, S as S2, T as T2, U as U2, W as W2, _ as _2, V as V2, X as X2, v as v2, Y as Y2, B as B2, p as p2, y as y2, c as c2, Z as Z2, e as e2, $ as $2, f as f2, a0 as a02, G as G2, a1 as a12, a2 as a22, i as i2, a3 as a32, d as d2, m as m2, a4, a5, a6 as a62, a7 as a72, a8 as a82, r as r2, a9 as a92, aa as aa2, a, o as o2, l as l2, ab as ab2, ac as ac2, ad as ad2, ae as ae2, z as z2, af as af2, C as C2, ag as ag2, ah as ah2, k as k2, ai as ai2, aj as aj2, q as q2, x as x2, u as u2, ak as ak2, h as h2, j as j2, al as al2, t as t2, w as w2, am as am2 } from "./shared-DlDvJU4R.js";
import { p as p3, r as r3 } from "./shared-JLWsG8VJ.js";
import { C as C3, l as l3 } from "./shared-DZM9QoU8.js";
import { c as c3 } from "./shared-B0Wys8JJ.js";
import { C as C4, a as a10, b as b10, c as c4, d as d3, e as e3, f as f3, g as g2, h as h3, i as i3, j as j3, k as k3 } from "./shared-blFxUue0.js";
import { F as F3, P as P4, a as a11, b as b11, c as c5, d as d4, e as e4, f as f4, g as g3, h as h4, i as i4, j as j4, k as k4, n, r as r4 } from "./shared-BNcZaf32.js";
import { e as e5 } from "./shared-THrOGoKH.js";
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
  a6 as APIError,
  a7 as APITimeoutError,
  API_ENDPOINTS,
  I2 as API_URLS,
  a8 as AnswerOptionSchema,
  b as AnsweredIntentsStorage,
  a9 as ApiClient,
  B as BIGCOMMERCE_HYDRATION_SOURCE,
  aa as BaseWebSocket,
  J2 as CONTEXT_TOKEN_HEADER,
  C4 as CarouselAnchorSchema,
  a10 as CarouselEventBatchSchema,
  b10 as CarouselEventItemSchema,
  c4 as CarouselEventSchema,
  d3 as CarouselNarrativeSchema,
  e3 as CarouselNotAvailableSchema,
  f3 as CarouselPriceSchema,
  g2 as CarouselResponseSchema,
  h3 as CarouselSlotPinSchema,
  i3 as CarouselSlotProductSchema,
  j3 as CarouselSlotSchema,
  k3 as CarouselSlotScoringSchema,
  ab as CategorySchema,
  C3 as CategoryWebSocket,
  Z as ChatStream,
  ac as ChatWebSocket,
  ad as ConfigurationError,
  ae as ConnectionTimeoutError,
  af as ConsentService,
  ag as ConversationIdMessageSchema,
  DEFAULT_STORAGE_KEYS,
  ah as DiscoveryQuestionMessageSchema,
  E2 as ERROR_MESSAGES,
  ai as ErrorMessageSchema,
  aj as EventService,
  F2 as FLOW_STATES,
  F3 as FacetsValuesResponseSchema,
  ak as FeedbackAPI,
  al as FitEvaluationMessageSchema,
  K2 as LATENCY,
  L2 as LocalStorageAdapter,
  am as MaxReconnectsError,
  M2 as MemoryStorageAdapter,
  N as NullPlatformAdapter,
  O2 as OPT_IN_LOCALES,
  an as OmniguideError,
  P4 as PLPBrandSchema,
  a11 as PLPBulkPricingTierSchema,
  b11 as PLPCategorySchema,
  c5 as PLPFacetSchema,
  d4 as PLPFacetValueSchema,
  e4 as PLPFlagSchema,
  f4 as PLPPaginationSchema,
  g3 as PLPProductSchema,
  h4 as PLPRatingSchema,
  i4 as PLPResponseSchema,
  j4 as PLPReviewsSchema,
  k4 as PLPVariantImageSchema,
  P3 as PRICES_REQUESTED_EVENT,
  N2 as PRICES_RESOLVED_EVENT,
  ao as PingMessageSchema,
  ap as PlatformNotInitializedError,
  P2 as ProductGuideStream,
  aq as ProductSchema,
  ar as QuestionMessageSchema,
  as as RANKING_DEBUG_PARAM,
  R as RECOGNIZED_LOCALE_STORAGE_KEY,
  at as RECOMMENDATIONS_EVENT,
  Q2 as RECONNECTION,
  au as ResponseTimer,
  av as RestDiscoveryAnswerSchema,
  aw as RestDiscoveryQuestionSchema,
  ax as RestFeedbackResponseSchema,
  ay as RestQuestionsResponseSchema,
  RestSessionResponseSchema,
  a0 as SDK_ORIGIN_MARKER,
  S2 as SHIPPED_LOCALES,
  SdkParseError,
  az as SessionIdMessageSchema,
  SessionService,
  T2 as SessionStorage,
  aA as SourcesMessageSchema,
  aB as StorageError,
  aC as StreamChunkSchema,
  U2 as TIMEOUTS,
  aD as TYPEAHEAD_ENDPOINT,
  T as TYPEAHEAD_MAX_FILTERS,
  V as TYPEAHEAD_MIN_QUERY_LENGTH,
  aE as TYPEAHEAD_NEW_ARRIVALS_ENDPOINT,
  P as TYPEAHEAD_SECTION_ORDER,
  W2 as WS_ENDPOINTS,
  aF as WebSocketError,
  aG as WebSocketMessageSchema,
  _2 as __resetContextTokenForTests,
  V2 as __resetPriceOverridesForTests,
  X2 as _resetAnalyticsAdapterHealth,
  Y as answerChoiceFrom,
  v2 as applyUiI18n,
  aH as asErrorLike,
  Y2 as availableLocales,
  y as bigCommerceSearchPage,
  D as capturePageContext,
  B2 as checkAnalyticsAdapter,
  aI as cleanText,
  p2 as clearPreviewApiUrl,
  aJ as clearRegistrySession,
  clearSessionId as clearRegistrySessionId,
  y2 as configurePriceOverrides,
  aK as createAPIWithRetry,
  aL as createConsentService,
  c3 as createEventQueue,
  aM as createEventService,
  G as createFeedbackAPI,
  x as createPlatformAdapter,
  X as createResponseTimer,
  c2 as createScopedLogger,
  createSessionService,
  Z2 as currencyMinorUnits,
  aN as deMessages,
  aO as dedupeByUrl,
  O as displayPriceRange,
  e2 as dropsCents,
  e as emitRecommendations,
  e5 as enMessages,
  $2 as enablePreview,
  F as ensurePageEventService,
  aP as esMessages,
  l as existingSessionId,
  W as extractSkusFromMarkdown,
  p as fetchCategoryQuestions,
  k as fetchProductQuestions,
  U as fetchTypeaheadNewArrivals,
  Q as fetchTypeaheadSearch,
  a1 as filterEmptyContent,
  a2 as filterRedundantContent,
  aQ as formatMessage,
  f2 as formatPrice,
  z as formatPriceParts,
  aR as frMessages,
  a02 as getAnalyticsAdapterHealth,
  G2 as getApiBaseUrl,
  I as getConsentService,
  aS as getConsentState,
  a12 as getContextToken,
  getCurrentPage,
  aT as getEventService,
  a22 as getExperimentArm,
  u as getFeatureStatus,
  i2 as getI18nSnapshot,
  aU as getLastRecommendations,
  a32 as getLocale,
  aV as getPageContext,
  aW as getPlatformAdapter,
  d2 as getPreviewApiUrl,
  m2 as getPriceState,
  g as getRegistryConversationId,
  H as getRegistrySessionId,
  $ as getRegistrySessionStart,
  getStatedLocale,
  aX as getWebSocketBaseUrl,
  o as heldGear,
  a4 as initPreviewFromQueryParam,
  i as inlineTypeName,
  aY as isAbortError,
  a5 as isContextTokenEnabled,
  h as isCurrentPage,
  aZ as isDataLayerBridgeEnabled,
  a_ as isDiscoveryQuestion,
  a62 as isDiscoveryQuestionId,
  a$ as isErrorMessage,
  a72 as isLanguageTag,
  a82 as isLocalhost,
  b0 as isOmniguideError,
  b1 as isPingMessage,
  r2 as isPreviewMode,
  S as isRankingDebug,
  b2 as isSafeNavigationUrl,
  b3 as isSessionIdMessage,
  b4 as isSourcesMessage,
  b5 as isStreamChunk,
  a92 as isWholeAmount,
  aa2 as legacyOverrides,
  a as localeMemory,
  o2 as localizedList,
  l3 as lockPageScroll,
  l2 as logger,
  m as markdownOf,
  ab2 as matchLocale,
  n as narrowFacetValue,
  nativeFetch,
  b6 as normalizeFeedbackResponse,
  j as normalizeQuestions,
  b7 as normalizeRecommendedProduct,
  L as normalizeRecommendedProducts,
  normalizeSessionResponse,
  ac2 as normalizeTag,
  K as notifyFactsCleared,
  b8 as numericCount,
  J as onFactsCleared,
  v as onFeatureStatusChange,
  b9 as onRecommendations,
  ba as parseAndValidateMessage,
  p3 as placeElement,
  E as platformRegistry,
  ad2 as primarySubtag,
  ae2 as publishI18n,
  z2 as publishPriceOverrides,
  M as quotesRange,
  recognizedLocaleKey,
  af2 as refreshPrices,
  bb as registerConsentService,
  bc as registerEventService,
  C2 as reportAnalyticsAdapterThrew,
  bd as requirePlatformAdapter,
  ag2 as resetI18n,
  r3 as resolveContainer,
  _ as resolveHydrationSource,
  ah2 as resolveLocale,
  A as resolvePriceFormat,
  r4 as resolveProductRating,
  r as resolveSearchPage,
  s as safeHref,
  be as safeJsonParse,
  f as sanitizeUrl,
  k2 as savePercent,
  bf as setCurrentPageOverride,
  ai2 as setExperimentArm,
  c as setFeatureStatus,
  aj2 as setI18n,
  setRecognizedLocale,
  a3 as setRegistryConversationId,
  setSessionId as setRegistrySessionId,
  d as setRegistrySessionStart,
  q2 as setWholePrices,
  bg as shortenText,
  w as shownSku,
  x2 as stagePriceOverrides,
  u2 as stageUiI18n,
  ak2 as startContextToken,
  bh as startDataLayerBridge,
  h2 as subscribeI18n,
  j2 as subscribePriceOverrides,
  al2 as toDiscoveryId,
  t2 as toPriceNumber,
  bi as trackEvent,
  t as transformSummary,
  q as translate,
  C as translateWithProp,
  bj as updateEventContext,
  bk as validateMessage,
  bl as validateWebSocketMessage,
  w2 as watchPrice,
  am2 as withContextToken,
  bm as wrapError
};
