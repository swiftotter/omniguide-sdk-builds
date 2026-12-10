import { u as useT, H as useAnnounce, k as useComponent, I as CategoryProductCard, J as fitmentChosenValues, K as fitmentChoiceLine, L as FitmentChoiceLine, X as XIcon, M as CheckIcon, N as splitComplianceNote, T as parseMarkdownToHtml, U as OmniguideMark, V as CollapseIcon, W as StartOverIcon, Y as DiscoveryFeedbackWidget, Z as GuideErrorState, _ as ExpandIcon, $ as useDiscoveryAnswerStorage, a0 as useStatusMessage, a1 as useHeldGear, a2 as shopperError, a3 as useQuestionsFetch, q as useOmniguideContext, A as buildBCHydrationConfig, a4 as hydrateAlternativeProduct, a5 as hydrateCurrentProduct, v as useAnalyticsTracking, a6 as useFocusHandoff, a7 as useHeldQuestion, C as guideMarkUrl, a8 as GuideSkeleton, Q as QuestionnaireTeaser, a9 as GearChips, aa as DiscoveryQuestionnaire, ab as GuideAskPanel, B as fetchProductUrlsBySkus, x as useFeedbackWidget, y as useBCSearchChat, z as useUserConsent, m as SearchChatPanel, D as OmniguideProvider } from "./shared-CwAO0G3M.js";
import { E, G } from "./shared-CwAO0G3M.js";
import React, { useState, useRef, useEffect, useCallback, useMemo, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { F as FLOW_STATES, l as logger, c as createScopedLogger, b as AnsweredIntentsStorage, L as LocalStorageAdapter } from "./shared-DlDvJU4R.js";
import { p as placeElement, r as resolveContainer } from "./shared-JLWsG8VJ.js";
import { u as useFeatureStatus, w as watchFeatureStatus, a as adjustContainerHeight } from "./shared-Q2ar4TWm.js";
import { h as isCurrentPage, j as normalizeQuestions, k as fetchProductQuestions, l as existingSessionId, o as heldGear } from "./shared-yaCun8cj.js";
import { P as ProductGuideStream } from "./shared-CARDaIAN.js";
function DiscoveryStepIndicator({
  answeredIntents,
  questions,
  onStepClick,
  classPrefix = "omniguide-pr"
}) {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: `${classPrefix}-steps` }, questions.map((question, index) => {
    const answer = question.id ? answeredIntents[question.id] : void 0;
    if (!answer) return null;
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: question.id,
        type: "button",
        className: `${classPrefix}-step ${classPrefix}-step--pill`,
        onClick: () => onStepClick == null ? void 0 : onStepClick(index),
        title: question.question
      },
      question.summary ? t("chat.pickLabelled", { label: question.summary, answer: answer.answer }) : answer.answer
    );
  }));
}
const LoadingState = ({ statusMessage }) => {
  const t = useT();
  const text = statusMessage || t("fit.evaluating");
  useAnnounce(text);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-loading" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-loading__spinner", "aria-hidden": "true" }), /* @__PURE__ */ React.createElement("p", { className: "omniguide-pr-loading__text", tabIndex: -1, "data-focus-landing": true }, text));
};
const VERDICT_LINE = {
  good_fit: "fit.whyMatch",
  good_fit_sold_out: "fit.goodFitSoldOut",
  not_best_fit: "fit.ourAssessment"
  // the labels and crossed values say it is not the best fit
};
function fitVerdict(evaluation) {
  const verdict = evaluation == null ? void 0 : evaluation.verdict;
  if (verdict && verdict in VERDICT_LINE) return verdict;
  return (evaluation == null ? void 0 : evaluation.is_good_fit) === false ? "not_best_fit" : "good_fit";
}
function FitHostLine({ host }) {
  const t = useT();
  if (!(host == null ? void 0 : host.fits)) return null;
  const text = host.label ? t("fit.forYourHost", { host: host.label, fits: host.fits }) : t("fit.madeFor", { fits: host.fits });
  return /* @__PURE__ */ React.createElement("p", { className: "omniguide-pr-verdict__host" }, text);
}
function FitReasons({ reasons = [], value, missed = false, withAnswer = false }) {
  const t = useT();
  const shown = reasons.filter((reason) => reason[value]);
  if (shown.length === 0) return null;
  return /* @__PURE__ */ React.createElement("ul", { className: `omniguide-pr-verdict__reasons${missed ? " omniguide-pr-verdict__reasons--missed" : ""}` }, shown.map((reason) => /* @__PURE__ */ React.createElement("li", { key: reason.attribute, className: "omniguide-pr-verdict__reason" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-verdict__mark", "aria-hidden": "true" }, missed ? /* @__PURE__ */ React.createElement(XIcon, null) : /* @__PURE__ */ React.createElement(CheckIcon, null)), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("span", { className: "omniguide-sr-only" }, t(missed ? "fit.misses" : "fit.meets"), " "), /* @__PURE__ */ React.createElement("b", null, reason.attribute, ":"), " ", reason[value], withAnswer && reason.answer && /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-verdict__answer" }, reason.answer)))));
}
function FitSummary({ product, links, loading }) {
  var _a;
  const summary = (_a = splitComplianceNote(product.compliance_note, product.summary).body) == null ? void 0 : _a.trim();
  if (summary) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__summary", dangerouslySetInnerHTML: parseMarkdownToHtml(summary, { productUrls: links }) });
  }
  if (!loading) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__summary omniguide-cr-card__summary-skeleton", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line" }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__sk omniguide-cr-card__sk--line omniguide-cr-card__sk--line-short" }));
}
function productLinks(...products) {
  return Object.fromEntries(products.filter((p) => (p == null ? void 0 : p.sku) && p.url).map((p) => [p.sku, p.url]));
}
function switchLabel(product, t) {
  var _a;
  const variant = (_a = product.variant_match) == null ? void 0 : _a.variant_display_name;
  if (!variant || !product.url || product.in_stock === false || isCurrentPage(product.url)) return null;
  return t("fit.switchTo", { variant });
}
function FitVerdictResult({ evaluation, currentProduct, alternative, onProductClick, fallbackImage, loading = false, fitmentChoice }) {
  var _a;
  const t = useT();
  const Card = useComponent("CategoryProductCard", CategoryProductCard);
  const verdict = fitVerdict(evaluation);
  const openAlternative = alternative && onProductClick ? () => onProductClick(alternative.name ?? alternative.display_name ?? "", alternative.sku, alternative.url ?? "") : void 0;
  const links = productLinks(currentProduct, alternative);
  const sized = { fitment: fitmentChoiceLine(fitmentChoice), fitmentChosen: fitmentChosenValues(fitmentChoice) };
  const fitLabel = sized.fitment ? sized.fitmentChosen.join(", ") || void 0 : void 0;
  const reasons = evaluation == null ? void 0 : evaluation.reasons;
  const bare = verdict === "good_fit" && !alternative && !loading && !(reasons == null ? void 0 : reasons.some((r) => r.current_value)) && !((_a = currentProduct == null ? void 0 : currentProduct.summary) == null ? void 0 : _a.trim());
  return /* @__PURE__ */ React.createElement("section", { className: "omniguide-pr-verdict" }, !bare && /* @__PURE__ */ React.createElement("h3", { className: "omniguide-pr-verdict__headline" }, t(VERDICT_LINE[verdict])), /* @__PURE__ */ React.createElement(FitHostLine, { host: evaluation == null ? void 0 : evaluation.host }), /* @__PURE__ */ React.createElement(FitmentChoiceLine, { fallbackInfo: sized }), !alternative && currentProduct && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__why" }, /* @__PURE__ */ React.createElement(FitReasons, { reasons, value: "current_value", withAnswer: true }), /* @__PURE__ */ React.createElement(FitSummary, { product: currentProduct, links, loading })), /* @__PURE__ */ React.createElement("div", { className: `omniguide-pr-verdict__cards${currentProduct && alternative ? " omniguide-pr-verdict__cards--pair" : ""}` }, currentProduct && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__card omniguide-pr-verdict__card--current" }, alternative && /* @__PURE__ */ React.createElement("p", { className: "omniguide-pr-verdict__offer" }, t("fit.thisProduct")), alternative && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__why" }, /* @__PURE__ */ React.createElement(FitReasons, { reasons, value: "current_value", missed: verdict === "not_best_fit" }), /* @__PURE__ */ React.createElement(FitSummary, { product: currentProduct, links, loading })), /* @__PURE__ */ React.createElement(Card, { product: currentProduct, index: alternative ? 1 : 0, fitLabel: (evaluation == null ? void 0 : evaluation.ruled_out) ? void 0 : fitLabel, ctaLabel: switchLabel(currentProduct, t), fallbackImage, showProductTags: false, showSummary: false, loading })), alternative && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__card omniguide-pr-verdict__card--alternative" }, /* @__PURE__ */ React.createElement("p", { className: "omniguide-pr-verdict__offer" }, t("fit.recommendAnother")), /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-verdict__why" }, /* @__PURE__ */ React.createElement(FitReasons, { reasons, value: "better_value" }), /* @__PURE__ */ React.createElement(FitSummary, { product: alternative, links, loading })), /* @__PURE__ */ React.createElement(Card, { product: alternative, index: 0, fitLabel, ctaLabel: t("card.viewProduct"), onViewClick: openAlternative, fallbackImage, showProductTags: false, showSummary: false, loading }))));
}
function FitResultsHeader({
  questions = [],
  answeredIntents = {},
  onStepClick,
  showCollapseBtn = false,
  isCollapsed = false,
  onCollapseToggle,
  showSubtitle = false,
  titleExtra = null,
  merchantLogoUrl,
  onStartOver
}) {
  const t = useT();
  const title = /* @__PURE__ */ React.createElement("h2", { className: "omniguide-pr-results__title", tabIndex: -1, "data-focus-landing": true }, t("fit.resultsTitle"));
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__header" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__brand" }, /* @__PURE__ */ React.createElement("span", { className: merchantLogoUrl ? "omniguide-pr-results__mark omniguide-pr-results__mark--image" : "omniguide-pr-results__mark", "aria-hidden": "true" }, merchantLogoUrl ? /* @__PURE__ */ React.createElement("img", { className: "omniguide-pr-results__mark-img", src: merchantLogoUrl, alt: "" }) : /* @__PURE__ */ React.createElement(OmniguideMark, null)), /* @__PURE__ */ React.createElement("span", { className: "omniguide-pr-results__eyebrow" }, t("fit.resultsEyebrow")), showCollapseBtn && onCollapseToggle || onStartOver ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__header-actions" }, showCollapseBtn && onCollapseToggle && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-pr-results__collapse-btn",
      "data-collapsed": isCollapsed,
      onClick: onCollapseToggle,
      "aria-expanded": !isCollapsed,
      "aria-label": isCollapsed ? t("fit.expandResults") : t("fit.collapseResults")
    },
    isCollapsed ? /* @__PURE__ */ React.createElement(CollapseIcon, null) : /* @__PURE__ */ React.createElement(XIcon, null)
  ), onStartOver && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-pr-results__start-over-top",
      onClick: onStartOver
    },
    /* @__PURE__ */ React.createElement(StartOverIcon, null),
    t("guide.startOver")
  )) : null), /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__header-row" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__header-content" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__title-row" }, titleExtra ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__title-content" }, title, titleExtra) : title), questions.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__header-pills" }, /* @__PURE__ */ React.createElement(
    DiscoveryStepIndicator,
    {
      answeredIntents,
      questions,
      onStepClick,
      classPrefix: "omniguide-pr"
    }
  )))), showSubtitle && /* @__PURE__ */ React.createElement("p", { className: "omniguide-pr-results__subtitle" }, t("fit.resultsSubtitle")));
}
function FitResultsFooter({ fitResult, alternative, onBack, onStartOver, onFeedbackSubmit, onAsk, askLabel }) {
  var _a, _b, _c;
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__footer" }, /* @__PURE__ */ React.createElement(
    DiscoveryFeedbackWidget,
    {
      entityId: (alternative == null ? void 0 : alternative.sku) ?? ((_a = fitResult.currentProduct) == null ? void 0 : _a.sku) ?? "",
      entityType: "product_recommendation",
      context: {
        product_name: alternative ? alternative.name ?? alternative.display_name : ((_b = fitResult.currentProduct) == null ? void 0 : _b.name) ?? ((_c = fitResult.currentProduct) == null ? void 0 : _c.display_name),
        fit_status: fitVerdict(fitResult.fitEvaluation)
      },
      onSubmit: onFeedbackSubmit
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__footer-text" }, t("fit.poweredByAi")), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => {
        onStartOver == null ? void 0 : onStartOver();
        onBack();
      },
      className: "omniguide-pr-results__start-over"
    },
    /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__start-over-icon" }, /* @__PURE__ */ React.createElement(StartOverIcon, null)),
    t("guide.startOver")
  ), onAsk && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: onAsk,
      className: "omniguide-pr-results__ask"
    },
    askLabel ?? t("fit.askQuestion")
  ));
}
function FitResultsPanel({
  fitResult,
  isLoading,
  error,
  statusMessage,
  onBack,
  questions = [],
  answeredIntents = {},
  onStepClick,
  isCollapsed = false,
  onCollapseToggle,
  isTruncated = false,
  onTruncatedToggle,
  onProductClick,
  onStartOver,
  onFeedbackSubmit,
  onAsk,
  merchantLogoUrl,
  fallbackImage
}) {
  const t = useT();
  const FitVerdictResult$1 = useComponent("FitVerdictResult", FitVerdictResult);
  const handleHeaderStartOver = onBack ? () => {
    onStartOver == null ? void 0 : onStartOver();
    onBack();
  } : void 0;
  const headerProps = { questions, answeredIntents, onStepClick, merchantLogoUrl, onStartOver: handleHeaderStartOver };
  if (isLoading) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results" }, /* @__PURE__ */ React.createElement(FitResultsHeader, { ...headerProps }), /* @__PURE__ */ React.createElement(LoadingState, { statusMessage }));
  }
  if (error) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results" }, /* @__PURE__ */ React.createElement(GuideErrorState, { error, onRetry: onBack }));
  }
  if (!fitResult) return null;
  const { fitEvaluation, alternative } = fitResult;
  const fitContent = /* @__PURE__ */ React.createElement(
    FitVerdictResult$1,
    {
      evaluation: fitEvaluation,
      currentProduct: fitResult.currentProduct,
      alternative,
      loading: fitResult.wordsPending,
      fitmentChoice: fitResult.fitmentChoice,
      onProductClick,
      fallbackImage
    }
  );
  if (isCollapsed) {
    const expandLink = /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: onCollapseToggle,
        className: "omniguide-pr-results__expand-link",
        "aria-expanded": "false"
      },
      t("fit.seeRecommendation")
    );
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results omniguide-pr-results--collapsed" }, /* @__PURE__ */ React.createElement(
      FitResultsHeader,
      {
        ...headerProps,
        showCollapseBtn: true,
        isCollapsed: true,
        onCollapseToggle,
        titleExtra: expandLink
      }
    ));
  }
  if (isTruncated) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results omniguide-pr-results--truncated" }, /* @__PURE__ */ React.createElement(FitResultsHeader, { ...headerProps, showSubtitle: true }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__truncated-content" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__truncated-preview" }, fitContent), /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__truncated-fade" })), /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results__show-more-container" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "omniguide-pr-results__show-more-btn",
        onClick: onTruncatedToggle
      },
      /* @__PURE__ */ React.createElement("span", null, t("results.showMore")),
      /* @__PURE__ */ React.createElement(ExpandIcon, null)
    )));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-results" }, /* @__PURE__ */ React.createElement(
    FitResultsHeader,
    {
      ...headerProps,
      showCollapseBtn: true,
      isCollapsed: false,
      onCollapseToggle,
      showSubtitle: true
    }
  ), fitContent, onBack && /* @__PURE__ */ React.createElement(
    FitResultsFooter,
    {
      fitResult,
      alternative,
      onBack,
      onStartOver,
      onFeedbackSubmit,
      onAsk
    }
  ));
}
const PRODUCT_STATUS_MESSAGES = {
  analyzing_preferences: "Analyzing your preferences...",
  evaluating_fit: "Evaluating product fit...",
  finding_alternatives: "Finding alternatives...",
  generating_insights: "Generating insights...",
  finalizing: "Finalizing evaluation...",
  processing: "Processing..."
};
function withTimeout(promise, timeoutMs, fallbackValue) {
  return Promise.race([
    promise,
    new Promise((resolve) => {
      setTimeout(() => resolve(fallbackValue), timeoutMs);
    })
  ]);
}
function useProductWebSocket({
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
  const [answeredQuestions, setAnsweredQuestions] = useState([]);
  const [fitResult, setFitResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [processingStatus, setProcessingStatus] = useState(null);
  const [otherValidationError, setOtherValidationError] = useState(null);
  const [clarificationPrompt, setClarificationPrompt] = useState(null);
  const [isOtherProcessing, setIsOtherProcessing] = useState(false);
  const [noGuide, setNoGuide] = useState(false);
  const wsRef = useRef(null);
  const requestInProgressRef = useRef(false);
  const fitFrameRef = useRef(0);
  const decisionShownRef = useRef(false);
  const questionNumberRef = useRef(questionNumber);
  const skuRef = useRef("");
  const restartRef = useRef(() => {
  });
  const { saveAnswer, restoreFromStorage, hasStoredSession, clearStorage } = useDiscoveryAnswerStorage(storageAdapter, productTypeId);
  const { getStatusMessage } = useStatusMessage(processingStatus, PRODUCT_STATUS_MESSAGES);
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
  const hydrateProducts = useCallback(async (result) => {
    const HYDRATION_TIMEOUT_MS = 5e3;
    const hydrationPromises = [];
    if (result["currentProduct"]) {
      const product = result["currentProduct"];
      const hydrationPromise = hydration.hydrateCurrentProduct(product).then((hydrated) => ({ type: "currentProduct", data: hydrated })).catch(() => ({ type: "currentProduct", data: product }));
      const fallback = { type: "currentProduct", data: product };
      hydrationPromises.push(withTimeout(hydrationPromise, HYDRATION_TIMEOUT_MS, fallback));
    }
    if (result["alternative"]) {
      const alternative = result["alternative"];
      const hydrationPromise = hydration.hydrateAlternativeProduct(alternative).then((hydrated) => ({ type: "alternative", data: hydrated })).catch(() => ({ type: "alternative", data: alternative }));
      const fallback = { type: "alternative", data: alternative };
      hydrationPromises.push(withTimeout(hydrationPromise, HYDRATION_TIMEOUT_MS, fallback));
    }
    if (hydrationPromises.length > 0) {
      setProcessingStatus("finalizing");
      try {
        const results = await Promise.all(hydrationPromises);
        const updates = {};
        results.forEach(({ type, data }) => {
          updates[type] = data;
        });
        return updates;
      } catch {
        return {};
      }
    }
    return {};
  }, [hydration]);
  const createMessageHandler = useCallback((msg) => {
    if (onHeldFrame(msg)) return;
    switch (msg["type"]) {
      case "question": {
        const rawQuestion = msg["question"];
        const normalized = normalizeQuestions({ questions: [rawQuestion] });
        setCurrentQuestion(normalized[0] ?? rawQuestion);
        setQuestionNumber(msg["question_number"] || questionNumberRef.current + 1);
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
        if (status === "no_questions" || status === "no_product_type") {
          setNoGuide(true);
          setIsLoading(false);
          setProcessingStatus(null);
          setFlowState(FLOW_STATES.IDLE);
          requestInProgressRef.current = false;
          disconnectWebSocket();
          break;
        }
        setProcessingStatus(status);
        if (status === "questions_complete" || status === "processing") {
          setFlowState(FLOW_STATES.LOADING_RESULTS);
          setIsLoading(true);
          setCurrentQuestion(null);
        } else if (status === "evaluating_fit") {
          setIsLoading(true);
        }
        break;
      }
      case "fit_evaluation": {
        const result = {
          currentProduct: msg["current_product"],
          fitEvaluation: msg["fit_evaluation"],
          alternative: msg["alternative"],
          wordsPending: Boolean(msg["words_pending"]),
          fitmentChoice: msg["fitment_choice"]
        };
        const frame = ++fitFrameRef.current;
        const final = !msg["words_pending"];
        const replacing = final && decisionShownRef.current;
        decisionShownRef.current = !final;
        if (!replacing) setFitResult(result);
        if (final) disconnectWebSocket();
        clearStorage();
        const settle = (updates) => {
          if (frame !== fitFrameRef.current) return;
          if (replacing) setFitResult({ ...result, ...updates });
          else if (Object.keys(updates).length > 0) setFitResult((prev) => prev ? { ...prev, ...updates } : updates);
          setIsLoading(false);
          setProcessingStatus(null);
          setError(null);
          setFlowState(FLOW_STATES.COMPLETE);
          if (final) requestInProgressRef.current = false;
        };
        hydrateProducts(result).then(settle, () => settle({}));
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
        setIsLoading(false);
        setProcessingStatus(null);
        requestInProgressRef.current = false;
        disconnectWebSocket();
        break;
      case "error": {
        if (msg["error_code"] === "start_required") {
          restartRef.current();
          break;
        }
        const rawError = msg["content"] || "Unknown error";
        logger.error("Product WebSocket error:", rawError);
        setError(shopperError(msg, "We encountered an error while processing your request. Please try again."));
        setIsLoading(false);
        setProcessingStatus(null);
        setFlowState(FLOW_STATES.ERROR);
        requestInProgressRef.current = false;
        disconnectWebSocket();
        break;
      }
    }
  }, [onHeldFrame, disconnectWebSocket, hydrateProducts, clearStorage]);
  const connectWebSocket = useCallback(async () => {
    disconnectWebSocket();
    const ws = wsFactory.create({
      onMessage: createMessageHandler,
      onStatusChange: setConnectionStatus,
      onError: (err) => {
        logger.error("Product WebSocket connection error:", err.message);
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
    setFitResult(null);
    setProcessingStatus("analyzing_preferences");
    setFlowState(FLOW_STATES.CONNECTING);
  }, [resetHeld]);
  const startConversation = useCallback(async (sku, firstAnswer = null, firstQuestion = null) => {
    if (requestInProgressRef.current) return;
    requestInProgressRef.current = true;
    skuRef.current = sku;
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
      ws.sendStartMessage(sku, firstAnswer);
    } catch (err) {
      logger.error("Product WebSocket startConversation failed:", err instanceof Error ? err.message : String(err));
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
      setProcessingStatus(null);
      setFlowState(FLOW_STATES.ERROR);
      requestInProgressRef.current = false;
      disconnectWebSocket();
    }
  }, [connectWebSocket, disconnectWebSocket, resetForNewRequest, saveAnswer]);
  const resumeSession = useCallback(async (sku) => {
    const answeredIntents = storageAdapter.getForApi(productTypeId);
    if (Object.keys(answeredIntents).length === 0) return false;
    if (requestInProgressRef.current) return false;
    requestInProgressRef.current = true;
    skuRef.current = sku;
    const restoredAnswers = restoreFromStorage();
    setAnsweredQuestions(restoredAnswers);
    setQuestionNumber(Object.keys(answeredIntents).length);
    resetForNewRequest();
    try {
      const ws = await connectWebSocket();
      ws.sendResumeMessage(sku, answeredIntents);
      return true;
    } catch (err) {
      logger.error("Product WebSocket resumeSession failed:", err instanceof Error ? err.message : String(err));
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
  restartRef.current = () => {
    requestInProgressRef.current = false;
    clearStorage();
    void startConversation(skuRef.current);
  };
  const clearOtherError = useCallback(() => {
    setOtherValidationError(null);
  }, []);
  const resetConversation = useCallback(() => {
    disconnectWebSocket();
    fitFrameRef.current += 1;
    decisionShownRef.current = false;
    clearStorage();
    setFlowState(FLOW_STATES.IDLE);
    setCurrentQuestion(null);
    setQuestionNumber(0);
    setAnsweredQuestions([]);
    setFitResult(null);
    setIsLoading(false);
    setError(null);
    setProcessingStatus(null);
    setOtherValidationError(null);
    setClarificationPrompt(null);
    setIsOtherProcessing(false);
    setNoGuide(false);
    requestInProgressRef.current = false;
  }, [disconnectWebSocket, clearStorage]);
  const disconnect = useCallback(() => {
    disconnectWebSocket();
  }, [disconnectWebSocket]);
  return {
    connectionStatus,
    flowState,
    currentQuestion,
    questionNumber,
    answeredQuestions,
    fitResult,
    isLoading,
    error,
    processingStatus,
    otherValidationError,
    clarificationPrompt,
    isOtherProcessing,
    noGuide,
    getStatusMessage,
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
    disconnect,
    hasStoredSession,
    clearStorage
  };
}
const log$3 = createScopedLogger("useBCProductQuestions");
function toProductData(data) {
  return {
    productId: data["product_id"],
    productSku: data["product_sku"],
    productName: data["product_name"],
    productTypeId: data["product_type_id"],
    productTypeName: data["product_type_name"],
    productTypeNamePlural: data["product_type_name_plural"] || data["product_type_name"],
    suggestedQuestions: data["suggested_questions"] || [],
    resolvedFilters: data["resolved_filters"] || [],
    ruledOut: data["ruled_out"] === true
  };
}
function useBCProductQuestions(productSku) {
  useEffect(() => {
    if (!productSku) log$3.warn("No product SKU provided");
  }, [productSku]);
  const { questions, data, loading, error, retry } = useQuestionsFetch({
    key: productSku,
    enabled: !!productSku,
    fetcher: fetchProductQuestions,
    mapResponse: toProductData,
    log: log$3
  });
  return {
    questions,
    productData: data,
    loading,
    error,
    hasQuestions: questions.length > 0,
    retry
  };
}
function useBCProductWebSocket({
  productTypeId = null,
  onGearForgotten
} = {}) {
  var _a, _b;
  const { config, platformAdapter } = useOmniguideContext();
  const hydrationConfig = useMemo(
    () => buildBCHydrationConfig(config, platformAdapter),
    [config, platformAdapter]
  );
  const hydration = useMemo(() => ({
    hydrateCurrentProduct: (product) => hydrateCurrentProduct(hydrationConfig, product),
    hydrateAlternativeProduct: (product) => hydrateAlternativeProduct(hydrationConfig, product)
  }), [hydrationConfig]);
  const wsFactory = useMemo(() => ({
    create: (wsConfig) => {
      var _a2;
      const ws = new ProductGuideStream({
        apiBaseUrl: config.apiBaseUrl,
        websiteCode: config.websiteId,
        sessionId: existingSessionId(config.websiteId, (_a2 = config.storageKeys) == null ? void 0 : _a2.sessionId),
        ...wsConfig
      });
      return ws;
    }
  }), [config.apiBaseUrl, config.websiteId, (_a = config.storageKeys) == null ? void 0 : _a.sessionId]);
  const storageKey = ((_b = config.storageKeys) == null ? void 0 : _b.productAnsweredIntents) ?? "omniguideAnsweredIntents";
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
  return useProductWebSocket({
    hydration,
    wsFactory,
    storageAdapter,
    productTypeId,
    websiteId: config.websiteId,
    onGearForgotten
  });
}
function scrollUnderHeader(element, when = () => true) {
  const timer = setTimeout(() => {
    var _a;
    const headerHeight = ((_a = document.querySelector("header")) == null ? void 0 : _a.offsetHeight) ?? 0;
    const { top } = element.getBoundingClientRect();
    if (!when(top, headerHeight)) return;
    window.scrollTo({ top: Math.max(0, top + window.scrollY - headerHeight), behavior: "smooth" });
  }, 100);
  return () => clearTimeout(timer);
}
const log$2 = createScopedLogger("useOpenMount");
const OPEN_ROOT_ATTR = "data-omniguide-open-root";
function useOpenMount(ref, openMount, open) {
  const moved = useRef(false);
  const target = openMount == null ? void 0 : openMount.target;
  const position = openMount == null ? void 0 : openMount.position;
  useLayoutEffect(() => {
    var _a;
    const root = (_a = ref.current) == null ? void 0 : _a.closest(`[${OPEN_ROOT_ATTR}]`);
    if (!target || !root) return void 0;
    const back = open ? place(root, { target, position }) : void 0;
    const movedNow = back !== void 0;
    const cancelScroll = movedNow !== moved.current ? scrollUnderHeader(root) : void 0;
    moved.current = movedNow;
    return () => {
      cancelScroll == null ? void 0 : cancelScroll();
      back == null ? void 0 : back();
    };
  }, [ref, target, position, open]);
}
function place(root, mount) {
  const home = document.createComment("omniguide: home");
  root.before(home);
  if (placeElement(root, mount)) return () => home.replaceWith(root);
  home.remove();
  log$2.warn("pdpWidget.openMount: no place to move to", mount);
  return void 0;
}
function scrollToElement(element) {
  return element ? scrollUnderHeader(element, (top, headerHeight) => top < headerHeight) : void 0;
}
function BCProductQuestionnaire({
  productSku,
  onSuggestedQuestionsLoad,
  onNotFitResult,
  onNoQuestions,
  askActive = false,
  onAskOpen,
  onAskClose,
  askPanel,
  openMount
}) {
  var _a, _b, _c;
  const DiscoveryQuestionnaire$1 = useComponent("DiscoveryQuestionnaire", DiscoveryQuestionnaire);
  const FitResultsPanel$1 = useComponent("FitResultsPanel", FitResultsPanel);
  const { config, feedbackApi } = useOmniguideContext();
  const t = useT();
  const { trackProductRecClick, trackProductRecStartOver, trackRecProductClick } = useAnalyticsTracking({ websiteId: config.websiteId });
  const teaserEnabled = ((_b = (_a = config.features) == null ? void 0 : _a.questionnaireTeaser) == null ? void 0 : _b.productFit) ?? false;
  const containerRef = useRef(null);
  useFocusHandoff(containerRef);
  const shouldScrollToTopRef = useRef(false);
  const { questions: initialQuestions, productData, loading: questionsLoading, hasQuestions, error: questionsError, retry: retryQuestions } = useBCProductQuestions(productSku);
  const {
    flowState,
    currentQuestion: wsQuestion,
    questionNumber,
    answeredQuestions,
    fitResult,
    isLoading: evaluationLoading,
    error: evaluationError,
    getStatusMessage,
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
    clearFactRefused,
    noGuide
  } = useBCProductWebSocket({
    productTypeId: productData == null ? void 0 : productData.productTypeId,
    onGearForgotten: retryQuestions
  });
  const [noQuestions, setNoQuestions] = useState(false);
  const [resultsTruncated, setResultsTruncated] = useState(false);
  const [teaserExpanded, setTeaserExpanded] = useState(false);
  const [teaserCollapsed, setTeaserCollapsed] = useState(false);
  const firstQuestion = initialQuestions.length > 0 ? initialQuestions[0] : null;
  const { currentQuestion, showQuestionnaire, showResults, awaitingNextQuestion, held: questionHeld } = useHeldQuestion(flowState, wsQuestion, firstQuestion, hasQuestions);
  const questionsForIndicator = useMemo(
    () => answeredQuestions.map((aq) => aq.question),
    [answeredQuestions]
  );
  const answeredIntentsForIndicator = useMemo(() => {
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
  const gear = useMemo(() => heldGear(productData == null ? void 0 : productData.resolvedFilters, socketGear), [productData, socketGear]);
  const ruledOut = (productData == null ? void 0 : productData.ruledOut) === true;
  useEffect(() => {
    if (noGuide) {
      setNoQuestions(true);
    } else if (hasQuestions || ruledOut) {
      setNoQuestions(false);
    } else if (!questionsLoading) {
      setNoQuestions(true);
    }
  }, [questionsLoading, hasQuestions, ruledOut, noGuide]);
  useEffect(() => {
    if (noQuestions && !questionsError) onNoQuestions == null ? void 0 : onNoQuestions();
  }, [noQuestions, questionsError, onNoQuestions]);
  useEffect(() => {
    if (!questionsLoading && flowState === FLOW_STATES.IDLE && hasStoredSession()) {
      clearStorage();
    }
  }, [questionsLoading, flowState, hasStoredSession, clearStorage]);
  useEffect(() => {
    var _a2;
    if (((_a2 = productData == null ? void 0 : productData.suggestedQuestions) == null ? void 0 : _a2.length) && onSuggestedQuestionsLoad) {
      onSuggestedQuestionsLoad(productData.suggestedQuestions);
    }
  }, [productData, onSuggestedQuestionsLoad]);
  useEffect(() => {
    if (fitResult && flowState === FLOW_STATES.COMPLETE) {
      const result = fitResult;
      const fitEval = result["fitEvaluation"];
      const isNotFit = (fitEval == null ? void 0 : fitEval["is_good_fit"]) === false;
      onNotFitResult == null ? void 0 : onNotFitResult(isNotFit);
    } else if (!fitResult) {
      onNotFitResult == null ? void 0 : onNotFitResult(false);
    }
  }, [fitResult, flowState, onNotFitResult]);
  const handleSelectAnswer = useCallback(
    (questionId, answer) => {
      if (!currentQuestion) return;
      const answerData = {
        questionId: String(questionId),
        answerId: answer.id != null ? String(answer.id) : null,
        answerText: answer.text
      };
      const q = currentQuestion;
      if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST) {
        startConversation(productSku, answerData, q);
      } else if (flowState === FLOW_STATES.QUESTIONING) {
        submitAnswer(answerData.questionId, answerData.answerId, answerData.answerText, q);
      }
    },
    [flowState, currentQuestion, productSku, startConversation, submitAnswer]
  );
  const handleSelectChoice = useCallback(
    (questionId, choice) => {
      if (!currentQuestion) return;
      const q = currentQuestion;
      const answerData = {
        questionId: String(questionId),
        answerId: null,
        answerText: choice.value
      };
      if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST) {
        startConversation(productSku, answerData, q);
      } else if (flowState === FLOW_STATES.QUESTIONING) {
        submitAnswer(answerData.questionId, answerData.answerId, answerData.answerText, q);
      }
    },
    [flowState, currentQuestion, productSku, startConversation, submitAnswer]
  );
  const handleOtherSubmit = useCallback(
    (otherText) => {
      if (!currentQuestion) return;
      const q = currentQuestion;
      const qId = String(q["id"]);
      if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST) {
        const answerData = { questionId: qId, answerId: null, answerText: otherText };
        startConversation(productSku, answerData, q);
      } else if (flowState === FLOW_STATES.QUESTIONING) {
        submitOtherAnswer(qId, otherText, q);
      }
    },
    [currentQuestion, flowState, productSku, startConversation, submitOtherAnswer]
  );
  const handleBack = useCallback(() => {
    shouldScrollToTopRef.current = true;
    resetConversation();
    setResultsTruncated(false);
  }, [resetConversation]);
  const handleResultsStepClick = useCallback(() => {
    handleBack();
  }, [handleBack]);
  useEffect(() => {
    return showQuestionnaire ? scrollToElement(containerRef.current) : void 0;
  }, [showQuestionnaire, questionNumber]);
  useEffect(() => {
    if (shouldScrollToTopRef.current && !showResults) {
      shouldScrollToTopRef.current = false;
      return scrollToElement(containerRef.current);
    }
    return void 0;
  }, [showResults]);
  const handleTruncatedToggle = useCallback(() => {
    setResultsTruncated((prev) => !prev);
  }, []);
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);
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
  const containerClassName = noQuestions && !questionsError ? "omniguide-pr-container omniguide-pr-container--collapsed" : "omniguide-pr-container";
  const guideEyebrow = t("fit.eyebrow");
  const teaserHeadline = t("fit.headline");
  const markUrl = guideMarkUrl(config.ui);
  const verdictLoading = showResults && !fitResult && !evaluationError && (evaluationLoading || flowState === FLOW_STATES.LOADING_RESULTS);
  const questionnaireContent = /* @__PURE__ */ React.createElement(React.Fragment, null, questionsLoading && /* @__PURE__ */ React.createElement(GuideSkeleton, null), !questionsLoading && questionsError && !hasQuestions && /* @__PURE__ */ React.createElement(GuideErrorState, { unreachable: true, onRetry: retryQuestions }), !questionsLoading && (showQuestionnaire && currentQuestion || verdictLoading) && /* @__PURE__ */ React.createElement(
    DiscoveryQuestionnaire$1,
    {
      question: verdictLoading ? void 0 : currentQuestion,
      loading: verdictLoading ? { title: t("fit.evaluating"), status: getStatusMessage() ?? void 0 } : void 0,
      answeredQuestions,
      totalSteps: 3,
      label: guideEyebrow,
      merchantLogoUrl: markUrl,
      onSelectAnswer: handleSelectAnswer,
      onSelectChoice: handleSelectChoice,
      onOtherSubmit: handleOtherSubmit,
      isOtherProcessing,
      otherError: otherValidationError,
      clarificationPrompt,
      onClearOtherError: clearOtherError,
      gear,
      onClearGear: clearFact,
      gearClearing: clearingFact,
      gearClearRefused: clearFactRefused,
      onClose: () => setTeaserCollapsed(true),
      privacyBlurb: t("fit.privacyBlurb"),
      pending: awaitingNextQuestion
    }
  ), !questionsLoading && !showQuestionnaire && !showResults && !questionHeld && (flowState === FLOW_STATES.CONNECTING || flowState === FLOW_STATES.QUESTIONING && !wsQuestion) && /* @__PURE__ */ React.createElement("div", { className: "omniguide-guide-questionnaire" }, /* @__PURE__ */ React.createElement(GuideSkeleton, { label: ruledOut ? void 0 : t("guide.loadingQuestion") })));
  const showTeaser = teaserEnabled && !teaserExpanded && flowState === FLOW_STATES.IDLE && !showResults;
  const teaserSubtitle = ruledOut ? "" : t("teaser.quickQuestions");
  const guideOpen = !showTeaser && !teaserCollapsed && !askActive;
  useOpenMount(containerRef, openMount, teaserEnabled && !teaserCollapsed && (askActive || !showTeaser));
  useEffect(() => {
    if (ruledOut && guideOpen && !questionsLoading && flowState === FLOW_STATES.IDLE) startConversation(productSku);
  }, [ruledOut, guideOpen, questionsLoading, flowState, productSku, startConversation]);
  const askPanelNode = /* @__PURE__ */ React.createElement(GuideAskPanel, { markUrl, label: guideEyebrow, onBack: () => onAskClose == null ? void 0 : onAskClose(), onClose: () => setTeaserCollapsed(true) }, askPanel);
  if (teaserCollapsed && teaserEnabled) {
    return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: containerClassName }, /* @__PURE__ */ React.createElement(
      QuestionnaireTeaser,
      {
        inline: true,
        headline: teaserHeadline,
        subtitle: teaserSubtitle,
        askLabel: t("fit.askQuestion"),
        merchantLogoUrl: markUrl,
        onExpand: () => {
          setTeaserCollapsed(false);
          setTeaserExpanded(true);
        },
        onAsk: () => {
          setTeaserCollapsed(false);
          onAskOpen == null ? void 0 : onAskOpen();
        }
      }
    ));
  }
  if (teaserCollapsed) {
    return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: containerClassName }, /* @__PURE__ */ React.createElement(
      QuestionnaireTeaser,
      {
        collapsed: true,
        eyebrow: guideEyebrow,
        headline: teaserHeadline,
        subtitle: teaserSubtitle,
        ctaLabel: t("guide.startGuide"),
        askLabel: t("guide.askQuestion"),
        merchantLogoUrl: markUrl,
        onExpand: () => {
          setTeaserCollapsed(false);
          onAskClose == null ? void 0 : onAskClose();
          resetConversation();
          setResultsTruncated(false);
          setTeaserExpanded(true);
        },
        onAsk: () => {
          setTeaserCollapsed(false);
          onAskOpen == null ? void 0 : onAskOpen();
        },
        onToggleCollapse: () => setTeaserCollapsed(false)
      }
    ));
  }
  return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: containerClassName }, askActive ? askPanelNode : showTeaser ? /* @__PURE__ */ React.createElement(
    QuestionnaireTeaser,
    {
      inline: true,
      headline: teaserHeadline,
      subtitle: teaserSubtitle,
      askLabel: t("fit.askQuestion"),
      merchantLogoUrl: markUrl,
      onExpand: () => setTeaserExpanded(true),
      onAsk: onAskOpen
    },
    questionnaireContent
  ) : questionnaireContent, showResults && !verdictLoading && !askActive && gear.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-gear" }, /* @__PURE__ */ React.createElement(GearChips, { gear, onClear: clearFact, clearing: clearingFact, refused: clearFactRefused })), showResults && !verdictLoading && !askActive && /* @__PURE__ */ React.createElement(
    FitResultsPanel$1,
    {
      fitResult,
      error: evaluationError,
      statusMessage: getStatusMessage() ?? void 0,
      onBack: ruledOut && flowState === FLOW_STATES.COMPLETE ? void 0 : handleBack,
      questions: questionsForIndicator,
      answeredIntents: answeredIntentsForIndicator,
      onStepClick: handleResultsStepClick,
      onCollapseToggle: () => setTeaserCollapsed(true),
      isTruncated: resultsTruncated,
      onTruncatedToggle: handleTruncatedToggle,
      onAsk: onAskOpen,
      merchantLogoUrl: markUrl,
      fallbackImage: (_c = config.fallbackImages) == null ? void 0 : _c.product,
      onProductClick: (name, sku, url) => {
        trackProductRecClick({ productName: name, productSku: sku ?? "", productUrl: url });
        trackRecProductClick({
          sku: sku ?? "",
          recSource: "product_fit",
          recPageArea: "pdp-page-content",
          productName: name,
          productUrl: url
        });
      },
      onStartOver: () => {
        trackProductRecStartOver();
      },
      onFeedbackSubmit: handleFeedbackSubmit
    }
  ));
}
const log$1 = createScopedLogger("BCProductFitContainer");
function BCProductFitContainer({
  productSku,
  openMount
}) {
  var _a;
  const { config, platformAdapter, consentService } = useOmniguideContext();
  const t = useT();
  const hydrationConfig = useMemo(
    () => buildBCHydrationConfig(config, platformAdapter),
    [config, platformAdapter]
  );
  const fetchProductUrls = useCallback(
    (skus) => fetchProductUrlsBySkus(skus, hydrationConfig),
    [hydrationConfig]
  );
  const featureStatus = useFeatureStatus(config.websiteId);
  const [initGraceExpired, setInitGraceExpired] = useState(false);
  useEffect(() => {
    if (featureStatus) return void 0;
    const timer = setTimeout(() => setInitGraceExpired(true), 8e3);
    return () => clearTimeout(timer);
  }, [featureStatus]);
  const { callbacks, consent } = config;
  const { trackFeedback, trackInlineProductLink } = useAnalyticsTracking({ websiteId: config.websiteId });
  const handleInlineProductLinkClick = useCallback(
    (data) => {
      trackInlineProductLink({
        sku: data.sku,
        productUrl: data.href,
        messageId: data.messageId,
        recPageArea: "pdp-page-content",
        queryContext: data.queryContext
      });
    },
    [trackInlineProductLink]
  );
  const handleFeedbackSubmitted = useCallback(({ entityId, vote }) => {
    trackFeedback({
      messageId: entityId,
      feedbackType: vote > 0 ? "thumbs_up" : "thumbs_down",
      turnNumber: 0
    });
  }, [trackFeedback]);
  const FeedbackWidgetComponent = useFeedbackWidget({
    onFeedbackSubmitted: handleFeedbackSubmitted
  });
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  const [askActive, setAskActive] = useState(false);
  const [noQuestions, setNoQuestions] = useState(false);
  const handleNoQuestions = useCallback(() => setNoQuestions(true), []);
  const {
    messages,
    sendMessage,
    isLoading,
    pipelineStatus,
    connectionStatus,
    hasAttemptedConnection,
    reconnectInfo,
    connect,
    sendIntentAnswer,
    sendClarificationAnswer,
    sessionId,
    handleResetChat
  } = useBCSearchChat({ autoConnect: false });
  const connectCalledRef = useRef(false);
  useEffect(() => {
    if (!connectCalledRef.current) {
      connectCalledRef.current = true;
      connect().catch((err) => {
        log$1.error("WebSocket connect failed:", err);
      });
    }
  }, [connect]);
  const { analytics, advertising, websiteConsent, omniguideConsent } = useUserConsent();
  const consentEnabled = analytics && advertising;
  const handleToggleConsent = useCallback(async () => {
    try {
      if (consentService && sessionId && websiteConsent) {
        await consentService.updatePreferences(sessionId, !omniguideConsent);
      }
    } catch (error) {
      log$1.error("Failed to update consent preferences:", error);
    }
  }, [consentService, sessionId, websiteConsent, omniguideConsent]);
  const handleOpenSupport = useCallback(() => {
    var _a2;
    (_a2 = callbacks == null ? void 0 : callbacks.onOpenSupport) == null ? void 0 : _a2.call(callbacks);
  }, [callbacks]);
  const privacySettingsProps = sessionId ? {
    sessionId,
    privacyPolicyUrl: (consent == null ? void 0 : consent.privacyPolicyUrl) ?? "/privacy-policy",
    onOpenSupport: (callbacks == null ? void 0 : callbacks.onOpenSupport) ? handleOpenSupport : void 0,
    supportHref: (_a = config.ui) == null ? void 0 : _a.supportHref,
    consentEnabled: (consent == null ? void 0 : consent.enabled) ? consentEnabled : void 0,
    onToggleConsent: (consent == null ? void 0 : consent.enabled) ? handleToggleConsent : void 0,
    consentDisabled: (consent == null ? void 0 : consent.enabled) ? !websiteConsent : void 0
  } : void 0;
  const handleSendMessage = useCallback(
    (content) => {
      const productUrl = window.location.pathname;
      sendMessage(content, { product_url: productUrl, limit_to_entity: 1 });
    },
    [sendMessage]
  );
  const handleIntentAnswer = useCallback(
    (answerText, answerId, options) => {
      sendIntentAnswer(
        answerText,
        answerId == null ? null : String(answerId),
        options
      );
    },
    [sendIntentAnswer]
  );
  const handleCustomIntentAnswer = useCallback(
    (customText) => handleSendMessage(customText),
    [handleSendMessage]
  );
  const handleClarificationAnswer = useCallback(
    (answerText, optionId, paramName, params) => {
      sendClarificationAnswer(answerText, String(optionId), paramName, params);
    },
    [sendClarificationAnswer]
  );
  const handleCustomClarificationAnswer = useCallback(
    (customText) => handleSendMessage(customText),
    [handleSendMessage]
  );
  const handleSuggestedQuestionsLoad = useCallback((questions) => {
    setSuggestedQuestions(questions);
  }, []);
  const containerClassName = "omniguide omniguide-pr-assistant";
  const questionnairePanelClassName = "omniguide-pr-assistant__questionnaire omniguide-pr-assistant__questionnaire--full";
  if (featureStatus == null ? void 0 : featureStatus.aiDisabled) {
    return null;
  }
  if (!featureStatus) {
    if (initGraceExpired) return null;
    return /* @__PURE__ */ React.createElement("div", { className: containerClassName }, /* @__PURE__ */ React.createElement("div", { className: questionnairePanelClassName }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-pr-container omniguide-pr-container--loading" }, /* @__PURE__ */ React.createElement(GuideSkeleton, null))));
  }
  const chatNode = /* @__PURE__ */ React.createElement(
    SearchChatPanel,
    {
      messages,
      onSendMessage: handleSendMessage,
      isLoading,
      pipelineStatus,
      connectionStatus: hasAttemptedConnection ? connectionStatus : void 0,
      onRetryConnection: connect,
      reconnectInfo,
      onIntentAnswer: handleIntentAnswer,
      onCustomIntentAnswer: handleCustomIntentAnswer,
      onClarificationAnswer: handleClarificationAnswer,
      onCustomClarificationAnswer: handleCustomClarificationAnswer,
      isCollapsed: false,
      askInitiallyExpanded: true,
      submitLabel: t("guide.askSubmit"),
      variant: "category",
      suggestedQuestions,
      onResetChat: handleResetChat,
      FeedbackWidgetComponent,
      privacySettingsProps,
      onInlineProductLinkClick: handleInlineProductLinkClick,
      fetchProductUrls
    }
  );
  return /* @__PURE__ */ React.createElement("div", { className: containerClassName, style: noQuestions ? { display: "none" } : void 0 }, /* @__PURE__ */ React.createElement("div", { className: questionnairePanelClassName }, /* @__PURE__ */ React.createElement(
    BCProductQuestionnaire,
    {
      productSku,
      openMount,
      onSuggestedQuestionsLoad: handleSuggestedQuestionsLoad,
      onNoQuestions: handleNoQuestions,
      askActive,
      onAskOpen: () => setAskActive(true),
      onAskClose: () => setAskActive(false),
      askPanel: chatNode
    }
  )));
}
const log = createScopedLogger("BCProductFitIntegration");
const MOUNTED_ATTR = "data-omniguide-mounted";
class BCProductFitIntegration {
  constructor({ config, platformAdapter, storageAdapter, ContainerComponent, components, mount, openMount }) {
    this.root = null;
    this.mountedContainer = null;
    this.openRoot = null;
    this.initialized = false;
    this.omniguideConfig = config;
    this.platformAdapter = platformAdapter;
    this.storageAdapter = storageAdapter;
    this.containerComponent = ContainerComponent;
    this.components = components;
    this.mount = mount;
    this.openMount = openMount;
  }
  init() {
    var _a, _b, _c, _d, _e;
    const container = resolveContainer(this.mount, "product-recommendations-root");
    if (!container) return false;
    (_a = this.unsubscribeFeatureStatus) == null ? void 0 : _a.call(this);
    const watcher = watchFeatureStatus(this.omniguideConfig.websiteId, container);
    this.unsubscribeFeatureStatus = watcher.unsubscribe;
    if (this.root && this.mountedContainer && this.mountedContainer === container && document.body.contains(this.mountedContainer)) {
      this.initialized = true;
      return true;
    }
    if (this.root && this.mountedContainer !== container) {
      (_b = this.cancelHeightAdjust) == null ? void 0 : _b.call(this);
      this.cancelHeightAdjust = void 0;
      try {
        this.root.unmount();
      } catch {
      }
      this.dropOpenRoot();
      (_c = this.mountedContainer) == null ? void 0 : _c.removeAttribute(MOUNTED_ATTR);
      this.root = null;
      this.mountedContainer = null;
    }
    const productSku = ((_e = (_d = this.platformAdapter).getProductSku) == null ? void 0 : _e.call(_d)) ?? null;
    if (!productSku) {
      log.warn("ProductFit: No product SKU found");
      return false;
    }
    this.mountComponent(container, productSku);
    this.initialized = true;
    return true;
  }
  mountComponent(container, productSku) {
    if (container.hasAttribute(MOUNTED_ATTR)) return;
    container.setAttribute(MOUNTED_ATTR, "true");
    this.root = createRoot(this.renderTarget(container));
    this.mountedContainer = container;
    const Container = this.containerComponent ?? BCProductFitContainer;
    const providerProps = {
      config: this.omniguideConfig,
      platformAdapter: this.platformAdapter,
      storageAdapter: this.storageAdapter,
      components: this.components,
      children: /* @__PURE__ */ React.createElement(Container, { productSku, openMount: this.openMount })
    };
    this.root.render(/* @__PURE__ */ React.createElement(OmniguideProvider, { ...providerProps }));
    this.cancelHeightAdjust = adjustContainerHeight(container);
  }
  /**
   * With `openMount` the guide renders into an element of its own, because that
   * element moves: with an 'inside' mount or none, `container` is the store's.
   */
  renderTarget(container) {
    if (!this.openMount) return container;
    this.openRoot = container.appendChild(document.createElement("div"));
    this.openRoot.setAttribute(OPEN_ROOT_ATTR, "");
    return this.openRoot;
  }
  dropOpenRoot() {
    var _a;
    (_a = this.openRoot) == null ? void 0 : _a.remove();
    this.openRoot = null;
  }
  destroy() {
    var _a, _b, _c;
    (_a = this.cancelHeightAdjust) == null ? void 0 : _a.call(this);
    this.cancelHeightAdjust = void 0;
    (_b = this.unsubscribeFeatureStatus) == null ? void 0 : _b.call(this);
    this.unsubscribeFeatureStatus = void 0;
    if (this.root) {
      this.root.unmount();
      this.dropOpenRoot();
      (_c = this.mountedContainer) == null ? void 0 : _c.removeAttribute(MOUNTED_ATTR);
      this.mountedContainer = null;
      this.root = null;
    }
  }
}
export {
  BCProductFitIntegration,
  E as buildConfig,
  G as buildPlatformAdapter
};
