import { l as logger, n as nativeFetch } from "./shared-DlDvJU4R.js";
import { b as getCurrentPage, bn as readNdjson, ba as parseAndValidateMessage } from "./shared-yaCun8cj.js";
class ProductGuideStream {
  constructor(config) {
    this.config = config;
    this.sku = "";
    this.open = false;
    this.inFlight = null;
    this.sessionId = config.sessionId ?? "";
  }
  async connect() {
    var _a, _b;
    this.open = true;
    (_b = (_a = this.config).onStatusChange) == null ? void 0 : _b.call(_a, "connected");
  }
  disconnect() {
    var _a, _b, _c;
    (_a = this.inFlight) == null ? void 0 : _a.abort();
    this.inFlight = null;
    this.open = false;
    (_c = (_b = this.config).onStatusChange) == null ? void 0 : _c.call(_b, "disconnected");
  }
  isConnected() {
    return this.open;
  }
  setOnSessionIdUpdate(callback) {
    this.onSessionIdUpdate = callback;
  }
  sendStartMessage(sku, firstAnswer) {
    this.sku = sku;
    const first = firstAnswer ? { question_id: firstAnswer.questionId, answer_id: firstAnswer.answerId, answer_text: firstAnswer.answerText } : void 0;
    this.turn({ type: "start", first_answer: first });
  }
  sendResumeMessage(sku, answeredIntents = {}) {
    this.sku = sku;
    this.turn({ type: "resume", answered_intents: answeredIntents });
  }
  /** The server applies the answer to the walk it holds for the page; a fitment pick is its label, with no id. */
  sendAnswerMessage(questionId, answerId, answerText) {
    this.turn({ type: "answer", question_id: questionId, answer_id: answerId, answer_text: answerText });
  }
  /** Forget the gear the shopper named and every fit fact, for the whole session (SOI-3226). */
  sendClearFactMessage() {
    this.turn({ type: "clear_fact" });
  }
  /**
   * A turn still streaming is cancelled, here and on the server: only the newest turn's frames are shown. A turn that
   * ends on its own reports `idle`, so a caller waiting on a frame the server never sent is not left waiting.
   */
  turn(body) {
    var _a;
    (_a = this.inFlight) == null ? void 0 : _a.abort();
    const controller = new AbortController();
    this.inFlight = controller;
    this.post(body, controller.signal).catch((err) => {
      var _a2, _b;
      if (controller.signal.aborted) return;
      logger.warn("[ProductGuideStream] request failed:", err.message);
      (_b = (_a2 = this.config).onError) == null ? void 0 : _b.call(_a2, err);
    }).finally(() => {
      var _a2, _b;
      if (this.inFlight !== controller) return;
      this.inFlight = null;
      (_b = (_a2 = this.config).onStatusChange) == null ? void 0 : _b.call(_a2, "idle");
    });
  }
  async post(body, signal) {
    const url = `${new URL(this.config.apiBaseUrl).origin}/api/v1/product-guide/${encodeURIComponent(this.sessionId)}`;
    const res = await nativeFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...body,
        sku: this.sku,
        website_code: this.config.websiteCode,
        current_page: getCurrentPage()
      }),
      signal
    });
    if (!res.ok || !res.body) throw new Error(`product guide HTTP ${res.status}`);
    await readNdjson(res.body, signal, (line) => this.dispatch(line));
  }
  dispatch(line) {
    var _a, _b, _c;
    const msg = parseAndValidateMessage(line);
    if (!msg) return;
    if (msg.type === "session_id" && typeof msg["session_id"] === "string" && msg["session_id"]) {
      this.sessionId = msg["session_id"];
      (_a = this.onSessionIdUpdate) == null ? void 0 : _a.call(this, msg["session_id"]);
    }
    (_c = (_b = this.config).onMessage) == null ? void 0 : _c.call(_b, msg);
  }
}
export {
  ProductGuideStream as P
};
