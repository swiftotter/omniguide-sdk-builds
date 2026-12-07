import React, { memo, useState, useRef, useEffect, useCallback, useMemo } from "react";
import { u as useT, F as FlagBadges, K as RetailComparedPrice, R as ReviewInsightsToggle, I as parseMarkdownToHtml, j as useComponent, a1 as GuideAvatar, a2 as CloseIcon, a3 as AnswerChips, U as DiscoveryFeedbackWidget, E as shopperMessage, W as useDiscoveryAnswerStorage, Y as useStatusMessage, Z as shopperError, o as useOmniguideContext, y as buildBCHydrationConfig, a4 as hydrateProducts, q as useAnalyticsTracking, A as guideMarkUrl, Q as QuestionnaireTeaser, a5 as purify, a0 as DiscoveryQuestionnaire } from "./shared-Ca20zR0j.js";
import { F as FLOW_STATES, l as logger, c as createScopedLogger, b as AnsweredIntentsStorage, L as LocalStorageAdapter } from "./shared-CkMdzGdx.js";
import { k as translate, s as safeHref, f as normalizeQuestions, l as fetchCategoryQuestions, j as getSessionId, i as inlineTypeName } from "./shared-BmjRS-xl.js";
import { n as normalizeRecommendedProducts, e as emitRecommendations, C as CategoryWebSocket } from "./shared-C501z9t4.js";
import { e as en } from "./shared-C8f-TYE3.js";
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
  const defaults = [fallback, en[TAG_CONFIG[tagType].label]].map((label) => label.toLowerCase());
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
function UseCaseRatings({ useCases = [], maxItems = 4 }) {
  const t = useT();
  if (useCases.length === 0) return null;
  const rows = [...useCases].sort((a, b) => a.name.localeCompare(b.name)).slice(0, maxItems);
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-use-cases__container" }, rows.map(({ name, score }) => {
    const filled = Math.round(Math.max(0, Math.min(10, score)) / 2);
    return /* @__PURE__ */ React.createElement("div", { key: name, className: "omniguide-cr-use-cases__row" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-use-cases__label" }, name), /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-use-cases__score", "aria-label": t("guide.useCaseScore", { score: filled }) }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-use-cases__segments", "aria-hidden": "true" }, [1, 2, 3, 4, 5].map((n) => /* @__PURE__ */ React.createElement("span", { key: n, className: "omniguide-cr-use-cases__segment", "data-done": n <= filled || void 0 }))), filled, " / 5"));
  }));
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
const CategoryProductCard = memo(function CategoryProductCard2({ product, index, fallbackImage = "", showProductTags = true, loading = false, onViewClick, fitLabel }) {
  var _a, _b, _c, _d;
  const t = useT();
  const [reviewsToggled, setReviewsOpen] = useState(null);
  const reviewsOpen = reviewsToggled ?? index === 0;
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
  const productUrl = safeHref(url ?? path);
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
  const summaryText = summaryBody ?? why;
  const detailText = ((_d = splitComplianceNote(compliance_note, detail ?? (summary ? why : void 0)).body) == null ? void 0 : _d.trim()) || void 0;
  const reasonItems = (reasons.length > 0 ? reasons.map((r) => ({ label: r.label, value: r.value })) : benefits.map((b) => ({ value: b }))).filter((r) => r.value);
  const showImageSkeleton = loading && !ownImageUrl;
  const showBrandSkeleton = loading && !brandName;
  const showSummarySkeleton = loading && !summaryText;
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
        sku: product.sku,
        productId: product.entityId,
        price: resolvedPrice,
        retailPrice: resolvedRetailPrice,
        block: "omniguide-cr-card"
      }
    )), /* @__PURE__ */ React.createElement(
      Cta,
      {
        href: productUrl || void 0,
        type: productUrl ? void 0 : "button",
        className: "omniguide-cr-card__view-btn",
        onClick: onViewClick
      },
      isTopPick ? t("card.buyTopPick") : t("card.viewProduct"),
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
    )), fitLabel && /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__fits" }, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-card__tick", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(CheckIcon, null)), t("guide.fits", { size: fitLabel })))), reviewsOpen && hasReviewText && /* @__PURE__ */ React.createElement(ReviewSummary, { summary: review_insights == null ? void 0 : review_insights.summary, likes: review_insights == null ? void 0 : review_insights.likes, count: reviewCount }), complianceText && // A div, not a p: the shared markdown parser can emit block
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
const RefreshIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "16", height: "17", viewBox: "0 0 16 17", fill: "none", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement(
  "path",
  {
    d: "M3.19036 4.95812L5.3033 7.07108L4.12479 8.24958L0 4.12479L4.12479 0L5.3033 1.17852L3.19036 3.29146H9.16667C12.8486 3.29146 15.8333 6.27623 15.8333 9.95817C15.8333 13.64 12.8486 16.6248 9.16667 16.6248H1.66667V14.9582H9.16667C11.9281 14.9582 14.1667 12.7196 14.1667 9.95817C14.1667 7.1967 11.9281 4.95812 9.16667 4.95812H3.19036Z",
    fill: "currentColor"
  }
));
const InfoIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z", clipRule: "evenodd" }));
const WarningIcon = () => /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 20 20", fill: "currentColor", "aria-hidden": "true", focusable: "false" }, /* @__PURE__ */ React.createElement("path", { fillRule: "evenodd", d: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z", clipRule: "evenodd" }));
const ErrorState = ({ error, onRetry }) => {
  const t = useT();
  const connectionIssue = (error == null ? void 0 : error.code) === "WEBSOCKET_ERROR";
  const title = t(connectionIssue ? "common.unableToConnect" : "common.somethingWentWrong");
  const text = connectionIssue ? t("common.serviceUnavailable") : shopperMessage(error) ?? t("common.requestFailed");
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-state omniguide-cr-state--error", role: "alert" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-state__icon-wrapper omniguide-cr-state__icon-wrapper--error" }, /* @__PURE__ */ React.createElement(WarningIcon, null)), /* @__PURE__ */ React.createElement("h3", { className: "omniguide-cr-state__title" }, title), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-state__text" }, text), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-cr-state__retry-btn",
      onClick: onRetry
    },
    /* @__PURE__ */ React.createElement(RefreshIcon, null),
    /* @__PURE__ */ React.createElement("span", null, t("common.tryAgain"))
  ));
};
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const emphasizeChosen = (text, chosen = []) => {
  const spans = chosen.map((v) => {
    const matches = [...text.matchAll(new RegExp(`(?<![\\w.])${escapeRegExp(v)}(?!\\w|\\.\\d)`, "gi"))];
    const m = matches[matches.length - 1];
    return m ? [m.index, m.index + m[0].length] : null;
  }).filter((r) => r !== null).sort((a, b) => a[0] - b[0]);
  const out = [];
  let at = 0;
  for (const [start, end] of spans) {
    if (start < at) continue;
    out.push(text.slice(at, start), /* @__PURE__ */ React.createElement("strong", { key: start }, text.slice(start, end)));
    at = end;
  }
  out.push(text.slice(at));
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
const FitmentChoiceLine = ({ fallbackInfo }) => (fallbackInfo == null ? void 0 : fallbackInfo.fitment) ? /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__fitment-choice", role: "status" }, /* @__PURE__ */ React.createElement(RulerIcon, null), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__fitment-text" }, emphasizeChosen(fallbackInfo.fitment, fallbackInfo.fitmentChosen))) : null;
const FallbackNotice = ({ fallbackInfo }) => {
  const t = useT();
  if (!(fallbackInfo == null ? void 0 : fallbackInfo.used) || !(fallbackInfo == null ? void 0 : fallbackInfo.explanation)) {
    return null;
  }
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__fallback-notice" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__fallback-icon" }, /* @__PURE__ */ React.createElement(InfoIcon, null), /* @__PURE__ */ React.createElement("div", null, t("guide.fallbackAttention"))), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__fallback-text" }, fallbackInfo.explanation));
};
const NoResultsState = ({ onBack }) => {
  const t = useT();
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-state omniguide-cr-state--no-results" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-state__icon-wrapper omniguide-cr-state__icon-wrapper--info" }, /* @__PURE__ */ React.createElement(InfoIcon, null)), /* @__PURE__ */ React.createElement("h3", { className: "omniguide-cr-state__title" }, t("guide.noResultsTitle")), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-state__text" }, t("guide.noResultsText")), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-cr-state__retry-btn",
      onClick: onBack
    },
    /* @__PURE__ */ React.createElement(RefreshIcon, null),
    /* @__PURE__ */ React.createElement("span", null, t("guide.tryDifferentAnswers"))
  ));
};
const answerChips = (questions, answeredIntents) => questions.flatMap((q) => {
  const answer = q.id ? answeredIntents[q.id] : void 0;
  return answer ? [{ key: q.id, answer: answer.answer, question: q.question }] : [];
});
const StartOverButton = ({ className, label, onClick }) => /* @__PURE__ */ React.createElement("button", { type: "button", className, onClick }, /* @__PURE__ */ React.createElement(RefreshIcon, null), /* @__PURE__ */ React.createElement("span", null, label));
function CategoryResultsPanel({
  recommendations = [],
  error,
  fallbackInfo,
  onBack,
  introText,
  categoryName,
  brandLabel,
  basedOnLabel,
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
  if (error) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results" }, /* @__PURE__ */ React.createElement(ErrorState, { error, onRetry: onBack }));
  }
  if (recommendations.length === 0) {
    return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results" }, /* @__PURE__ */ React.createElement(FitmentChoiceLine, { fallbackInfo }), /* @__PURE__ */ React.createElement(NoResultsState, { onBack }));
  }
  const introCopy = (introText == null ? void 0 : introText.trim()) || (categoryName ? t("guide.adviceIntroFor", { category: categoryName, categoryLower: categoryName.toLowerCase() }) : t("guide.adviceIntro"));
  const fitLabel = (fallbackInfo == null ? void 0 : fallbackInfo.fitment) ? ((_a = fallbackInfo.fitmentChosen) == null ? void 0 : _a.join(", ")) || void 0 : void 0;
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__header" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__brand-row" }, /* @__PURE__ */ React.createElement(GuideAvatar, { logoUrl: brandIconUrl }), /* @__PURE__ */ React.createElement("span", { className: "omniguide-dq__label" }, brandLabel ?? t("guide.title")), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__header-actions" }, /* @__PURE__ */ React.createElement(StartOverButton, { className: "omniguide-cr-results__start-over-top", label: t("guide.startOver"), onClick: startOver }), onClose && /* @__PURE__ */ React.createElement("button", { type: "button", className: "omniguide-dq__close", onClick: onClose, "aria-label": t("guide.minimize") }, /* @__PURE__ */ React.createElement(CloseIcon, null)))), /* @__PURE__ */ React.createElement(AnswerChips, { label: basedOnLabel ?? t("guide.basedOn"), chips: answerChips(questions, answeredIntents), onPick: onStepClick }), /* @__PURE__ */ React.createElement("h2", { className: "omniguide-cr-results__title" }, t("guide.adviceTitle")), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-results__subtitle" }, introCopy), /* @__PURE__ */ React.createElement(FallbackNotice, { fallbackInfo }), /* @__PURE__ */ React.createElement(FitmentChoiceLine, { fallbackInfo })), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-results__grid" }, recommendations.map((product, index) => /* @__PURE__ */ React.createElement(
    CategoryProductCard$1,
    {
      key: product.id ?? index,
      product,
      index,
      fallbackImage,
      showProductTags,
      loading: isPreview,
      fitLabel,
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
function CategoryQuestionSkeleton() {
  return /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-skeleton", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-skeleton__icon" }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-skeleton__text" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-skeleton__line omniguide-cr-skeleton__line--eyebrow" }), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-skeleton__line omniguide-cr-skeleton__line--title" })), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-skeleton__btn" }));
}
const CONTENTS = { display: "contents" };
const SurfaceRoot = ({ children }) => /* @__PURE__ */ React.createElement("div", { className: "omniguide", style: CONTENTS }, children);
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
  productTypeId = null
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
  const { getStatusMessage } = useStatusMessage(processingStatus, CATEGORY_STATUS_MESSAGES);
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
  const disconnectWebSocket = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.disconnect();
      wsRef.current = null;
      setConnectionStatus("disconnected");
    }
  }, []);
  const createMessageHandler = useCallback((msg) => {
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
  }, [disconnectWebSocket, hydration, clearStorage]);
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
    setIsLoading(true);
    setError(null);
    setRecommendations([]);
    setProductCards([]);
    setPreviewActive(false);
    setResultsIntro(null);
    setProcessingStatus("analyzing_preferences");
    setFallbackInfo({ used: false, reason: null, scope: null, explanation: null });
    setFlowState(FLOW_STATES.CONNECTING);
  }, []);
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
    startConversation,
    resumeSession,
    submitAnswer,
    submitOtherAnswer,
    clearOtherError,
    resetConversation,
    getRecommendations,
    disconnect,
    hasStoredSession,
    getStoredAnswerCount,
    clearStorage
  };
}
const log$1 = createScopedLogger("useBCCategoryQuestions");
function useBCCategoryQuestions(categoryUrl) {
  const { config } = useOmniguideContext();
  const { locale } = useT();
  const [questions, setQuestions] = useState([]);
  const [categoryData, setCategoryData] = useState(null);
  const [loading, setLoading] = useState(categoryUrl !== null);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const retry = useCallback(() => setRetryCount((c) => c + 1), []);
  useEffect(() => {
    if (categoryUrl === null) return;
    let current = true;
    const loadQuestions = async () => {
      setLoading(true);
      setError(null);
      try {
        const questionConfig = {
          apiBaseUrl: config.apiBaseUrl,
          websiteId: config.websiteId
        };
        const url = categoryUrl ?? window.location.pathname;
        const data = await fetchCategoryQuestions(questionConfig, url);
        if (!current) return;
        setCategoryData({
          categoryId: data["category_id"],
          categoryUrl: data["category_url"] || url,
          categoryName: data["category_name"],
          productTypeId: data["product_type_id"],
          productTypeName: data["product_type_name"],
          productTypeNamePlural: data["product_type_name_plural"] || data["product_type_name"],
          productCount: data["product_count"],
          suggestedQuestions: data["suggested_questions"] || [],
          shortSeoSummary: data["short_seo_summary"] || ""
        });
        setQuestions(data.questions);
      } catch (err) {
        if (!current) return;
        log$1.error("Error loading category questions:", err);
        setError(err instanceof Error ? err : new Error(String(err)));
        setQuestions([]);
      } finally {
        if (current) setLoading(false);
      }
    };
    loadQuestions();
    return () => {
      current = false;
    };
  }, [categoryUrl, config.apiBaseUrl, config.websiteId, retryCount, locale]);
  return {
    questions,
    categoryData,
    loading,
    error,
    hasQuestions: questions.length > 0,
    retry
  };
}
const log = createScopedLogger("useBCCategoryWebSocket");
function useBCCategoryWebSocket({
  productTypeId = null,
  fromSearch = false
} = {}) {
  var _a;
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
      const ws = new CategoryWebSocket({
        apiBaseUrl: config.apiBaseUrl,
        websiteCode: config.websiteId,
        sessionId: getSessionId(config.websiteId) ?? void 0,
        ...wsConfig
      });
      return ws;
    }
  }), [config.apiBaseUrl, config.websiteId]);
  const pageKey = ((_a = config.storageKeys) == null ? void 0 : _a.answeredIntents) ?? "omniguideAnsweredIntents";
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
    productTypeId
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
const QuestionsErrorState = ({ onRetry }) => /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-state omniguide-cr-state--error" }, /* @__PURE__ */ React.createElement("h3", { className: "omniguide-cr-state__title" }, "Unable to connect"), /* @__PURE__ */ React.createElement("p", { className: "omniguide-cr-state__text" }, "The service is currently unavailable. Please try again in a moment."), /* @__PURE__ */ React.createElement(
  "button",
  {
    type: "button",
    className: "omniguide-cr-state__retry-btn",
    onClick: onRetry
  },
  /* @__PURE__ */ React.createElement("span", null, "Try Again")
));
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
  var _a, _b, _c, _d, _e, _f;
  const DiscoveryQuestionnaire$1 = useComponent("DiscoveryQuestionnaire", DiscoveryQuestionnaire);
  const CategoryResultsPanel$1 = useComponent("CategoryResultsPanel", CategoryResultsPanel);
  const { config, feedbackApi } = useOmniguideContext();
  const t = useT();
  const { trackCategoryRecClick, trackCategoryRecStartOver, trackRecProductClick } = useAnalyticsTracking({ websiteId: config.websiteId });
  const teaserEnabled = !guide && (((_b = (_a = config.features) == null ? void 0 : _a.questionnaireTeaser) == null ? void 0 : _b.categoryGuide) ?? false);
  const resetGuideOnCollapse = ((_d = (_c = config.features) == null ? void 0 : _c.questionnaireTeaser) == null ? void 0 : _d.resetOnCollapse) ?? false;
  const fromSearch = !!guide;
  const fallbackImage = ((_e = config.fallbackImages) == null ? void 0 : _e.product) ?? "";
  const showProductTags = ((_f = config.features) == null ? void 0 : _f.productTags) !== false;
  const containerRef = useRef(null);
  const shouldScrollToTopRef = useRef(false);
  const configCategoryUrl = config.categoryUrl;
  const guideLabel = t("guide.title");
  const markUrl = guideMarkUrl(config.ui);
  const { questions: initialQuestions, categoryData, loading: questionsLoading, hasQuestions: pageHasQuestions, error: questionsError, retry: retryQuestions } = useBCCategoryQuestions(guide ? null : configCategoryUrl);
  const hasQuestions = !!guide || pageHasQuestions;
  const guideSubject = inlineTypeName((guide == null ? void 0 : guide.name) || (categoryData == null ? void 0 : categoryData.productTypeName) || (categoryData == null ? void 0 : categoryData.categoryName) || "match");
  const pageUrl = (categoryData == null ? void 0 : categoryData.categoryUrl) || configCategoryUrl || window.location.pathname;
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
    clearStorage
  } = useBCCategoryWebSocket({
    productTypeId: (guide == null ? void 0 : guide.product_type_id) ?? (categoryData == null ? void 0 : categoryData.productTypeId),
    fromSearch
  });
  const [noQuestions, setNoQuestions] = useState(false);
  const [teaserExpanded, setTeaserExpanded] = useState(false);
  const [teaserCollapsed, setTeaserCollapsed] = useState(false);
  const firstQuestion = initialQuestions.length > 0 ? initialQuestions[0] : null;
  const lastQuestionRef = useRef(null);
  const displayedQuestion = wsQuestion ?? (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.LOADING_FIRST || flowState === FLOW_STATES.SHOWING_FIRST ? firstQuestion : null);
  if (displayedQuestion) lastQuestionRef.current = displayedQuestion;
  const RESULTS_GRACE_MS = 600;
  const [resultsGraceOver, setResultsGraceOver] = useState(false);
  useEffect(() => {
    if (flowState !== FLOW_STATES.LOADING_RESULTS) {
      setResultsGraceOver(false);
      return;
    }
    const id = setTimeout(() => setResultsGraceOver(true), RESULTS_GRACE_MS);
    return () => clearTimeout(id);
  }, [flowState]);
  const holdingForLateQuestion = flowState === FLOW_STATES.LOADING_RESULTS && !resultsGraceOver && !!lastQuestionRef.current;
  const inFlight = flowState === FLOW_STATES.QUESTIONING || flowState === FLOW_STATES.CONNECTING || holdingForLateQuestion;
  const awaitingNextQuestion = inFlight && !wsQuestion && !!lastQuestionRef.current;
  const currentQuestionConv = useMemo(() => {
    if (flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.LOADING_FIRST || flowState === FLOW_STATES.SHOWING_FIRST) {
      return firstQuestion;
    }
    return wsQuestion ?? lastQuestionRef.current;
  }, [flowState, firstQuestion, wsQuestion]);
  const showQuestionnaireConv = useMemo(() => {
    if (!hasQuestions) return false;
    const idleOrFirst = flowState === FLOW_STATES.IDLE || flowState === FLOW_STATES.SHOWING_FIRST;
    const questioning = inFlight && (wsQuestion || lastQuestionRef.current);
    return idleOrFirst && firstQuestion || questioning;
  }, [hasQuestions, flowState, firstQuestion, wsQuestion, inFlight]);
  const showResultsConv = useMemo(() => {
    if (holdingForLateQuestion) return false;
    return flowState === FLOW_STATES.LOADING_RESULTS || flowState === FLOW_STATES.COMPLETE || flowState === FLOW_STATES.ERROR;
  }, [flowState, holdingForLateQuestion]);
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
  const getContainerClassName = () => {
    if (questionsLoading) {
      return "omniguide omniguide-cr-container omniguide-cr-container--loading";
    }
    return "omniguide omniguide-cr-container";
  };
  if (noQuestions && !(categoryData == null ? void 0 : categoryData.shortSeoSummary) && !questionsError) {
    return null;
  }
  if (teaserCollapsed) {
    return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: getContainerClassName() }, /* @__PURE__ */ React.createElement(
      QuestionnaireTeaser,
      {
        classPrefix: "omniguide-cr",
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
    ));
  }
  const askPanelNode = /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-ask omniguide-cr-ask--open" }, /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-ask__header" }, markUrl ? /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-ask__mark", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("img", { className: "omniguide-cr-ask__mark-img", src: markUrl, alt: "" })) : null, /* @__PURE__ */ React.createElement("span", { className: "omniguide-cr-ask__eyebrow" }, guideLabel), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-cr-ask__back",
      onClick: () => onAskClose == null ? void 0 : onAskClose()
    },
    /* @__PURE__ */ React.createElement(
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
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React.createElement("path", { d: "M8.5 3.5L5 7l3.5 3.5" })
    ),
    "Back to the questions"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "omniguide-cr-ask__close",
      "aria-label": "Minimize shopping guide",
      onClick: handleMinimize
    },
    /* @__PURE__ */ React.createElement(
      "svg",
      {
        width: "14",
        height: "14",
        viewBox: "0 0 14 14",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2",
        strokeLinecap: "round",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React.createElement("path", { d: "M3 3l8 8M11 3l-8 8" })
    )
  )), /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-ask__body" }, askPanel));
  const resultsLoading = showResultsConv && (recommendationsLoading || flowState === FLOW_STATES.LOADING_RESULTS);
  const questionnaireContent = /* @__PURE__ */ React.createElement(React.Fragment, null, questionsLoading && /* @__PURE__ */ React.createElement(CategoryQuestionSkeleton, null), !questionsLoading && questionsError && !hasQuestions && /* @__PURE__ */ React.createElement(QuestionsErrorState, { onRetry: retryQuestions }), !questionsLoading && noQuestions && !questionsError && (categoryData == null ? void 0 : categoryData.shortSeoSummary) && /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "omniguide-cr-seo-summary",
      dangerouslySetInnerHTML: { __html: purify.sanitize(formatSeoSummary(categoryData.shortSeoSummary)) }
    }
  ), !questionsLoading && (showQuestionnaireConv && currentQuestionConv || resultsLoading) && /* @__PURE__ */ React.createElement(
    DiscoveryQuestionnaire$1,
    {
      question: resultsLoading ? void 0 : currentQuestionConv,
      loading: resultsLoading ? { title: t("guide.finding", { subject: guideSubject }), status: getStatusMessage() ?? void 0 } : void 0,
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
      onClose: handleMinimize,
      privacyBlurb: t("fit.privacyBlurb")
    }
  ), !questionsLoading && !showQuestionnaireConv && !showResultsConv && !lastQuestionRef.current && (flowState === FLOW_STATES.CONNECTING || flowState === FLOW_STATES.QUESTIONING && !wsQuestion) && /* @__PURE__ */ React.createElement("div", { className: "omniguide-cr-questionnaire omniguide-cr-questionnaire--placeholder" }, /* @__PURE__ */ React.createElement(CategoryQuestionSkeleton, null)));
  const showTeaser = teaserEnabled && !teaserExpanded && flowState === FLOW_STATES.IDLE && !showResultsConv && hasQuestions;
  return /* @__PURE__ */ React.createElement("div", { ref: containerRef, className: getContainerClassName() }, askActive && !showResultsConv ? askPanelNode : showTeaser ? /* @__PURE__ */ React.createElement(
    QuestionnaireTeaser,
    {
      classPrefix: "omniguide-cr",
      ...teaserCopy,
      onExpand: () => setTeaserExpanded(true),
      onAsk: handleAsk,
      collapsed: teaserCollapsed,
      onToggleCollapse: handleMinimize
    },
    questionnaireContent
  ) : questionnaireContent, showResultsConv && !resultsLoading && /* @__PURE__ */ React.createElement(
    CategoryResultsPanel$1,
    {
      recommendations,
      introText: resultsIntro ?? void 0,
      categoryName: (categoryData == null ? void 0 : categoryData.productTypeName) || (categoryData == null ? void 0 : categoryData.categoryName),
      brandLabel: guideLabel,
      basedOnLabel: t("guide.basedOn"),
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
      onClose: handleMinimize,
      fallbackImage,
      onProductClick: handleProductClick,
      onStartOver: () => {
        trackCategoryRecStartOver();
      },
      onFeedbackSubmit: handleFeedbackSubmit,
      showProductTags,
      isPreview: previewActive
    }
  ));
}
export {
  BCCategoryRecommendations as B,
  CategoryQuestionSkeleton as C,
  ProductTag as P,
  SurfaceRoot as S,
  buildTeaserCopy as b,
  localizedTagValue as l
};
