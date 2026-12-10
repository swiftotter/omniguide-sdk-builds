import React, { useEffect, useRef, useMemo, useState, useCallback } from "react";
import { a5 as useQuestionsFetch, q as useOmniguideContext, A as buildBCHydrationConfig, ae as hydrateProducts, af as useCategoryWebSocket, k as useComponent, u as useT, v as useAnalyticsTracking, a8 as useFocusHandoff, C as guideMarkUrl, a9 as useHeldQuestion, Q as QuestionnaireTeaser, aa as GuideSkeleton, $ as GuideErrorState, ag as purify, ac as DiscoveryQuestionnaire, ad as GuideAskPanel, ah as CategoryResultsPanel } from "./shared-DZksSWN2.js";
import { j as fetchCategoryQuestions, d as existingSessionId, k as translate, i as inlineTypeName, h as heldGear } from "./shared-Cs94q6nX.js";
import { e as getCurrentPath, c as createScopedLogger, d as AnsweredIntentsStorage, L as LocalStorageAdapter, h as stripPageUrlSuffix, F as FLOW_STATES } from "./shared-Df5AmVt-.js";
import { l as lockPageScroll, C as CategoryWebSocket } from "./shared-BMsnWWgI.js";
import { createPortal } from "react-dom";
const useFocusTrap = (isActive, containerRef, preferredSelector = null) => {
  useEffect(() => {
    if (!isActive) return;
    const previouslyFocused = typeof document !== "undefined" ? document.activeElement : null;
    const getFocusableElements = () => focusableIn(containerRef.current);
    const getFirstFocusTarget = () => firstFocusTarget(containerRef.current, preferredSelector);
    const handleKeyDown = (e) => {
      if (e.key !== "Tab" || !containerRef.current) return;
      const focusableArray = getFocusableElements();
      if (focusableArray.length === 0) return;
      const firstElement = focusableArray[0];
      const lastElement = focusableArray[focusableArray.length - 1];
      const isFocusInContainer = containerRef.current.contains(document.activeElement);
      if (!isFocusInContainer) {
        e.preventDefault();
        const target = getFirstFocusTarget();
        if (target) target.focus();
        return;
      }
      if (e.shiftKey) {
        if (document.activeElement === firstElement && lastElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        if (document.activeElement === lastElement && firstElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === "function" && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [isActive, containerRef, preferredSelector]);
};
const FOCUSABLE = [
  "button:not([disabled])",
  "input:not([disabled])",
  "textarea:not([disabled])",
  "select:not([disabled])",
  "a[href]",
  '[tabindex]:not([tabindex="-1"])'
].join(", ");
function focusableIn(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
    // An inert subtree (the cloned host logo) cannot take focus; counting it strands Tab.
    (el) => el.offsetParent !== null && !el.closest("[inert]")
  );
}
function firstFocusTarget(container, preferredSelector = null) {
  const focusable = focusableIn(container);
  const preferred = preferredSelector ? focusable.find((el) => el.matches(preferredSelector)) : void 0;
  return preferred ?? focusable[0] ?? null;
}
const CONTENTS = { display: "contents" };
const SurfaceRoot = ({ children }) => /* @__PURE__ */ React.createElement("div", { className: "omniguide", style: CONTENTS }, children);
function GuideResultsDrawer({ label, onClose, initialFocus, children }) {
  const panelRef = useRef(null);
  useFocusTrap(true, panelRef, initialFocus ?? null);
  useEffect(() => {
    var _a;
    return (_a = firstFocusTarget(panelRef.current, initialFocus) ?? panelRef.current) == null ? void 0 : _a.focus();
  }, [initialFocus]);
  useEscape(onClose);
  useBodyScrollLock();
  if (typeof document === "undefined") return null;
  return createPortal(
    /* @__PURE__ */ React.createElement(SurfaceRoot, null, /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-drawer__backdrop", onClick: onClose }), /* @__PURE__ */ React.createElement("div", { ref: panelRef, className: "omniguide-guide-drawer", role: "dialog", "aria-modal": "true", "aria-label": label, tabIndex: -1 }, children)),
    document.body
  );
}
function useEscape(onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
function useBodyScrollLock() {
  useEffect(() => lockPageScroll(), []);
}
const log$1 = createScopedLogger("useBCCategoryQuestions");
function toCategoryData(data, url) {
  return {
    categoryId: data["category_id"],
    categoryUrl: data["category_url"] || url,
    categoryName: data["category_name"],
    productTypeId: data["product_type_id"],
    productTypeName: data["product_type_name"],
    productTypeNamePlural: data["product_type_name_plural"] || data["product_type_name"],
    productCount: data["product_count"],
    suggestedQuestions: data["suggested_questions"] || [],
    shortSeoSummary: data["short_seo_summary"] || "",
    resolvedFilters: data["resolved_filters"] || []
  };
}
function useBCCategoryQuestions(categoryUrl) {
  const { questions, data, loading, error, retry } = useQuestionsFetch({
    key: categoryUrl ?? getCurrentPath(),
    enabled: categoryUrl !== null,
    fetcher: fetchCategoryQuestions,
    mapResponse: toCategoryData,
    log: log$1
  });
  return {
    questions,
    categoryData: data,
    loading,
    error,
    hasQuestions: questions.length > 0,
    retry
  };
}
const log = createScopedLogger("useBCCategoryWebSocket");
function useBCCategoryWebSocket({
  productTypeId = null,
  onGearForgotten,
  fromSearch = false
} = {}) {
  var _a, _b;
  const { config, platformAdapter } = useOmniguideContext();
  const hydrationConfig = useMemo(
    () => buildBCHydrationConfig(config, platformAdapter),
    [config, platformAdapter]
  );
  const hydration = useMemo(() => ({
    hydrateProducts: async (products) => {
      if (!products || products.length === 0) return [];
      try {
        return await hydrateProducts(hydrationConfig, products);
      } catch (error) {
        log.warn("Failed to hydrate products, using original data:", error);
        return products;
      }
    }
  }), [hydrationConfig]);
  const wsFactory = useMemo(() => ({
    create: (wsConfig) => {
      var _a2;
      const ws = new CategoryWebSocket({
        apiBaseUrl: config.apiBaseUrl,
        websiteCode: config.websiteId,
        sessionId: existingSessionId(config.websiteId, (_a2 = config.storageKeys) == null ? void 0 : _a2.sessionId),
        ...wsConfig
      });
      return ws;
    }
  }), [config.apiBaseUrl, config.websiteId, (_a = config.storageKeys) == null ? void 0 : _a.sessionId]);
  const pageKey = ((_b = config.storageKeys) == null ? void 0 : _b.answeredIntents) ?? "omniguideAnsweredIntents";
  const storageKey = fromSearch ? `${pageKey}:search` : pageKey;
  const storageAdapter = useMemo(() => {
    const storage = new AnsweredIntentsStorage(
      new LocalStorageAdapter(),
      storageKey
    );
    return {
      load: (ptId) => {
        const raw = storage.load(ptId != null ? Number(ptId) : void 0);
        const result = {};
        for (const [key, value] of Object.entries(raw)) {
          result[key] = {
            question_id: value.questionId,
            answer_id: value.answerId,
            answer_text: value.answerText ?? "",
            is_other: value.isOther ?? false,
            question: null
          };
        }
        return result;
      },
      save: (intents) => {
        const sdkIntents = {};
        for (const [key, entry] of Object.entries(intents)) {
          sdkIntents[key] = {
            questionId: entry.question_id,
            answerId: entry.answer_id,
            answerText: entry.answer_text,
            isOther: entry.is_other,
            productTypeId: productTypeId != null ? Number(productTypeId) : void 0
          };
        }
        storage.save(sdkIntents);
      },
      toDiscoveryId: (id) => id.startsWith("discovery_") ? id : `discovery_${id}`,
      getForApi: (ptId) => {
        const raw = storage.toApiFormat(ptId != null ? Number(ptId) : void 0);
        const result = {};
        for (const [key, value] of Object.entries(raw)) {
          result[key] = value;
        }
        return result;
      }
    };
  }, [storageKey, productTypeId]);
  return useCategoryWebSocket({
    hydration,
    wsFactory,
    storageAdapter,
    productTypeId,
    websiteId: config.websiteId,
    onGearForgotten
  });
}
function formatSeoSummary(html) {
  if (!html) return "";
  if (/<[uo]l[\s>]/i.test(html)) return html;
  const lines = html.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const parts = [];
  let bulletBuffer = [];
  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    parts.push("<ul>" + bulletBuffer.map((b) => `<li>${b}</li>`).join("") + "</ul>");
    bulletBuffer = [];
  };
  for (const line of lines) {
    const bulletMatch = line.match(/^(?:[•·–—]|-(?=\s))\s+(.*)/);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1] ?? "");
    } else {
      flushBullets();
      const inner = line.replace(/^<p>([\s\S]*?)<\/p>$/i, "$1");
      parts.push(`<p>${inner}</p>`);
    }
  }
  flushBullets();
  return parts.join("");
}
function buildTeaserCopy(subject, eyebrow, merchantLogoUrl, t = translate) {
  return {
    eyebrow,
    headline: t("guide.headline", { subject }),
    headlineShort: t("guide.headlineShort", { subject }) || void 0,
    subtitle: t("guide.subtitle", { subject }),
    ctaLabel: t("guide.startGuide"),
    ctaLabelShort: t("guide.startGuideShort") || void 0,
    askLabel: t("guide.askQuestion"),
    merchantLogoUrl
  };
}
const SEARCH_SHEET = ".omniguide-modal__overlay--sheet";
const SHEET_BAR = ".omniguide-modal__searchbar";
function scrollWithinSheet(element, view) {
  var _a;
  const barBottom = ((_a = view.querySelector(SHEET_BAR)) == null ? void 0 : _a.getBoundingClientRect().bottom) ?? -Infinity;
  const visibleTop = Math.max(view.getBoundingClientRect().top, barBottom);
  const offset = element.getBoundingClientRect().top - visibleTop;
  if (offset < 0) view.scrollTo({ top: view.scrollTop + offset, behavior: "smooth" });
}
function scrollToElement(element) {
  if (!element) return;
  setTimeout(() => {
    if (!element) return;
    const view = element.closest(SEARCH_SHEET);
    if (view) return scrollWithinSheet(element, view);
    const header = document.querySelector("header");
    const headerHeight = header ? header.offsetHeight : 0;
    const rect = element.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const elementTop = rect.top + scrollTop;
    const targetScroll = elementTop - headerHeight;
    if (rect.top < headerHeight) {
      window.scrollTo({ top: Math.max(0, targetScroll), behavior: "smooth" });
    }
  }, 100);
}
function BCCategoryRecommendations({
  onShowResults,
  onSuggestedQuestionsLoad,
  askActive = false,
  onAskOpen,
  onAskClose,
  askPanel,
  guide,
  onExit
}) {
  var _a, _b, _c, _d, _e, _f, _g;
  const DiscoveryQuestionnaire$1 = useComponent("DiscoveryQuestionnaire", DiscoveryQuestionnaire);
  const CategoryResultsPanel$1 = useComponent("CategoryResultsPanel", CategoryResultsPanel);
  const { config, feedbackApi } = useOmniguideContext();
  const t = useT();
  const { trackCategoryRecClick, trackCategoryRecStartOver, trackRecProductClick } = useAnalyticsTracking({ websiteId: config.websiteId });
  const teaserEnabled = !guide && (((_b = (_a = config.features) == null ? void 0 : _a.questionnaireTeaser) == null ? void 0 : _b.categoryGuide) ?? false);
  const resultsInDrawer = !guide && (((_c = config.features) == null ? void 0 : _c.guideResultsDrawer) ?? false);
  const resetGuideOnCollapse = ((_e = (_d = config.features) == null ? void 0 : _d.questionnaireTeaser) == null ? void 0 : _e.resetOnCollapse) ?? false;
  const fromSearch = !!guide;
  const fallbackImage = ((_f = config.fallbackImages) == null ? void 0 : _f.product) ?? "";
  const showProductTags = ((_g = config.features) == null ? void 0 : _g.productTags) !== false;
  const containerRef = useRef(null);
  useFocusHandoff(containerRef);
  const shouldScrollToTopRef = useRef(false);
  const configCategoryUrl = config.categoryUrl;
  const guideLabel = t("guide.title");
  const markUrl = guideMarkUrl(config.ui);
  const { questions: initialQuestions, categoryData, loading: questionsLoading, hasQuestions: pageHasQuestions, error: questionsError, retry: retryQuestions } = useBCCategoryQuestions(guide ? null : configCategoryUrl);
  const hasQuestions = !!guide || pageHasQuestions;
  const guideSubject = inlineTypeName((guide == null ? void 0 : guide.name) || (categoryData == null ? void 0 : categoryData.productTypeName) || (categoryData == null ? void 0 : categoryData.categoryName) || "match");
  const pageUrl = (categoryData == null ? void 0 : categoryData.categoryUrl) || (configCategoryUrl ? stripPageUrlSuffix(configCategoryUrl) : getCurrentPath());
  const guideTarget = useMemo(
    () => guide ? { productTypeId: guide.product_type_id, stated: guide.stated } : pageUrl,
    [guide, pageUrl]
  );
  const teaserCopy = buildTeaserCopy(guideSubject, guideLabel, markUrl, t);
  const {
    flowState,
    currentQuestion: wsQuestion,
    questionNumber,
    answeredQuestions,
    recommendations,
    previewActive,
    isLoading: recommendationsLoading,
    error: recommendationsError,
    fallbackInfo,
    resultsIntro,
    getStatusMessage,
    statusAnnouncement,
    startConversation,
    submitAnswer,
    submitOtherAnswer,
    clearOtherError,
    resetConversation,
    disconnect,
    otherValidationError,
    clarificationPrompt,
    isOtherProcessing,
    hasStoredSession,
    clearStorage,
    heldGear: socketGear,
    clearFact,
    clearingFact,
    clearFactRefused
  } = useBCCategoryWebSocket({
    productTypeId: (guide == null ? void 0 : guide.product_type_id) ?? (categoryData == null ? void 0 : categoryData.productTypeId),
    fromSearch,
    // A typeahead guide fetched no page questions: it restarts its own walk on IDLE.
    onGearForgotten: guide ? void 0 : retryQuestions
  });
  const gear = useMemo(() => heldGear(categoryData == null ? void 0 : categoryData.resolvedFilters, socketGear), [categoryData, socketGear]);
  const [noQuestions, setNoQuestions] = useState(false);
  const [teaserExpanded, setTeaserExpanded] = useState(false);
  const [teaserCollapsed, setTeaserCollapsed] = useState(false);
  const firstQuestion = initialQuestions.length > 0 ? initialQuestions[0] : null;
  const {
    currentQuestion: currentQuestionConv,
    showQuestionnaire: showQuestionnaireConv,
    showResults: showResultsConv,
    awaitingNextQuestion,
    held: questionHeld
  } = useHeldQuestion(flowState, wsQuestion, firstQuestion, hasQuestions);
  const questionsForIndicatorConv = useMemo(
    () => answeredQuestions.map((aq) => aq.question),
    [answeredQuestions]
  );
  const answeredIntentsForIndicatorConv = useMemo(() => {
    const intents = {};
    answeredQuestions.forEach((aq) => {
      var _a2;
      const qId = (_a2 = aq.question) == null ? void 0 : _a2["id"];
      if (qId) {
        intents[String(qId)] = aq.answer;
      }
    });
    return intents;
  }, [answeredQuestions]);
  useEffect(() => {
    if (!questionsLoading && !hasQuestions) {
      setNoQuestions(true);
    }
  }, [questionsLoading, hasQuestions]);
  useEffect(() => {
    if (!questionsLoading && flowState === FLOW_STATES.IDLE && hasStoredSession()) {
      clearStorage();
    }
  }, [questionsLoading, flowState, hasStoredSession, clearStorage]);
  useEffect(() => {
    var _a2;
    if (((_a2 = categoryData == null ? void 0 : categoryData.suggestedQuestions) == null ? void 0 : _a2.length) && onSuggestedQuestionsLoad) {
      onSuggestedQuestionsLoad(categoryData.suggestedQuestions);
    }
  }, [categoryData, onSuggestedQuestionsLoad]);
  useEffect(() => {
    if (showResultsConv && !recommendationsLoading && flowState === FLOW_STATES.COMPLETE) {
      onShowResults == null ? void 0 : onShowResults(true);
    } else if (!showResultsConv) {
      onShowResults == null ? void 0 : onShowResults(false);
    }
  }, [showResultsConv, recommendationsLoading, flowState, onShowResults]);
  useEffect(() => {
    if (showQuestionnaireConv) {
      scrollToElement(containerRef.current);
    }
  }, [showQuestionnaireConv, questionNumber]);
  useEffect(() => {
    if (shouldScrollToTopRef.current && !showResultsConv) {
      shouldScrollToTopRef.current = false;
      scrollToElement(containerRef.current);
    }
  }, [showResultsConv]);
  useEffect(() => {
    if (guide && flowState === FLOW_STATES.IDLE) startConversation(guideTarget);
  }, [guide, flowState, guideTarget, startConversation]);
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);
  const handleSelectAnswerConv = useCallback(
    (questionId, answer) => {
      if (!currentQuestionConv) return;
      const answerData = {
        questionId: String(questionId),
        answerId: answer.id != null ? String(answer.id) : null,
        answerText: answer.text
      };
      const q = currentQuestionConv;
      if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST) {
        startConversation(guideTarget, answerData, q);
      } else if (flowState === FLOW_STATES.QUESTIONING) {
        submitAnswer(answerData.questionId, answerData.answerId, answerData.answerText, q);
      }
    },
    [flowState, currentQuestionConv, guideTarget, startConversation, submitAnswer]
  );
  const handleSelectChoiceConv = useCallback(
    (questionId, choice) => {
      if (!currentQuestionConv) return;
      const q = currentQuestionConv;
      const answerData = {
        questionId: String(questionId),
        answerId: null,
        answerText: choice.value
      };
      if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST) {
        startConversation(guideTarget, answerData, q);
      } else if (flowState === FLOW_STATES.QUESTIONING) {
        submitAnswer(answerData.questionId, answerData.answerId, answerData.answerText, q);
      }
    },
    [flowState, currentQuestionConv, guideTarget, startConversation, submitAnswer]
  );
  const handleOtherSubmitConv = useCallback(
    (otherText) => {
      if (!currentQuestionConv) return;
      const q = currentQuestionConv;
      const qId = String(q["id"]);
      if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST) {
        const answerData = { questionId: qId, answerId: null, answerText: otherText };
        startConversation(guideTarget, answerData, q);
      } else if (flowState === FLOW_STATES.QUESTIONING) {
        submitOtherAnswer(qId, otherText, q);
      }
    },
    [currentQuestionConv, flowState, guideTarget, startConversation, submitOtherAnswer]
  );
  const handleBack = useCallback(() => {
    shouldScrollToTopRef.current = true;
    resetConversation();
  }, [resetConversation]);
  const handleFeedbackSubmit = useCallback(
    async (data) => {
      if (!feedbackApi) throw new Error("Feedback API not available");
      return feedbackApi.submitFeedback({
        entityId: data.entity_id,
        entityType: data.entity_type,
        vote: data.vote,
        comment: data.comment ?? "",
        context: data.context ?? {}
      });
    },
    [feedbackApi]
  );
  const handleProductClick = useCallback(
    (product, index) => {
      trackCategoryRecClick({
        productName: product.name ?? product.display_name ?? "",
        productSku: product.sku ?? "",
        productUrl: product.url ?? product.path ?? "",
        position: index
      });
      trackRecProductClick({
        sku: product.sku ?? "",
        recSource: "category_guide",
        recPageArea: fromSearch ? "header" : "category-page-content",
        recPosition: index,
        productName: product.name ?? product.display_name ?? ""
      });
    },
    [trackCategoryRecClick, trackRecProductClick, fromSearch]
  );
  const handleAsk = useCallback(() => {
    onAskOpen == null ? void 0 : onAskOpen();
  }, [onAskOpen]);
  const handleMinimize = useCallback(() => {
    if (onExit) {
      onExit();
      return;
    }
    setTeaserCollapsed(true);
    if (!resetGuideOnCollapse) return;
    onAskClose == null ? void 0 : onAskClose();
    setTeaserExpanded(false);
    resetConversation();
  }, [onExit, resetGuideOnCollapse, onAskClose, resetConversation]);
  const resultsInDrawerNow = useResultsInDrawer(
    resultsInDrawer,
    showResultsConv,
    showResultsConv && flowState === FLOW_STATES.COMPLETE && !recommendationsLoading
  );
  const drawerOpen = resultsInDrawerNow && !teaserCollapsed && !askActive;
  const focusBannerRef = useRef(false);
  const closeDrawer = useCallback(() => {
    focusBannerRef.current = true;
    handleMinimize();
  }, [handleMinimize]);
  useEffect(() => {
    var _a2, _b2;
    if (!teaserCollapsed || !focusBannerRef.current) return;
    focusBannerRef.current = false;
    (_b2 = (_a2 = containerRef.current) == null ? void 0 : _a2.querySelector(".omniguide-guide-teaser__toggle")) == null ? void 0 : _b2.focus();
  }, [teaserCollapsed]);
  const getContainerClassName = () => {
    if (questionsLoading) {
      return "omniguide omniguide-cr-container omniguide-cr-container--loading";
    }
    return "omniguide omniguide-cr-container";
  };
  if (noQuestions && !(categoryData == null ? void 0 : categoryData.shortSeoSummary) && !questionsError) {
    return null;
  }
  const resultsPanel = (onClose) => /* @__PURE__ */ React.createElement(
    CategoryResultsPanel$1,
    {
      recommendations,
      introText: resultsIntro ?? void 0,
      categoryName: (categoryData == null ? void 0 : categoryData.productTypeName) || (categoryData == null ? void 0 : categoryData.categoryName),
      brandLabel: guideLabel,
      basedOnLabel: t("guide.basedOn"),
      gear,
      onClearGear: clearFact,
      gearClearing: clearingFact,
      gearClearRefused: clearFactRefused,
      brandIconUrl: markUrl,
      error: recommendationsError,
      fallbackInfo: fallbackInfo ? {
        used: fallbackInfo.used,
        reason: fallbackInfo.reason ?? void 0,
        scope: fallbackInfo.scope ?? void 0,
        explanation: fallbackInfo.explanation ?? void 0,
        fitment: fallbackInfo.fitment,
        fitmentChosen: fallbackInfo.fitmentChosen
      } : void 0,
      onBack: handleBack,
      questions: questionsForIndicatorConv,
      answeredIntents: answeredIntentsForIndicatorConv,
      onStepClick: handleBack,
      onClose,
      fallbackImage,
      onProductClick: handleProductClick,
      onStartOver: () => {
        trackCategoryRecStartOver();
      },
      onFeedbackSubmit: handleFeedbackSubmit,
      showProductTags,
      isPreview: previewActive
    }
  );
  if (teaserCollapsed || drawerOpen) {
    return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: getContainerClassName() }, /* @__PURE__ */ React.createElement(
      QuestionnaireTeaser,
      {
        collapsed: true,
        ...teaserCopy,
        onExpand: () => {
          setTeaserCollapsed(false);
          onAskClose == null ? void 0 : onAskClose();
          resetConversation();
          setTeaserExpanded(true);
        },
        onAsk: () => {
          setTeaserCollapsed(false);
          handleAsk();
        },
        onToggleCollapse: () => setTeaserCollapsed(false)
      }
    ), drawerOpen ? /* @__PURE__ */ React.createElement(GuideResultsDrawer, { label: guideLabel, onClose: closeDrawer, initialFocus: ".omniguide-dq__close" }, resultsPanel(closeDrawer)) : null);
  }
  const askPanelNode = /* @__PURE__ */ React.createElement(GuideAskPanel, { markUrl, label: guideLabel, onBack: () => onAskClose == null ? void 0 : onAskClose(), onClose: handleMinimize }, askPanel);
  const resultsLoading = showResultsConv && (recommendationsLoading || flowState === FLOW_STATES.LOADING_RESULTS);
  const questionnaireContent = /* @__PURE__ */ React.createElement(React.Fragment, null, questionsLoading && /* @__PURE__ */ React.createElement(GuideSkeleton, null), !questionsLoading && questionsError && !hasQuestions && /* @__PURE__ */ React.createElement(GuideErrorState, { unreachable: true, onRetry: retryQuestions }), !questionsLoading && noQuestions && !questionsError && (categoryData == null ? void 0 : categoryData.shortSeoSummary) && /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "omniguide-cr-seo-summary",
      tabIndex: -1,
      "data-focus-landing": true,
      dangerouslySetInnerHTML: { __html: purify.sanitize(formatSeoSummary(categoryData.shortSeoSummary)) }
    }
  ), !questionsLoading && (showQuestionnaireConv && currentQuestionConv || resultsLoading) && /* @__PURE__ */ React.createElement(
    DiscoveryQuestionnaire$1,
    {
      question: resultsLoading ? void 0 : currentQuestionConv,
      loading: resultsLoading ? { title: t("guide.finding", { subject: guideSubject }), status: getStatusMessage() ?? void 0, announcement: statusAnnouncement ?? void 0 } : void 0,
      answeredQuestions,
      totalSteps: 3,
      label: guideLabel,
      merchantLogoUrl: markUrl,
      onSelectAnswer: handleSelectAnswerConv,
      onSelectChoice: handleSelectChoiceConv,
      onOtherSubmit: handleOtherSubmitConv,
      isOtherProcessing,
      otherError: otherValidationError,
      clarificationPrompt,
      onClearOtherError: clearOtherError,
      pending: awaitingNextQuestion,
      gear,
      onClearGear: clearFact,
      gearClearing: clearingFact,
      gearClearRefused: clearFactRefused,
      onClose: handleMinimize,
      privacyBlurb: t("fit.privacyBlurb")
    }
  ), !questionsLoading && !showQuestionnaireConv && !showResultsConv && !questionHeld && (flowState === FLOW_STATES.CONNECTING || flowState === FLOW_STATES.QUESTIONING && !wsQuestion) && /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-questionnaire omniguide-guide-questionnaire--placeholder" }, /* @__PURE__ */ React.createElement(GuideSkeleton, { label: t("guide.loadingQuestion") })));
  const showTeaser = teaserEnabled && !teaserExpanded && flowState === FLOW_STATES.IDLE && !showResultsConv && hasQuestions;
  return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: getContainerClassName() }, askActive && (!showResultsConv || resultsInDrawerNow) ? askPanelNode : showTeaser ? /* @__PURE__ */ React.createElement(
    QuestionnaireTeaser,
    {
      ...teaserCopy,
      onExpand: () => setTeaserExpanded(true),
      onAsk: handleAsk,
      collapsed: teaserCollapsed,
      onToggleCollapse: handleMinimize
    },
    questionnaireContent
  ) : questionnaireContent, showResultsConv && !resultsLoading && !resultsInDrawerNow && resultsPanel(handleMinimize));
}
function useResultsInDrawer(enabled, showingResults, finished) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (finished) setHeld(true);
    else if (!showingResults) setHeld(false);
  }, [finished, showingResults]);
  return enabled && (finished || held && showingResults);
}
export {
  BCCategoryRecommendations as B,
  SurfaceRoot as S,
  buildTeaserCopy as b,
  useFocusTrap as u
};
