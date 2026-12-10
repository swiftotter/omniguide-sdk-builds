import { s as setSessionId, _ as clearSessionId, n as normalizeSessionResponse, R as RestSessionResponseSchema, $ as SdkParseError } from "./shared-DJuHxEEu.js";
import { a0, a1, a2, a3, B, a4, a5, U, a6, a7, a8, a9, aa, ab, ac, ad, ae, af, ag, N, ah, ai, aj, ak, al, am, an, ao, ap, aq, ar, as, at, au, av, aw, ax, T, O, ay, J, az, aA, S, aB, u, y, aC, aD, aE, aF, aG, C, q, Q, aH, aI, I, e, A, aJ, d, P, j, f, M, K, X, Y, aK, v, aL, l, aM, aN, aO, g, D, W, aP, h, i, aQ, aR, aS, aT, aU, L, aV, aW, aX, m, aY, c, aZ, G, F, a_, E, o, a$, b0, z, H, b1, V, w, r, b2, a, Z, b, b3, p, t, k, x, b4, b5, b6 } from "./shared-DJuHxEEu.js";
import { P as P2 } from "./shared-YZMxh2vs.js";
import { D as DEFAULT_STORAGE_KEYS, A as API_ENDPOINTS, a as getCurrentPage, n as nativeFetch, g as getStatedLocale, s as setRecognizedLocale, U as recognizedLocaleKey } from "./shared-5diNkFZl.js";
import { V as V2, d as d2, W as W2, Q as Q2, F as F2, X as X2, L as L2, Y as Y2, Z as Z2, _, $, a0 as a02, a1 as a12, a2 as a22, a3 as a32, a4 as a42, a5 as a52, a6 as a62, a7 as a72, a8 as a82, P as P3, K as K2, a9 as a92, j as j2, E as E2, N as N2, c as c2, aa as aa2, f as f2, t as t2, ab as ab2, ac as ac2, q as q2, ad as ad2, R, ae as ae2, e as e2, af as af2, v as v2, ag as ag2, o as o2, B as B2, ah as ah2, k as k2, ai as ai2, i as i2, aj as aj2, ak as ak2, al as al2, I as I2, am as am2, an as an2, b as b7, C as C2, l as l2, ao as ao2, ap as ap2, aq as aq2, p as p2, ar as ar2, as as as2, O as O2, at as at2, m as m2, au as au2, r as r2, av as av2, z as z2, aw as aw2, H as H2, ax as ax2, ay as ay2, G as G2, M as M2, J as J2, az as az2, h as h2, aA as aA2, u as u2, x as x2, aB as aB2, w as w2, y as y2, aC as aC2 } from "./shared-5diNkFZl.js";
import { C as C3, l as l3 } from "./shared-CN7fMSNo.js";
import { S as S2, c as c3, g as g2, b as b8, d as d3, i as i3, e as e3, f as f3, p as p3, r as r3, h as h3, s, a as a10, j as j3, t as t3, u as u3 } from "./shared-Db4RMoxB.js";
import { c as c4 } from "./shared-B4-wwZ80.js";
import { C as C4, a as a11, b as b9, c as c5, d as d4, e as e4, f as f4, g as g3, h as h4, i as i4, j as j4, k as k3 } from "./shared-D4_Ix0x4.js";
import { F as F3, P as P4, a as a13, b as b10, c as c6, d as d5, e as e5, f as f5, g as g4, h as h5, i as i5, j as j5, k as k4, n, r as r4 } from "./shared-BxEVEQSJ.js";
import { e as e6 } from "./shared-D3SoCkhe.js";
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
  a0 as APIError,
  a1 as APITimeoutError,
  API_ENDPOINTS,
  V2 as API_URLS,
  a2 as AnswerOptionSchema,
  d2 as AnsweredIntentsStorage,
  a3 as ApiClient,
  B as BIGCOMMERCE_HYDRATION_SOURCE,
  a4 as BaseWebSocket,
  W2 as CONTEXT_TOKEN_HEADER,
  C4 as CarouselAnchorSchema,
  a11 as CarouselEventBatchSchema,
  b9 as CarouselEventItemSchema,
  c5 as CarouselEventSchema,
  d4 as CarouselNarrativeSchema,
  e4 as CarouselNotAvailableSchema,
  f4 as CarouselPriceSchema,
  g3 as CarouselResponseSchema,
  h4 as CarouselSlotPinSchema,
  i4 as CarouselSlotProductSchema,
  j4 as CarouselSlotSchema,
  k3 as CarouselSlotScoringSchema,
  a5 as CategorySchema,
  C3 as CategoryWebSocket,
  U as ChatStream,
  a6 as ChatWebSocket,
  a7 as ConfigurationError,
  a8 as ConnectionTimeoutError,
  a9 as ConsentService,
  aa as ConversationIdMessageSchema,
  DEFAULT_STORAGE_KEYS,
  ab as DiscoveryQuestionMessageSchema,
  Q2 as ERROR_MESSAGES,
  ac as ErrorMessageSchema,
  ad as EventService,
  F2 as FLOW_STATES,
  F3 as FacetsValuesResponseSchema,
  ae as FeedbackAPI,
  af as FitEvaluationMessageSchema,
  X2 as LATENCY,
  L2 as LocalStorageAdapter,
  ag as MaxReconnectsError,
  Y2 as MemoryStorageAdapter,
  N as NullPlatformAdapter,
  Z2 as OPT_IN_LOCALES,
  ah as OmniguideError,
  P4 as PLPBrandSchema,
  a13 as PLPBulkPricingTierSchema,
  b10 as PLPCategorySchema,
  c6 as PLPFacetSchema,
  d5 as PLPFacetValueSchema,
  e5 as PLPFlagSchema,
  f5 as PLPPaginationSchema,
  g4 as PLPProductSchema,
  h5 as PLPRatingSchema,
  i5 as PLPResponseSchema,
  j5 as PLPReviewsSchema,
  k4 as PLPVariantImageSchema,
  _ as PRICES_REQUESTED_EVENT,
  $ as PRICES_RESOLVED_EVENT,
  ai as PingMessageSchema,
  aj as PlatformNotInitializedError,
  P2 as ProductGuideStream,
  ak as ProductSchema,
  al as QuestionMessageSchema,
  am as RANKING_DEBUG_PARAM,
  a02 as RECOGNIZED_LOCALE_STORAGE_KEY,
  an as RECOMMENDATIONS_EVENT,
  a12 as RECONNECTION,
  ao as ResponseTimer,
  ap as RestDiscoveryAnswerSchema,
  aq as RestDiscoveryQuestionSchema,
  ar as RestFeedbackResponseSchema,
  as as RestQuestionsResponseSchema,
  RestSessionResponseSchema,
  S2 as SDK_ORIGIN_MARKER,
  a22 as SHIPPED_LOCALES,
  SdkParseError,
  at as SessionIdMessageSchema,
  SessionService,
  a32 as SessionStorage,
  au as SourcesMessageSchema,
  av as StorageError,
  aw as StreamChunkSchema,
  a42 as TIMEOUTS,
  ax as TYPEAHEAD_ENDPOINT,
  T as TYPEAHEAD_MAX_FILTERS,
  O as TYPEAHEAD_MIN_QUERY_LENGTH,
  ay as TYPEAHEAD_NEW_ARRIVALS_ENDPOINT,
  J as TYPEAHEAD_SECTION_ORDER,
  a52 as WS_ENDPOINTS,
  az as WebSocketError,
  aA as WebSocketMessageSchema,
  a62 as __resetContextTokenForTests,
  a72 as __resetPriceOverridesForTests,
  a82 as _resetAnalyticsAdapterHealth,
  P3 as addPageUrlSuffix,
  S as answerChoiceFrom,
  K2 as applyUiI18n,
  aB as asErrorLike,
  a92 as availableLocales,
  u as bigCommerceSearchPage,
  y as capturePageContext,
  j2 as checkAnalyticsAdapter,
  aC as cleanText,
  E2 as clearPreviewApiUrl,
  aD as clearRegistrySession,
  clearSessionId as clearRegistrySessionId,
  N2 as configurePriceOverrides,
  aE as createAPIWithRetry,
  aF as createConsentService,
  c4 as createEventQueue,
  aG as createEventService,
  C as createFeedbackAPI,
  q as createPlatformAdapter,
  c3 as createPurchaseLedger,
  Q as createResponseTimer,
  c2 as createScopedLogger,
  createSessionService,
  aa2 as currencyMinorUnits,
  aH as deMessages,
  aI as dedupeByUrl,
  f2 as describeMountTargets,
  I as displayPriceRange,
  t2 as dropsCents,
  e as emitRecommendations,
  e6 as enMessages,
  ab2 as enablePreview,
  A as ensurePageEventService,
  aJ as esMessages,
  d as existingSessionId,
  P as extractSkusFromMarkdown,
  j as fetchCategoryQuestions,
  f as fetchProductQuestions,
  M as fetchTypeaheadNewArrivals,
  K as fetchTypeaheadSearch,
  X as filterEmptyContent,
  Y as filterRedundantContent,
  ac2 as findMountTarget,
  aK as formatMessage,
  q2 as formatPrice,
  v as formatPriceParts,
  aL as frMessages,
  ad2 as getAnalyticsAdapterHealth,
  R as getApiBaseUrl,
  g2 as getConsentService,
  b8 as getConsentState,
  ae2 as getContextToken,
  getCurrentPage,
  e2 as getCurrentPath,
  d3 as getEventService,
  af2 as getExperimentArm,
  l as getFeatureStatus,
  v2 as getI18nSnapshot,
  aM as getLastRecommendations,
  ag2 as getLocale,
  aN as getPageContext,
  aO as getPlatformAdapter,
  o2 as getPreviewApiUrl,
  B2 as getPriceState,
  g as getRegistryConversationId,
  D as getRegistrySessionId,
  W as getRegistrySessionStart,
  getStatedLocale,
  aP as getWebSocketBaseUrl,
  h as heldGear,
  ah2 as initPreviewFromQueryParam,
  i as inlineTypeName,
  aQ as isAbortError,
  k2 as isAnalyticsAdapterReady,
  ai2 as isContextTokenEnabled,
  i2 as isCurrentPage,
  i3 as isDataLayerBridgeEnabled,
  aR as isDiscoveryQuestion,
  aj2 as isDiscoveryQuestionId,
  aS as isErrorMessage,
  ak2 as isLanguageTag,
  al2 as isLocalhost,
  aT as isOmniguideError,
  aU as isPingMessage,
  I2 as isPreviewMode,
  e3 as isPurchaseEventName,
  L as isRankingDebug,
  f3 as isSafeNavigationUrl,
  aV as isSessionIdMessage,
  aW as isSourcesMessage,
  aX as isStreamChunk,
  am2 as isWholeAmount,
  an2 as legacyOverrides,
  b7 as localeMemory,
  C2 as localizedList,
  l3 as lockPageScroll,
  l2 as logger,
  m as markdownOf,
  ao2 as matchLocale,
  ap2 as mountEntries,
  n as narrowFacetValue,
  nativeFetch,
  aY as normalizeFeedbackResponse,
  c as normalizeQuestions,
  aZ as normalizeRecommendedProduct,
  G as normalizeRecommendedProducts,
  normalizeSessionResponse,
  aq2 as normalizeTag,
  F as notifyFactsCleared,
  a_ as numericCount,
  E as onFactsCleared,
  o as onFeatureStatusChange,
  a$ as onRecommendations,
  b0 as parseAndValidateMessage,
  p3 as parseDataLayerEntry,
  p2 as placeElement,
  z as platformRegistry,
  ar2 as primarySubtag,
  as2 as publishI18n,
  O2 as publishPriceOverrides,
  H as quotesRange,
  recognizedLocaleKey,
  at2 as refreshPrices,
  r3 as registerConsentService,
  h3 as registerEventService,
  m2 as reportAnalyticsAdapterThrew,
  b1 as requirePlatformAdapter,
  au2 as resetI18n,
  r2 as resolveContainer,
  V as resolveHydrationSource,
  av2 as resolveLocale,
  w as resolvePriceFormat,
  r4 as resolveProductRating,
  r as resolveSearchPage,
  s as safeHref,
  b2 as safeJsonParse,
  a10 as sanitizeUrl,
  z2 as savePercent,
  aw2 as setCurrentPageOverride,
  H2 as setCurrentPageSuffix,
  ax2 as setExperimentArm,
  a as setFeatureStatus,
  ay2 as setI18n,
  setRecognizedLocale,
  Z as setRegistryConversationId,
  setSessionId as setRegistrySessionId,
  b as setRegistrySessionStart,
  G2 as setWholePrices,
  b3 as shortenText,
  p as shownSku,
  M2 as stagePriceOverrides,
  J2 as stageUiI18n,
  az2 as startContextToken,
  j3 as startDataLayerBridge,
  h2 as stripPageUrlSuffix,
  aA2 as stripUrlSuffix,
  u2 as subscribeI18n,
  x2 as subscribePriceOverrides,
  aB2 as toDiscoveryId,
  w2 as toPriceNumber,
  t3 as trackEvent,
  t as transformSummary,
  k as translate,
  x as translateWithProp,
  u3 as updateEventContext,
  b4 as validateMessage,
  b5 as validateWebSocketMessage,
  y2 as watchPrice,
  aC2 as withContextToken,
  b6 as wrapError
};
