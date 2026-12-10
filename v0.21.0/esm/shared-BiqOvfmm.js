import { aG as getPostHog, m as reportAnalyticsAdapterThrew } from "./shared-5diNkFZl.js";
function createPostHogAnalyticsAdapter() {
  return {
    track(eventName, properties) {
      try {
        const posthog = getPostHog();
        if (typeof (posthog == null ? void 0 : posthog.capture) !== "function") return false;
        posthog.capture(eventName, properties ?? {});
        return true;
      } catch (error) {
        reportAnalyticsAdapterThrew(eventName, error);
        return false;
      }
    },
    // Ready once `capture` exists. The store's snippet stub already has one: it
    // queues each call and replays it when the library loads, so a capture on
    // the stub is a real hand-off. Not ready only before the snippet has run.
    isReady: () => {
      var _a;
      return typeof ((_a = getPostHog()) == null ? void 0 : _a.capture) === "function";
    }
  };
}
function resolveAnalyticsAdapter(userConfig) {
  var _a;
  if (userConfig.analyticsAdapter) return userConfig.analyticsAdapter;
  if (((_a = userConfig.analytics) == null ? void 0 : _a.posthog) === true) return createPostHogAnalyticsAdapter();
  return void 0;
}
export {
  resolveAnalyticsAdapter as r
};
