import { l as logger, n as nativeFetch, A as API_ENDPOINTS, c as createScopedLogger, K as LATENCY, ad as primarySubtag, a3 as getLocale, an as cleanMessage, ao as lookupOverride, e as dropsCents, D as DEFAULT_STORAGE_KEYS, a2 as getExperimentArm, ap as DEFAULT_LOCALE } from "./shared-DlDvJU4R.js";
import { e as en } from "./shared-THrOGoKH.js";
function heldGear(...lists) {
  const byQuestion = /* @__PURE__ */ new Map();
  for (const filter of lists.flat()) {
    if ((filter == null ? void 0 : filter.clearable) && filter.value) byQuestion.set(filter.cfq_question_id, filter);
  }
  return [...byQuestion.values()];
}
function pick(raw, keys) {
  for (const k of keys) {
    if (raw[k] !== void 0 && raw[k] !== null) return raw[k];
  }
  return void 0;
}
function pickString(raw, keys) {
  const v = pick(raw, keys);
  return typeof v === "string" && v.trim() ? v : void 0;
}
function pickNumber(raw, keys) {
  const v = pick(raw, keys);
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return void 0;
}
function pickBullets(raw, keys) {
  const v = pick(raw, keys);
  if (!Array.isArray(v)) return void 0;
  const out = v.map((item) => {
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") {
      const o = item;
      const s = o["text"] ?? o["label"] ?? o["value"];
      return typeof s === "string" ? s.trim() : "";
    }
    return "";
  }).filter((s) => !!s);
  return out.length ? out : void 0;
}
function pickReasons(raw, keys) {
  const v = pick(raw, keys);
  if (!Array.isArray(v)) return void 0;
  const out = [];
  for (const item of v) {
    if (!item || typeof item !== "object") continue;
    const o = item;
    const label = o["label"] ?? o["k"] ?? o["key"] ?? o["name"];
    const value = o["value"] ?? o["v"] ?? o["text"];
    if (typeof label === "string" && typeof value === "string" && label.trim() && value.trim()) {
      out.push({ label: label.trim(), value: value.trim() });
    }
  }
  return out.length ? out : void 0;
}
function normalizeRecommendedProduct(raw) {
  const sku = pickString(raw, ["sku", "SKU"]) ?? "";
  const rank = pickNumber(raw, ["rank"]);
  const summary = pickString(raw, ["summary", "why", "one_liner", "oneLiner", "headline", "statement"]);
  const bullets = pickBullets(raw, ["bullets", "why_bullets", "whyBullets", "highlights", "callouts"]);
  const detail = pickString(raw, ["detail", "why_more", "whyMore", "explanation", "details", "long_explanation"]);
  const reasons = pickReasons(raw, ["reasons", "tags", "attributes", "reason_tags", "reasonTags", "spec_highlights"]);
  return {
    ...raw,
    sku,
    ...rank !== void 0 ? { rank } : {},
    ...summary !== void 0 ? { summary } : {},
    ...bullets !== void 0 ? { bullets } : {},
    ...detail !== void 0 ? { detail } : {},
    ...reasons !== void 0 ? { reasons } : {}
  };
}
function normalizeRecommendedProducts(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((p) => normalizeRecommendedProduct(p ?? {}));
}
const RECOMMENDATIONS_EVENT = "omniguide:recommendations";
function emitRecommendations(payload) {
  if (typeof window === "undefined") return;
  window[LAST_KEY] = payload;
  window.dispatchEvent(new CustomEvent(RECOMMENDATIONS_EVENT, { detail: payload }));
}
const LAST_KEY = "__omniguideLastRecommendations";
function getLastRecommendations() {
  if (typeof window === "undefined") return null;
  return window[LAST_KEY] ?? null;
}
function onRecommendations(handler) {
  if (typeof window === "undefined") return () => {
  };
  const listener = (e) => {
    const detail = e.detail;
    if (detail) handler(detail);
  };
  window.addEventListener(RECOMMENDATIONS_EVENT, listener);
  return () => window.removeEventListener(RECOMMENDATIONS_EVENT, listener);
}
class OmniguideError extends Error {
  constructor(code, message, options) {
    super(message);
    this.name = "OmniguideError";
    this.code = code;
    this.cause = options == null ? void 0 : options.cause;
    this.context = options == null ? void 0 : options.context;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, OmniguideError);
    }
  }
}
class WebSocketError extends OmniguideError {
  constructor(message, options) {
    super("WEBSOCKET_ERROR", message, options);
    this.name = "WebSocketError";
    this.readyState = options == null ? void 0 : options.readyState;
    this.url = options == null ? void 0 : options.url;
    this.closeCode = options == null ? void 0 : options.closeCode;
    this.closeReason = options == null ? void 0 : options.closeReason;
  }
}
class ConnectionTimeoutError extends WebSocketError {
  constructor(url, timeoutMs) {
    super(`Connection to ${url} timed out after ${timeoutMs}ms`, {
      context: { url, timeoutMs },
      url
    });
    this.name = "ConnectionTimeoutError";
  }
}
class MaxReconnectsError extends WebSocketError {
  constructor(attempts) {
    super(`Maximum reconnection attempts (${attempts}) exceeded`, {
      context: { attempts }
    });
    this.name = "MaxReconnectsError";
  }
}
class APIError extends OmniguideError {
  constructor(message, options) {
    super("API_ERROR", message, options);
    this.name = "APIError";
    this.status = options == null ? void 0 : options.status;
    this.statusText = options == null ? void 0 : options.statusText;
    this.url = options == null ? void 0 : options.url;
  }
}
class APITimeoutError extends APIError {
  constructor(url, timeoutMs) {
    super(`API request to ${url} timed out after ${timeoutMs}ms`, {
      context: { url, timeoutMs },
      url
    });
    this.name = "APITimeoutError";
  }
}
class PlatformNotInitializedError extends OmniguideError {
  constructor(platformName) {
    super(
      "PLATFORM_NOT_INITIALIZED",
      `Platform adapter${platformName ? ` (${platformName})` : ""} is not initialized`,
      { context: { platformName } }
    );
    this.name = "PlatformNotInitializedError";
  }
}
class ConfigurationError extends OmniguideError {
  constructor(message, context) {
    super("CONFIGURATION_ERROR", message, { context });
    this.name = "ConfigurationError";
  }
}
class StorageError extends OmniguideError {
  constructor(message, cause) {
    super("STORAGE_ERROR", message, { cause });
    this.name = "StorageError";
  }
}
class SdkParseError extends OmniguideError {
  constructor(endpoint, zodError) {
    super("SDK_PARSE_ERROR", `[Omniguide] Failed to parse ${endpoint} response`, {
      context: { endpoint }
    });
    this.name = "SdkParseError";
    this.endpoint = endpoint;
    this.zodError = zodError;
  }
}
function isOmniguideError(error) {
  return error instanceof OmniguideError;
}
function wrapError(error, defaultMessage = "An unknown error occurred") {
  if (error instanceof OmniguideError) {
    return error;
  }
  if (error instanceof Error) {
    return new OmniguideError("UNKNOWN_ERROR", error.message, { cause: error });
  }
  return new OmniguideError("UNKNOWN_ERROR", defaultMessage, {
    context: { originalError: String(error) }
  });
}
let override = null;
function setCurrentPageOverride(url) {
  override = url;
}
function getCurrentPage() {
  if (override) return override;
  return typeof window !== "undefined" ? window.location.href : "";
}
function isCurrentPage(url) {
  const page = getCurrentPage();
  if (!page) return false;
  try {
    const here = new URL(page);
    const there = new URL(url, here);
    return there.origin === here.origin && there.pathname === here.pathname && [...there.searchParams].every(([key, value]) => here.searchParams.get(key) === value);
  } catch {
    return false;
  }
}
var util;
(function(util2) {
  util2.assertEqual = (_) => {
  };
  function assertIs(_arg) {
  }
  util2.assertIs = assertIs;
  function assertNever(_x) {
    throw new Error();
  }
  util2.assertNever = assertNever;
  util2.arrayToEnum = (items) => {
    const obj = {};
    for (const item of items) {
      obj[item] = item;
    }
    return obj;
  };
  util2.getValidEnumValues = (obj) => {
    const validKeys = util2.objectKeys(obj).filter((k) => typeof obj[obj[k]] !== "number");
    const filtered = {};
    for (const k of validKeys) {
      filtered[k] = obj[k];
    }
    return util2.objectValues(filtered);
  };
  util2.objectValues = (obj) => {
    return util2.objectKeys(obj).map(function(e) {
      return obj[e];
    });
  };
  util2.objectKeys = typeof Object.keys === "function" ? (obj) => Object.keys(obj) : (object) => {
    const keys = [];
    for (const key in object) {
      if (Object.prototype.hasOwnProperty.call(object, key)) {
        keys.push(key);
      }
    }
    return keys;
  };
  util2.find = (arr, checker) => {
    for (const item of arr) {
      if (checker(item))
        return item;
    }
    return void 0;
  };
  util2.isInteger = typeof Number.isInteger === "function" ? (val) => Number.isInteger(val) : (val) => typeof val === "number" && Number.isFinite(val) && Math.floor(val) === val;
  function joinValues(array, separator = " | ") {
    return array.map((val) => typeof val === "string" ? `'${val}'` : val).join(separator);
  }
  util2.joinValues = joinValues;
  util2.jsonStringifyReplacer = (_, value) => {
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  };
})(util || (util = {}));
var objectUtil;
(function(objectUtil2) {
  objectUtil2.mergeShapes = (first, second) => {
    return {
      ...first,
      ...second
      // second overwrites first
    };
  };
})(objectUtil || (objectUtil = {}));
const ZodParsedType = util.arrayToEnum([
  "string",
  "nan",
  "number",
  "integer",
  "float",
  "boolean",
  "date",
  "bigint",
  "symbol",
  "function",
  "undefined",
  "null",
  "array",
  "object",
  "unknown",
  "promise",
  "void",
  "never",
  "map",
  "set"
]);
const getParsedType = (data) => {
  const t = typeof data;
  switch (t) {
    case "undefined":
      return ZodParsedType.undefined;
    case "string":
      return ZodParsedType.string;
    case "number":
      return Number.isNaN(data) ? ZodParsedType.nan : ZodParsedType.number;
    case "boolean":
      return ZodParsedType.boolean;
    case "function":
      return ZodParsedType.function;
    case "bigint":
      return ZodParsedType.bigint;
    case "symbol":
      return ZodParsedType.symbol;
    case "object":
      if (Array.isArray(data)) {
        return ZodParsedType.array;
      }
      if (data === null) {
        return ZodParsedType.null;
      }
      if (data.then && typeof data.then === "function" && data.catch && typeof data.catch === "function") {
        return ZodParsedType.promise;
      }
      if (typeof Map !== "undefined" && data instanceof Map) {
        return ZodParsedType.map;
      }
      if (typeof Set !== "undefined" && data instanceof Set) {
        return ZodParsedType.set;
      }
      if (typeof Date !== "undefined" && data instanceof Date) {
        return ZodParsedType.date;
      }
      return ZodParsedType.object;
    default:
      return ZodParsedType.unknown;
  }
};
const ZodIssueCode = util.arrayToEnum([
  "invalid_type",
  "invalid_literal",
  "custom",
  "invalid_union",
  "invalid_union_discriminator",
  "invalid_enum_value",
  "unrecognized_keys",
  "invalid_arguments",
  "invalid_return_type",
  "invalid_date",
  "invalid_string",
  "too_small",
  "too_big",
  "invalid_intersection_types",
  "not_multiple_of",
  "not_finite"
]);
class ZodError extends Error {
  get errors() {
    return this.issues;
  }
  constructor(issues) {
    super();
    this.issues = [];
    this.addIssue = (sub) => {
      this.issues = [...this.issues, sub];
    };
    this.addIssues = (subs = []) => {
      this.issues = [...this.issues, ...subs];
    };
    const actualProto = new.target.prototype;
    if (Object.setPrototypeOf) {
      Object.setPrototypeOf(this, actualProto);
    } else {
      this.__proto__ = actualProto;
    }
    this.name = "ZodError";
    this.issues = issues;
  }
  format(_mapper) {
    const mapper = _mapper || function(issue) {
      return issue.message;
    };
    const fieldErrors = { _errors: [] };
    const processError = (error) => {
      for (const issue of error.issues) {
        if (issue.code === "invalid_union") {
          issue.unionErrors.map(processError);
        } else if (issue.code === "invalid_return_type") {
          processError(issue.returnTypeError);
        } else if (issue.code === "invalid_arguments") {
          processError(issue.argumentsError);
        } else if (issue.path.length === 0) {
          fieldErrors._errors.push(mapper(issue));
        } else {
          let curr = fieldErrors;
          let i = 0;
          while (i < issue.path.length) {
            const el = issue.path[i];
            const terminal = i === issue.path.length - 1;
            if (!terminal) {
              curr[el] = curr[el] || { _errors: [] };
            } else {
              curr[el] = curr[el] || { _errors: [] };
              curr[el]._errors.push(mapper(issue));
            }
            curr = curr[el];
            i++;
          }
        }
      }
    };
    processError(this);
    return fieldErrors;
  }
  static assert(value) {
    if (!(value instanceof ZodError)) {
      throw new Error(`Not a ZodError: ${value}`);
    }
  }
  toString() {
    return this.message;
  }
  get message() {
    return JSON.stringify(this.issues, util.jsonStringifyReplacer, 2);
  }
  get isEmpty() {
    return this.issues.length === 0;
  }
  flatten(mapper = (issue) => issue.message) {
    const fieldErrors = {};
    const formErrors = [];
    for (const sub of this.issues) {
      if (sub.path.length > 0) {
        const firstEl = sub.path[0];
        fieldErrors[firstEl] = fieldErrors[firstEl] || [];
        fieldErrors[firstEl].push(mapper(sub));
      } else {
        formErrors.push(mapper(sub));
      }
    }
    return { formErrors, fieldErrors };
  }
  get formErrors() {
    return this.flatten();
  }
}
ZodError.create = (issues) => {
  const error = new ZodError(issues);
  return error;
};
const errorMap = (issue, _ctx) => {
  let message;
  switch (issue.code) {
    case ZodIssueCode.invalid_type:
      if (issue.received === ZodParsedType.undefined) {
        message = "Required";
      } else {
        message = `Expected ${issue.expected}, received ${issue.received}`;
      }
      break;
    case ZodIssueCode.invalid_literal:
      message = `Invalid literal value, expected ${JSON.stringify(issue.expected, util.jsonStringifyReplacer)}`;
      break;
    case ZodIssueCode.unrecognized_keys:
      message = `Unrecognized key(s) in object: ${util.joinValues(issue.keys, ", ")}`;
      break;
    case ZodIssueCode.invalid_union:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_union_discriminator:
      message = `Invalid discriminator value. Expected ${util.joinValues(issue.options)}`;
      break;
    case ZodIssueCode.invalid_enum_value:
      message = `Invalid enum value. Expected ${util.joinValues(issue.options)}, received '${issue.received}'`;
      break;
    case ZodIssueCode.invalid_arguments:
      message = `Invalid function arguments`;
      break;
    case ZodIssueCode.invalid_return_type:
      message = `Invalid function return type`;
      break;
    case ZodIssueCode.invalid_date:
      message = `Invalid date`;
      break;
    case ZodIssueCode.invalid_string:
      if (typeof issue.validation === "object") {
        if ("includes" in issue.validation) {
          message = `Invalid input: must include "${issue.validation.includes}"`;
          if (typeof issue.validation.position === "number") {
            message = `${message} at one or more positions greater than or equal to ${issue.validation.position}`;
          }
        } else if ("startsWith" in issue.validation) {
          message = `Invalid input: must start with "${issue.validation.startsWith}"`;
        } else if ("endsWith" in issue.validation) {
          message = `Invalid input: must end with "${issue.validation.endsWith}"`;
        } else {
          util.assertNever(issue.validation);
        }
      } else if (issue.validation !== "regex") {
        message = `Invalid ${issue.validation}`;
      } else {
        message = "Invalid";
      }
      break;
    case ZodIssueCode.too_small:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `more than`} ${issue.minimum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? "exactly" : issue.inclusive ? `at least` : `over`} ${issue.minimum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "bigint")
        message = `Number must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${issue.minimum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly equal to ` : issue.inclusive ? `greater than or equal to ` : `greater than `}${new Date(Number(issue.minimum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.too_big:
      if (issue.type === "array")
        message = `Array must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `less than`} ${issue.maximum} element(s)`;
      else if (issue.type === "string")
        message = `String must contain ${issue.exact ? `exactly` : issue.inclusive ? `at most` : `under`} ${issue.maximum} character(s)`;
      else if (issue.type === "number")
        message = `Number must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "bigint")
        message = `BigInt must be ${issue.exact ? `exactly` : issue.inclusive ? `less than or equal to` : `less than`} ${issue.maximum}`;
      else if (issue.type === "date")
        message = `Date must be ${issue.exact ? `exactly` : issue.inclusive ? `smaller than or equal to` : `smaller than`} ${new Date(Number(issue.maximum))}`;
      else
        message = "Invalid input";
      break;
    case ZodIssueCode.custom:
      message = `Invalid input`;
      break;
    case ZodIssueCode.invalid_intersection_types:
      message = `Intersection results could not be merged`;
      break;
    case ZodIssueCode.not_multiple_of:
      message = `Number must be a multiple of ${issue.multipleOf}`;
      break;
    case ZodIssueCode.not_finite:
      message = "Number must be finite";
      break;
    default:
      message = _ctx.defaultError;
      util.assertNever(issue);
  }
  return { message };
};
let overrideErrorMap = errorMap;
function getErrorMap() {
  return overrideErrorMap;
}
const makeIssue = (params) => {
  const { data, path, errorMaps, issueData } = params;
  const fullPath = [...path, ...issueData.path || []];
  const fullIssue = {
    ...issueData,
    path: fullPath
  };
  if (issueData.message !== void 0) {
    return {
      ...issueData,
      path: fullPath,
      message: issueData.message
    };
  }
  let errorMessage = "";
  const maps = errorMaps.filter((m) => !!m).slice().reverse();
  for (const map of maps) {
    errorMessage = map(fullIssue, { data, defaultError: errorMessage }).message;
  }
  return {
    ...issueData,
    path: fullPath,
    message: errorMessage
  };
};
function addIssueToContext(ctx, issueData) {
  const overrideMap = getErrorMap();
  const issue = makeIssue({
    issueData,
    data: ctx.data,
    path: ctx.path,
    errorMaps: [
      ctx.common.contextualErrorMap,
      // contextual error map is first priority
      ctx.schemaErrorMap,
      // then schema-bound map if available
      overrideMap,
      // then global override map
      overrideMap === errorMap ? void 0 : errorMap
      // then global default map
    ].filter((x) => !!x)
  });
  ctx.common.issues.push(issue);
}
class ParseStatus {
  constructor() {
    this.value = "valid";
  }
  dirty() {
    if (this.value === "valid")
      this.value = "dirty";
  }
  abort() {
    if (this.value !== "aborted")
      this.value = "aborted";
  }
  static mergeArray(status, results) {
    const arrayValue = [];
    for (const s of results) {
      if (s.status === "aborted")
        return INVALID;
      if (s.status === "dirty")
        status.dirty();
      arrayValue.push(s.value);
    }
    return { status: status.value, value: arrayValue };
  }
  static async mergeObjectAsync(status, pairs) {
    const syncPairs = [];
    for (const pair of pairs) {
      const key = await pair.key;
      const value = await pair.value;
      syncPairs.push({
        key,
        value
      });
    }
    return ParseStatus.mergeObjectSync(status, syncPairs);
  }
  static mergeObjectSync(status, pairs) {
    const finalObject = {};
    for (const pair of pairs) {
      const { key, value } = pair;
      if (key.status === "aborted")
        return INVALID;
      if (value.status === "aborted")
        return INVALID;
      if (key.status === "dirty")
        status.dirty();
      if (value.status === "dirty")
        status.dirty();
      if (key.value !== "__proto__" && (typeof value.value !== "undefined" || pair.alwaysSet)) {
        finalObject[key.value] = value.value;
      }
    }
    return { status: status.value, value: finalObject };
  }
}
const INVALID = Object.freeze({
  status: "aborted"
});
const DIRTY = (value) => ({ status: "dirty", value });
const OK = (value) => ({ status: "valid", value });
const isAborted = (x) => x.status === "aborted";
const isDirty = (x) => x.status === "dirty";
const isValid = (x) => x.status === "valid";
const isAsync = (x) => typeof Promise !== "undefined" && x instanceof Promise;
var errorUtil;
(function(errorUtil2) {
  errorUtil2.errToObj = (message) => typeof message === "string" ? { message } : message || {};
  errorUtil2.toString = (message) => typeof message === "string" ? message : message == null ? void 0 : message.message;
})(errorUtil || (errorUtil = {}));
class ParseInputLazyPath {
  constructor(parent, value, path, key) {
    this._cachedPath = [];
    this.parent = parent;
    this.data = value;
    this._path = path;
    this._key = key;
  }
  get path() {
    if (!this._cachedPath.length) {
      if (Array.isArray(this._key)) {
        this._cachedPath.push(...this._path, ...this._key);
      } else {
        this._cachedPath.push(...this._path, this._key);
      }
    }
    return this._cachedPath;
  }
}
const handleResult = (ctx, result) => {
  if (isValid(result)) {
    return { success: true, data: result.value };
  } else {
    if (!ctx.common.issues.length) {
      throw new Error("Validation failed but no issues detected.");
    }
    return {
      success: false,
      get error() {
        if (this._error)
          return this._error;
        const error = new ZodError(ctx.common.issues);
        this._error = error;
        return this._error;
      }
    };
  }
};
function processCreateParams(params) {
  if (!params)
    return {};
  const { errorMap: errorMap2, invalid_type_error, required_error, description } = params;
  if (errorMap2 && (invalid_type_error || required_error)) {
    throw new Error(`Can't use "invalid_type_error" or "required_error" in conjunction with custom error map.`);
  }
  if (errorMap2)
    return { errorMap: errorMap2, description };
  const customMap = (iss, ctx) => {
    const { message } = params;
    if (iss.code === "invalid_enum_value") {
      return { message: message ?? ctx.defaultError };
    }
    if (typeof ctx.data === "undefined") {
      return { message: message ?? required_error ?? ctx.defaultError };
    }
    if (iss.code !== "invalid_type")
      return { message: ctx.defaultError };
    return { message: message ?? invalid_type_error ?? ctx.defaultError };
  };
  return { errorMap: customMap, description };
}
class ZodType {
  get description() {
    return this._def.description;
  }
  _getType(input) {
    return getParsedType(input.data);
  }
  _getOrReturnCtx(input, ctx) {
    return ctx || {
      common: input.parent.common,
      data: input.data,
      parsedType: getParsedType(input.data),
      schemaErrorMap: this._def.errorMap,
      path: input.path,
      parent: input.parent
    };
  }
  _processInputParams(input) {
    return {
      status: new ParseStatus(),
      ctx: {
        common: input.parent.common,
        data: input.data,
        parsedType: getParsedType(input.data),
        schemaErrorMap: this._def.errorMap,
        path: input.path,
        parent: input.parent
      }
    };
  }
  _parseSync(input) {
    const result = this._parse(input);
    if (isAsync(result)) {
      throw new Error("Synchronous parse encountered promise.");
    }
    return result;
  }
  _parseAsync(input) {
    const result = this._parse(input);
    return Promise.resolve(result);
  }
  parse(data, params) {
    const result = this.safeParse(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  safeParse(data, params) {
    const ctx = {
      common: {
        issues: [],
        async: (params == null ? void 0 : params.async) ?? false,
        contextualErrorMap: params == null ? void 0 : params.errorMap
      },
      path: (params == null ? void 0 : params.path) || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const result = this._parseSync({ data, path: ctx.path, parent: ctx });
    return handleResult(ctx, result);
  }
  "~validate"(data) {
    var _a, _b;
    const ctx = {
      common: {
        issues: [],
        async: !!this["~standard"].async
      },
      path: [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    if (!this["~standard"].async) {
      try {
        const result = this._parseSync({ data, path: [], parent: ctx });
        return isValid(result) ? {
          value: result.value
        } : {
          issues: ctx.common.issues
        };
      } catch (err) {
        if ((_b = (_a = err == null ? void 0 : err.message) == null ? void 0 : _a.toLowerCase()) == null ? void 0 : _b.includes("encountered")) {
          this["~standard"].async = true;
        }
        ctx.common = {
          issues: [],
          async: true
        };
      }
    }
    return this._parseAsync({ data, path: [], parent: ctx }).then((result) => isValid(result) ? {
      value: result.value
    } : {
      issues: ctx.common.issues
    });
  }
  async parseAsync(data, params) {
    const result = await this.safeParseAsync(data, params);
    if (result.success)
      return result.data;
    throw result.error;
  }
  async safeParseAsync(data, params) {
    const ctx = {
      common: {
        issues: [],
        contextualErrorMap: params == null ? void 0 : params.errorMap,
        async: true
      },
      path: (params == null ? void 0 : params.path) || [],
      schemaErrorMap: this._def.errorMap,
      parent: null,
      data,
      parsedType: getParsedType(data)
    };
    const maybeAsyncResult = this._parse({ data, path: ctx.path, parent: ctx });
    const result = await (isAsync(maybeAsyncResult) ? maybeAsyncResult : Promise.resolve(maybeAsyncResult));
    return handleResult(ctx, result);
  }
  refine(check, message) {
    const getIssueProperties = (val) => {
      if (typeof message === "string" || typeof message === "undefined") {
        return { message };
      } else if (typeof message === "function") {
        return message(val);
      } else {
        return message;
      }
    };
    return this._refinement((val, ctx) => {
      const result = check(val);
      const setError = () => ctx.addIssue({
        code: ZodIssueCode.custom,
        ...getIssueProperties(val)
      });
      if (typeof Promise !== "undefined" && result instanceof Promise) {
        return result.then((data) => {
          if (!data) {
            setError();
            return false;
          } else {
            return true;
          }
        });
      }
      if (!result) {
        setError();
        return false;
      } else {
        return true;
      }
    });
  }
  refinement(check, refinementData) {
    return this._refinement((val, ctx) => {
      if (!check(val)) {
        ctx.addIssue(typeof refinementData === "function" ? refinementData(val, ctx) : refinementData);
        return false;
      } else {
        return true;
      }
    });
  }
  _refinement(refinement) {
    return new ZodEffects({
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "refinement", refinement }
    });
  }
  superRefine(refinement) {
    return this._refinement(refinement);
  }
  constructor(def) {
    this.spa = this.safeParseAsync;
    this._def = def;
    this.parse = this.parse.bind(this);
    this.safeParse = this.safeParse.bind(this);
    this.parseAsync = this.parseAsync.bind(this);
    this.safeParseAsync = this.safeParseAsync.bind(this);
    this.spa = this.spa.bind(this);
    this.refine = this.refine.bind(this);
    this.refinement = this.refinement.bind(this);
    this.superRefine = this.superRefine.bind(this);
    this.optional = this.optional.bind(this);
    this.nullable = this.nullable.bind(this);
    this.nullish = this.nullish.bind(this);
    this.array = this.array.bind(this);
    this.promise = this.promise.bind(this);
    this.or = this.or.bind(this);
    this.and = this.and.bind(this);
    this.transform = this.transform.bind(this);
    this.brand = this.brand.bind(this);
    this.default = this.default.bind(this);
    this.catch = this.catch.bind(this);
    this.describe = this.describe.bind(this);
    this.pipe = this.pipe.bind(this);
    this.readonly = this.readonly.bind(this);
    this.isNullable = this.isNullable.bind(this);
    this.isOptional = this.isOptional.bind(this);
    this["~standard"] = {
      version: 1,
      vendor: "zod",
      validate: (data) => this["~validate"](data)
    };
  }
  optional() {
    return ZodOptional.create(this, this._def);
  }
  nullable() {
    return ZodNullable.create(this, this._def);
  }
  nullish() {
    return this.nullable().optional();
  }
  array() {
    return ZodArray.create(this);
  }
  promise() {
    return ZodPromise.create(this, this._def);
  }
  or(option) {
    return ZodUnion.create([this, option], this._def);
  }
  and(incoming) {
    return ZodIntersection.create(this, incoming, this._def);
  }
  transform(transform) {
    return new ZodEffects({
      ...processCreateParams(this._def),
      schema: this,
      typeName: ZodFirstPartyTypeKind.ZodEffects,
      effect: { type: "transform", transform }
    });
  }
  default(def) {
    const defaultValueFunc = typeof def === "function" ? def : () => def;
    return new ZodDefault({
      ...processCreateParams(this._def),
      innerType: this,
      defaultValue: defaultValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodDefault
    });
  }
  brand() {
    return new ZodBranded({
      typeName: ZodFirstPartyTypeKind.ZodBranded,
      type: this,
      ...processCreateParams(this._def)
    });
  }
  catch(def) {
    const catchValueFunc = typeof def === "function" ? def : () => def;
    return new ZodCatch({
      ...processCreateParams(this._def),
      innerType: this,
      catchValue: catchValueFunc,
      typeName: ZodFirstPartyTypeKind.ZodCatch
    });
  }
  describe(description) {
    const This = this.constructor;
    return new This({
      ...this._def,
      description
    });
  }
  pipe(target) {
    return ZodPipeline.create(this, target);
  }
  readonly() {
    return ZodReadonly.create(this);
  }
  isOptional() {
    return this.safeParse(void 0).success;
  }
  isNullable() {
    return this.safeParse(null).success;
  }
}
const cuidRegex = /^c[^\s-]{8,}$/i;
const cuid2Regex = /^[0-9a-z]+$/;
const ulidRegex = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
const uuidRegex = /^[0-9a-fA-F]{8}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{4}\b-[0-9a-fA-F]{12}$/i;
const nanoidRegex = /^[a-z0-9_-]{21}$/i;
const jwtRegex = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]*$/;
const durationRegex = /^[-+]?P(?!$)(?:(?:[-+]?\d+Y)|(?:[-+]?\d+[.,]\d+Y$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:(?:[-+]?\d+W)|(?:[-+]?\d+[.,]\d+W$))?(?:(?:[-+]?\d+D)|(?:[-+]?\d+[.,]\d+D$))?(?:T(?=[\d+-])(?:(?:[-+]?\d+H)|(?:[-+]?\d+[.,]\d+H$))?(?:(?:[-+]?\d+M)|(?:[-+]?\d+[.,]\d+M$))?(?:[-+]?\d+(?:[.,]\d+)?S)?)??$/;
const emailRegex = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i;
const _emojiRegex = `^(\\p{Extended_Pictographic}|\\p{Emoji_Component})+$`;
let emojiRegex;
const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
const ipv4CidrRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/(3[0-2]|[12]?[0-9])$/;
const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
const ipv6CidrRegex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
const base64Regex = /^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$/;
const base64urlRegex = /^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$/;
const dateRegexSource = `((\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-((0[13578]|1[02])-(0[1-9]|[12]\\d|3[01])|(0[469]|11)-(0[1-9]|[12]\\d|30)|(02)-(0[1-9]|1\\d|2[0-8])))`;
const dateRegex = new RegExp(`^${dateRegexSource}$`);
function timeRegexSource(args) {
  let secondsRegexSource = `[0-5]\\d`;
  if (args.precision) {
    secondsRegexSource = `${secondsRegexSource}\\.\\d{${args.precision}}`;
  } else if (args.precision == null) {
    secondsRegexSource = `${secondsRegexSource}(\\.\\d+)?`;
  }
  const secondsQuantifier = args.precision ? "+" : "?";
  return `([01]\\d|2[0-3]):[0-5]\\d(:${secondsRegexSource})${secondsQuantifier}`;
}
function timeRegex(args) {
  return new RegExp(`^${timeRegexSource(args)}$`);
}
function datetimeRegex(args) {
  let regex = `${dateRegexSource}T${timeRegexSource(args)}`;
  const opts = [];
  opts.push(args.local ? `Z?` : `Z`);
  if (args.offset)
    opts.push(`([+-]\\d{2}:?\\d{2})`);
  regex = `${regex}(${opts.join("|")})`;
  return new RegExp(`^${regex}$`);
}
function isValidIP(ip, version) {
  if ((version === "v4" || !version) && ipv4Regex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6Regex.test(ip)) {
    return true;
  }
  return false;
}
function isValidJWT(jwt, alg) {
  if (!jwtRegex.test(jwt))
    return false;
  try {
    const [header] = jwt.split(".");
    if (!header)
      return false;
    const base64 = header.replace(/-/g, "+").replace(/_/g, "/").padEnd(header.length + (4 - header.length % 4) % 4, "=");
    const decoded = JSON.parse(atob(base64));
    if (typeof decoded !== "object" || decoded === null)
      return false;
    if ("typ" in decoded && (decoded == null ? void 0 : decoded.typ) !== "JWT")
      return false;
    if (!decoded.alg)
      return false;
    if (alg && decoded.alg !== alg)
      return false;
    return true;
  } catch {
    return false;
  }
}
function isValidCidr(ip, version) {
  if ((version === "v4" || !version) && ipv4CidrRegex.test(ip)) {
    return true;
  }
  if ((version === "v6" || !version) && ipv6CidrRegex.test(ip)) {
    return true;
  }
  return false;
}
class ZodString extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = String(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.string) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.string,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.length < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.length > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "string",
            inclusive: true,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "length") {
        const tooBig = input.data.length > check.value;
        const tooSmall = input.data.length < check.value;
        if (tooBig || tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          if (tooBig) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_big,
              maximum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          } else if (tooSmall) {
            addIssueToContext(ctx, {
              code: ZodIssueCode.too_small,
              minimum: check.value,
              type: "string",
              inclusive: true,
              exact: true,
              message: check.message
            });
          }
          status.dirty();
        }
      } else if (check.kind === "email") {
        if (!emailRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "email",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "emoji") {
        if (!emojiRegex) {
          emojiRegex = new RegExp(_emojiRegex, "u");
        }
        if (!emojiRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "emoji",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "uuid") {
        if (!uuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "uuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "nanoid") {
        if (!nanoidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "nanoid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid") {
        if (!cuidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cuid2") {
        if (!cuid2Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cuid2",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ulid") {
        if (!ulidRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ulid",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "url") {
        try {
          new URL(input.data);
        } catch {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "regex") {
        check.regex.lastIndex = 0;
        const testResult = check.regex.test(input.data);
        if (!testResult) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "regex",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "trim") {
        input.data = input.data.trim();
      } else if (check.kind === "includes") {
        if (!input.data.includes(check.value, check.position)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { includes: check.value, position: check.position },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "toLowerCase") {
        input.data = input.data.toLowerCase();
      } else if (check.kind === "toUpperCase") {
        input.data = input.data.toUpperCase();
      } else if (check.kind === "startsWith") {
        if (!input.data.startsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { startsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "endsWith") {
        if (!input.data.endsWith(check.value)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: { endsWith: check.value },
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "datetime") {
        const regex = datetimeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "datetime",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "date") {
        const regex = dateRegex;
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "date",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "time") {
        const regex = timeRegex(check);
        if (!regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_string,
            validation: "time",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "duration") {
        if (!durationRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "duration",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "ip") {
        if (!isValidIP(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "ip",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "jwt") {
        if (!isValidJWT(input.data, check.alg)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "jwt",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "cidr") {
        if (!isValidCidr(input.data, check.version)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "cidr",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64") {
        if (!base64Regex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "base64url") {
        if (!base64urlRegex.test(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            validation: "base64url",
            code: ZodIssueCode.invalid_string,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _regex(regex, validation, message) {
    return this.refinement((data) => regex.test(data), {
      validation,
      code: ZodIssueCode.invalid_string,
      ...errorUtil.errToObj(message)
    });
  }
  _addCheck(check) {
    return new ZodString({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  email(message) {
    return this._addCheck({ kind: "email", ...errorUtil.errToObj(message) });
  }
  url(message) {
    return this._addCheck({ kind: "url", ...errorUtil.errToObj(message) });
  }
  emoji(message) {
    return this._addCheck({ kind: "emoji", ...errorUtil.errToObj(message) });
  }
  uuid(message) {
    return this._addCheck({ kind: "uuid", ...errorUtil.errToObj(message) });
  }
  nanoid(message) {
    return this._addCheck({ kind: "nanoid", ...errorUtil.errToObj(message) });
  }
  cuid(message) {
    return this._addCheck({ kind: "cuid", ...errorUtil.errToObj(message) });
  }
  cuid2(message) {
    return this._addCheck({ kind: "cuid2", ...errorUtil.errToObj(message) });
  }
  ulid(message) {
    return this._addCheck({ kind: "ulid", ...errorUtil.errToObj(message) });
  }
  base64(message) {
    return this._addCheck({ kind: "base64", ...errorUtil.errToObj(message) });
  }
  base64url(message) {
    return this._addCheck({
      kind: "base64url",
      ...errorUtil.errToObj(message)
    });
  }
  jwt(options) {
    return this._addCheck({ kind: "jwt", ...errorUtil.errToObj(options) });
  }
  ip(options) {
    return this._addCheck({ kind: "ip", ...errorUtil.errToObj(options) });
  }
  cidr(options) {
    return this._addCheck({ kind: "cidr", ...errorUtil.errToObj(options) });
  }
  datetime(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "datetime",
        precision: null,
        offset: false,
        local: false,
        message: options
      });
    }
    return this._addCheck({
      kind: "datetime",
      precision: typeof (options == null ? void 0 : options.precision) === "undefined" ? null : options == null ? void 0 : options.precision,
      offset: (options == null ? void 0 : options.offset) ?? false,
      local: (options == null ? void 0 : options.local) ?? false,
      ...errorUtil.errToObj(options == null ? void 0 : options.message)
    });
  }
  date(message) {
    return this._addCheck({ kind: "date", message });
  }
  time(options) {
    if (typeof options === "string") {
      return this._addCheck({
        kind: "time",
        precision: null,
        message: options
      });
    }
    return this._addCheck({
      kind: "time",
      precision: typeof (options == null ? void 0 : options.precision) === "undefined" ? null : options == null ? void 0 : options.precision,
      ...errorUtil.errToObj(options == null ? void 0 : options.message)
    });
  }
  duration(message) {
    return this._addCheck({ kind: "duration", ...errorUtil.errToObj(message) });
  }
  regex(regex, message) {
    return this._addCheck({
      kind: "regex",
      regex,
      ...errorUtil.errToObj(message)
    });
  }
  includes(value, options) {
    return this._addCheck({
      kind: "includes",
      value,
      position: options == null ? void 0 : options.position,
      ...errorUtil.errToObj(options == null ? void 0 : options.message)
    });
  }
  startsWith(value, message) {
    return this._addCheck({
      kind: "startsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  endsWith(value, message) {
    return this._addCheck({
      kind: "endsWith",
      value,
      ...errorUtil.errToObj(message)
    });
  }
  min(minLength, message) {
    return this._addCheck({
      kind: "min",
      value: minLength,
      ...errorUtil.errToObj(message)
    });
  }
  max(maxLength, message) {
    return this._addCheck({
      kind: "max",
      value: maxLength,
      ...errorUtil.errToObj(message)
    });
  }
  length(len, message) {
    return this._addCheck({
      kind: "length",
      value: len,
      ...errorUtil.errToObj(message)
    });
  }
  /**
   * Equivalent to `.min(1)`
   */
  nonempty(message) {
    return this.min(1, errorUtil.errToObj(message));
  }
  trim() {
    return new ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "trim" }]
    });
  }
  toLowerCase() {
    return new ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toLowerCase" }]
    });
  }
  toUpperCase() {
    return new ZodString({
      ...this._def,
      checks: [...this._def.checks, { kind: "toUpperCase" }]
    });
  }
  get isDatetime() {
    return !!this._def.checks.find((ch) => ch.kind === "datetime");
  }
  get isDate() {
    return !!this._def.checks.find((ch) => ch.kind === "date");
  }
  get isTime() {
    return !!this._def.checks.find((ch) => ch.kind === "time");
  }
  get isDuration() {
    return !!this._def.checks.find((ch) => ch.kind === "duration");
  }
  get isEmail() {
    return !!this._def.checks.find((ch) => ch.kind === "email");
  }
  get isURL() {
    return !!this._def.checks.find((ch) => ch.kind === "url");
  }
  get isEmoji() {
    return !!this._def.checks.find((ch) => ch.kind === "emoji");
  }
  get isUUID() {
    return !!this._def.checks.find((ch) => ch.kind === "uuid");
  }
  get isNANOID() {
    return !!this._def.checks.find((ch) => ch.kind === "nanoid");
  }
  get isCUID() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid");
  }
  get isCUID2() {
    return !!this._def.checks.find((ch) => ch.kind === "cuid2");
  }
  get isULID() {
    return !!this._def.checks.find((ch) => ch.kind === "ulid");
  }
  get isIP() {
    return !!this._def.checks.find((ch) => ch.kind === "ip");
  }
  get isCIDR() {
    return !!this._def.checks.find((ch) => ch.kind === "cidr");
  }
  get isBase64() {
    return !!this._def.checks.find((ch) => ch.kind === "base64");
  }
  get isBase64url() {
    return !!this._def.checks.find((ch) => ch.kind === "base64url");
  }
  get minLength() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxLength() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
}
ZodString.create = (params) => {
  return new ZodString({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodString,
    coerce: (params == null ? void 0 : params.coerce) ?? false,
    ...processCreateParams(params)
  });
};
function floatSafeRemainder(val, step) {
  const valDecCount = (val.toString().split(".")[1] || "").length;
  const stepDecCount = (step.toString().split(".")[1] || "").length;
  const decCount = valDecCount > stepDecCount ? valDecCount : stepDecCount;
  const valInt = Number.parseInt(val.toFixed(decCount).replace(".", ""));
  const stepInt = Number.parseInt(step.toFixed(decCount).replace(".", ""));
  return valInt % stepInt / 10 ** decCount;
}
class ZodNumber extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
    this.step = this.multipleOf;
  }
  _parse(input) {
    if (this._def.coerce) {
      input.data = Number(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.number) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.number,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "int") {
        if (!util.isInteger(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.invalid_type,
            expected: "integer",
            received: "float",
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            minimum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            maximum: check.value,
            type: "number",
            inclusive: check.inclusive,
            exact: false,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (floatSafeRemainder(input.data, check.value) !== 0) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "finite") {
        if (!Number.isFinite(input.data)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_finite,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new ZodNumber({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new ZodNumber({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  int(message) {
    return this._addCheck({
      kind: "int",
      message: errorUtil.toString(message)
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: 0,
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  finite(message) {
    return this._addCheck({
      kind: "finite",
      message: errorUtil.toString(message)
    });
  }
  safe(message) {
    return this._addCheck({
      kind: "min",
      inclusive: true,
      value: Number.MIN_SAFE_INTEGER,
      message: errorUtil.toString(message)
    })._addCheck({
      kind: "max",
      inclusive: true,
      value: Number.MAX_SAFE_INTEGER,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
  get isInt() {
    return !!this._def.checks.find((ch) => ch.kind === "int" || ch.kind === "multipleOf" && util.isInteger(ch.value));
  }
  get isFinite() {
    let max = null;
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "finite" || ch.kind === "int" || ch.kind === "multipleOf") {
        return true;
      } else if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      } else if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return Number.isFinite(min) && Number.isFinite(max);
  }
}
ZodNumber.create = (params) => {
  return new ZodNumber({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodNumber,
    coerce: (params == null ? void 0 : params.coerce) || false,
    ...processCreateParams(params)
  });
};
class ZodBigInt extends ZodType {
  constructor() {
    super(...arguments);
    this.min = this.gte;
    this.max = this.lte;
  }
  _parse(input) {
    if (this._def.coerce) {
      try {
        input.data = BigInt(input.data);
      } catch {
        return this._getInvalidInput(input);
      }
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.bigint) {
      return this._getInvalidInput(input);
    }
    let ctx = void 0;
    const status = new ParseStatus();
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        const tooSmall = check.inclusive ? input.data < check.value : input.data <= check.value;
        if (tooSmall) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            type: "bigint",
            minimum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        const tooBig = check.inclusive ? input.data > check.value : input.data >= check.value;
        if (tooBig) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            type: "bigint",
            maximum: check.value,
            inclusive: check.inclusive,
            message: check.message
          });
          status.dirty();
        }
      } else if (check.kind === "multipleOf") {
        if (input.data % check.value !== BigInt(0)) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.not_multiple_of,
            multipleOf: check.value,
            message: check.message
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return { status: status.value, value: input.data };
  }
  _getInvalidInput(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.bigint,
      received: ctx.parsedType
    });
    return INVALID;
  }
  gte(value, message) {
    return this.setLimit("min", value, true, errorUtil.toString(message));
  }
  gt(value, message) {
    return this.setLimit("min", value, false, errorUtil.toString(message));
  }
  lte(value, message) {
    return this.setLimit("max", value, true, errorUtil.toString(message));
  }
  lt(value, message) {
    return this.setLimit("max", value, false, errorUtil.toString(message));
  }
  setLimit(kind, value, inclusive, message) {
    return new ZodBigInt({
      ...this._def,
      checks: [
        ...this._def.checks,
        {
          kind,
          value,
          inclusive,
          message: errorUtil.toString(message)
        }
      ]
    });
  }
  _addCheck(check) {
    return new ZodBigInt({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  positive(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  negative(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: false,
      message: errorUtil.toString(message)
    });
  }
  nonpositive(message) {
    return this._addCheck({
      kind: "max",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  nonnegative(message) {
    return this._addCheck({
      kind: "min",
      value: BigInt(0),
      inclusive: true,
      message: errorUtil.toString(message)
    });
  }
  multipleOf(value, message) {
    return this._addCheck({
      kind: "multipleOf",
      value,
      message: errorUtil.toString(message)
    });
  }
  get minValue() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min;
  }
  get maxValue() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max;
  }
}
ZodBigInt.create = (params) => {
  return new ZodBigInt({
    checks: [],
    typeName: ZodFirstPartyTypeKind.ZodBigInt,
    coerce: (params == null ? void 0 : params.coerce) ?? false,
    ...processCreateParams(params)
  });
};
class ZodBoolean extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = Boolean(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.boolean) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.boolean,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
}
ZodBoolean.create = (params) => {
  return new ZodBoolean({
    typeName: ZodFirstPartyTypeKind.ZodBoolean,
    coerce: (params == null ? void 0 : params.coerce) || false,
    ...processCreateParams(params)
  });
};
class ZodDate extends ZodType {
  _parse(input) {
    if (this._def.coerce) {
      input.data = new Date(input.data);
    }
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.date) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.date,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    if (Number.isNaN(input.data.getTime())) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_date
      });
      return INVALID;
    }
    const status = new ParseStatus();
    let ctx = void 0;
    for (const check of this._def.checks) {
      if (check.kind === "min") {
        if (input.data.getTime() < check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_small,
            message: check.message,
            inclusive: true,
            exact: false,
            minimum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else if (check.kind === "max") {
        if (input.data.getTime() > check.value) {
          ctx = this._getOrReturnCtx(input, ctx);
          addIssueToContext(ctx, {
            code: ZodIssueCode.too_big,
            message: check.message,
            inclusive: true,
            exact: false,
            maximum: check.value,
            type: "date"
          });
          status.dirty();
        }
      } else {
        util.assertNever(check);
      }
    }
    return {
      status: status.value,
      value: new Date(input.data.getTime())
    };
  }
  _addCheck(check) {
    return new ZodDate({
      ...this._def,
      checks: [...this._def.checks, check]
    });
  }
  min(minDate, message) {
    return this._addCheck({
      kind: "min",
      value: minDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  max(maxDate, message) {
    return this._addCheck({
      kind: "max",
      value: maxDate.getTime(),
      message: errorUtil.toString(message)
    });
  }
  get minDate() {
    let min = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "min") {
        if (min === null || ch.value > min)
          min = ch.value;
      }
    }
    return min != null ? new Date(min) : null;
  }
  get maxDate() {
    let max = null;
    for (const ch of this._def.checks) {
      if (ch.kind === "max") {
        if (max === null || ch.value < max)
          max = ch.value;
      }
    }
    return max != null ? new Date(max) : null;
  }
}
ZodDate.create = (params) => {
  return new ZodDate({
    checks: [],
    coerce: (params == null ? void 0 : params.coerce) || false,
    typeName: ZodFirstPartyTypeKind.ZodDate,
    ...processCreateParams(params)
  });
};
class ZodSymbol extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.symbol) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.symbol,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
}
ZodSymbol.create = (params) => {
  return new ZodSymbol({
    typeName: ZodFirstPartyTypeKind.ZodSymbol,
    ...processCreateParams(params)
  });
};
class ZodUndefined extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.undefined,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
}
ZodUndefined.create = (params) => {
  return new ZodUndefined({
    typeName: ZodFirstPartyTypeKind.ZodUndefined,
    ...processCreateParams(params)
  });
};
class ZodNull extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.null) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.null,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
}
ZodNull.create = (params) => {
  return new ZodNull({
    typeName: ZodFirstPartyTypeKind.ZodNull,
    ...processCreateParams(params)
  });
};
class ZodAny extends ZodType {
  constructor() {
    super(...arguments);
    this._any = true;
  }
  _parse(input) {
    return OK(input.data);
  }
}
ZodAny.create = (params) => {
  return new ZodAny({
    typeName: ZodFirstPartyTypeKind.ZodAny,
    ...processCreateParams(params)
  });
};
class ZodUnknown extends ZodType {
  constructor() {
    super(...arguments);
    this._unknown = true;
  }
  _parse(input) {
    return OK(input.data);
  }
}
ZodUnknown.create = (params) => {
  return new ZodUnknown({
    typeName: ZodFirstPartyTypeKind.ZodUnknown,
    ...processCreateParams(params)
  });
};
class ZodNever extends ZodType {
  _parse(input) {
    const ctx = this._getOrReturnCtx(input);
    addIssueToContext(ctx, {
      code: ZodIssueCode.invalid_type,
      expected: ZodParsedType.never,
      received: ctx.parsedType
    });
    return INVALID;
  }
}
ZodNever.create = (params) => {
  return new ZodNever({
    typeName: ZodFirstPartyTypeKind.ZodNever,
    ...processCreateParams(params)
  });
};
class ZodVoid extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.undefined) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.void,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return OK(input.data);
  }
}
ZodVoid.create = (params) => {
  return new ZodVoid({
    typeName: ZodFirstPartyTypeKind.ZodVoid,
    ...processCreateParams(params)
  });
};
class ZodArray extends ZodType {
  _parse(input) {
    const { ctx, status } = this._processInputParams(input);
    const def = this._def;
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (def.exactLength !== null) {
      const tooBig = ctx.data.length > def.exactLength.value;
      const tooSmall = ctx.data.length < def.exactLength.value;
      if (tooBig || tooSmall) {
        addIssueToContext(ctx, {
          code: tooBig ? ZodIssueCode.too_big : ZodIssueCode.too_small,
          minimum: tooSmall ? def.exactLength.value : void 0,
          maximum: tooBig ? def.exactLength.value : void 0,
          type: "array",
          inclusive: true,
          exact: true,
          message: def.exactLength.message
        });
        status.dirty();
      }
    }
    if (def.minLength !== null) {
      if (ctx.data.length < def.minLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.minLength.message
        });
        status.dirty();
      }
    }
    if (def.maxLength !== null) {
      if (ctx.data.length > def.maxLength.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxLength.value,
          type: "array",
          inclusive: true,
          exact: false,
          message: def.maxLength.message
        });
        status.dirty();
      }
    }
    if (ctx.common.async) {
      return Promise.all([...ctx.data].map((item, i) => {
        return def.type._parseAsync(new ParseInputLazyPath(ctx, item, ctx.path, i));
      })).then((result2) => {
        return ParseStatus.mergeArray(status, result2);
      });
    }
    const result = [...ctx.data].map((item, i) => {
      return def.type._parseSync(new ParseInputLazyPath(ctx, item, ctx.path, i));
    });
    return ParseStatus.mergeArray(status, result);
  }
  get element() {
    return this._def.type;
  }
  min(minLength, message) {
    return new ZodArray({
      ...this._def,
      minLength: { value: minLength, message: errorUtil.toString(message) }
    });
  }
  max(maxLength, message) {
    return new ZodArray({
      ...this._def,
      maxLength: { value: maxLength, message: errorUtil.toString(message) }
    });
  }
  length(len, message) {
    return new ZodArray({
      ...this._def,
      exactLength: { value: len, message: errorUtil.toString(message) }
    });
  }
  nonempty(message) {
    return this.min(1, message);
  }
}
ZodArray.create = (schema, params) => {
  return new ZodArray({
    type: schema,
    minLength: null,
    maxLength: null,
    exactLength: null,
    typeName: ZodFirstPartyTypeKind.ZodArray,
    ...processCreateParams(params)
  });
};
function deepPartialify(schema) {
  if (schema instanceof ZodObject) {
    const newShape = {};
    for (const key in schema.shape) {
      const fieldSchema = schema.shape[key];
      newShape[key] = ZodOptional.create(deepPartialify(fieldSchema));
    }
    return new ZodObject({
      ...schema._def,
      shape: () => newShape
    });
  } else if (schema instanceof ZodArray) {
    return new ZodArray({
      ...schema._def,
      type: deepPartialify(schema.element)
    });
  } else if (schema instanceof ZodOptional) {
    return ZodOptional.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodNullable) {
    return ZodNullable.create(deepPartialify(schema.unwrap()));
  } else if (schema instanceof ZodTuple) {
    return ZodTuple.create(schema.items.map((item) => deepPartialify(item)));
  } else {
    return schema;
  }
}
class ZodObject extends ZodType {
  constructor() {
    super(...arguments);
    this._cached = null;
    this.nonstrict = this.passthrough;
    this.augment = this.extend;
  }
  _getCached() {
    if (this._cached !== null)
      return this._cached;
    const shape = this._def.shape();
    const keys = util.objectKeys(shape);
    this._cached = { shape, keys };
    return this._cached;
  }
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.object) {
      const ctx2 = this._getOrReturnCtx(input);
      addIssueToContext(ctx2, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx2.parsedType
      });
      return INVALID;
    }
    const { status, ctx } = this._processInputParams(input);
    const { shape, keys: shapeKeys } = this._getCached();
    const extraKeys = [];
    if (!(this._def.catchall instanceof ZodNever && this._def.unknownKeys === "strip")) {
      for (const key in ctx.data) {
        if (!shapeKeys.includes(key)) {
          extraKeys.push(key);
        }
      }
    }
    const pairs = [];
    for (const key of shapeKeys) {
      const keyValidator = shape[key];
      const value = ctx.data[key];
      pairs.push({
        key: { status: "valid", value: key },
        value: keyValidator._parse(new ParseInputLazyPath(ctx, value, ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (this._def.catchall instanceof ZodNever) {
      const unknownKeys = this._def.unknownKeys;
      if (unknownKeys === "passthrough") {
        for (const key of extraKeys) {
          pairs.push({
            key: { status: "valid", value: key },
            value: { status: "valid", value: ctx.data[key] }
          });
        }
      } else if (unknownKeys === "strict") {
        if (extraKeys.length > 0) {
          addIssueToContext(ctx, {
            code: ZodIssueCode.unrecognized_keys,
            keys: extraKeys
          });
          status.dirty();
        }
      } else if (unknownKeys === "strip") ;
      else {
        throw new Error(`Internal ZodObject error: invalid unknownKeys value.`);
      }
    } else {
      const catchall = this._def.catchall;
      for (const key of extraKeys) {
        const value = ctx.data[key];
        pairs.push({
          key: { status: "valid", value: key },
          value: catchall._parse(
            new ParseInputLazyPath(ctx, value, ctx.path, key)
            //, ctx.child(key), value, getParsedType(value)
          ),
          alwaysSet: key in ctx.data
        });
      }
    }
    if (ctx.common.async) {
      return Promise.resolve().then(async () => {
        const syncPairs = [];
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          syncPairs.push({
            key,
            value,
            alwaysSet: pair.alwaysSet
          });
        }
        return syncPairs;
      }).then((syncPairs) => {
        return ParseStatus.mergeObjectSync(status, syncPairs);
      });
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get shape() {
    return this._def.shape();
  }
  strict(message) {
    errorUtil.errToObj;
    return new ZodObject({
      ...this._def,
      unknownKeys: "strict",
      ...message !== void 0 ? {
        errorMap: (issue, ctx) => {
          var _a, _b;
          const defaultError = ((_b = (_a = this._def).errorMap) == null ? void 0 : _b.call(_a, issue, ctx).message) ?? ctx.defaultError;
          if (issue.code === "unrecognized_keys")
            return {
              message: errorUtil.errToObj(message).message ?? defaultError
            };
          return {
            message: defaultError
          };
        }
      } : {}
    });
  }
  strip() {
    return new ZodObject({
      ...this._def,
      unknownKeys: "strip"
    });
  }
  passthrough() {
    return new ZodObject({
      ...this._def,
      unknownKeys: "passthrough"
    });
  }
  // const AugmentFactory =
  //   <Def extends ZodObjectDef>(def: Def) =>
  //   <Augmentation extends ZodRawShape>(
  //     augmentation: Augmentation
  //   ): ZodObject<
  //     extendShape<ReturnType<Def["shape"]>, Augmentation>,
  //     Def["unknownKeys"],
  //     Def["catchall"]
  //   > => {
  //     return new ZodObject({
  //       ...def,
  //       shape: () => ({
  //         ...def.shape(),
  //         ...augmentation,
  //       }),
  //     }) as any;
  //   };
  extend(augmentation) {
    return new ZodObject({
      ...this._def,
      shape: () => ({
        ...this._def.shape(),
        ...augmentation
      })
    });
  }
  /**
   * Prior to zod@1.0.12 there was a bug in the
   * inferred type of merged objects. Please
   * upgrade if you are experiencing issues.
   */
  merge(merging) {
    const merged = new ZodObject({
      unknownKeys: merging._def.unknownKeys,
      catchall: merging._def.catchall,
      shape: () => ({
        ...this._def.shape(),
        ...merging._def.shape()
      }),
      typeName: ZodFirstPartyTypeKind.ZodObject
    });
    return merged;
  }
  // merge<
  //   Incoming extends AnyZodObject,
  //   Augmentation extends Incoming["shape"],
  //   NewOutput extends {
  //     [k in keyof Augmentation | keyof Output]: k extends keyof Augmentation
  //       ? Augmentation[k]["_output"]
  //       : k extends keyof Output
  //       ? Output[k]
  //       : never;
  //   },
  //   NewInput extends {
  //     [k in keyof Augmentation | keyof Input]: k extends keyof Augmentation
  //       ? Augmentation[k]["_input"]
  //       : k extends keyof Input
  //       ? Input[k]
  //       : never;
  //   }
  // >(
  //   merging: Incoming
  // ): ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"],
  //   NewOutput,
  //   NewInput
  // > {
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  setKey(key, schema) {
    return this.augment({ [key]: schema });
  }
  // merge<Incoming extends AnyZodObject>(
  //   merging: Incoming
  // ): //ZodObject<T & Incoming["_shape"], UnknownKeys, Catchall> = (merging) => {
  // ZodObject<
  //   extendShape<T, ReturnType<Incoming["_def"]["shape"]>>,
  //   Incoming["_def"]["unknownKeys"],
  //   Incoming["_def"]["catchall"]
  // > {
  //   // const mergedShape = objectUtil.mergeShapes(
  //   //   this._def.shape(),
  //   //   merging._def.shape()
  //   // );
  //   const merged: any = new ZodObject({
  //     unknownKeys: merging._def.unknownKeys,
  //     catchall: merging._def.catchall,
  //     shape: () =>
  //       objectUtil.mergeShapes(this._def.shape(), merging._def.shape()),
  //     typeName: ZodFirstPartyTypeKind.ZodObject,
  //   }) as any;
  //   return merged;
  // }
  catchall(index) {
    return new ZodObject({
      ...this._def,
      catchall: index
    });
  }
  pick(mask) {
    const shape = {};
    for (const key of util.objectKeys(mask)) {
      if (mask[key] && this.shape[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  omit(mask) {
    const shape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (!mask[key]) {
        shape[key] = this.shape[key];
      }
    }
    return new ZodObject({
      ...this._def,
      shape: () => shape
    });
  }
  /**
   * @deprecated
   */
  deepPartial() {
    return deepPartialify(this);
  }
  partial(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      const fieldSchema = this.shape[key];
      if (mask && !mask[key]) {
        newShape[key] = fieldSchema;
      } else {
        newShape[key] = fieldSchema.optional();
      }
    }
    return new ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  required(mask) {
    const newShape = {};
    for (const key of util.objectKeys(this.shape)) {
      if (mask && !mask[key]) {
        newShape[key] = this.shape[key];
      } else {
        const fieldSchema = this.shape[key];
        let newField = fieldSchema;
        while (newField instanceof ZodOptional) {
          newField = newField._def.innerType;
        }
        newShape[key] = newField;
      }
    }
    return new ZodObject({
      ...this._def,
      shape: () => newShape
    });
  }
  keyof() {
    return createZodEnum(util.objectKeys(this.shape));
  }
}
ZodObject.create = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.strictCreate = (shape, params) => {
  return new ZodObject({
    shape: () => shape,
    unknownKeys: "strict",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
ZodObject.lazycreate = (shape, params) => {
  return new ZodObject({
    shape,
    unknownKeys: "strip",
    catchall: ZodNever.create(),
    typeName: ZodFirstPartyTypeKind.ZodObject,
    ...processCreateParams(params)
  });
};
class ZodUnion extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const options = this._def.options;
    function handleResults(results) {
      for (const result of results) {
        if (result.result.status === "valid") {
          return result.result;
        }
      }
      for (const result of results) {
        if (result.result.status === "dirty") {
          ctx.common.issues.push(...result.ctx.common.issues);
          return result.result;
        }
      }
      const unionErrors = results.map((result) => new ZodError(result.ctx.common.issues));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
    if (ctx.common.async) {
      return Promise.all(options.map(async (option) => {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        return {
          result: await option._parseAsync({
            data: ctx.data,
            path: ctx.path,
            parent: childCtx
          }),
          ctx: childCtx
        };
      })).then(handleResults);
    } else {
      let dirty = void 0;
      const issues = [];
      for (const option of options) {
        const childCtx = {
          ...ctx,
          common: {
            ...ctx.common,
            issues: []
          },
          parent: null
        };
        const result = option._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: childCtx
        });
        if (result.status === "valid") {
          return result;
        } else if (result.status === "dirty" && !dirty) {
          dirty = { result, ctx: childCtx };
        }
        if (childCtx.common.issues.length) {
          issues.push(childCtx.common.issues);
        }
      }
      if (dirty) {
        ctx.common.issues.push(...dirty.ctx.common.issues);
        return dirty.result;
      }
      const unionErrors = issues.map((issues2) => new ZodError(issues2));
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_union,
        unionErrors
      });
      return INVALID;
    }
  }
  get options() {
    return this._def.options;
  }
}
ZodUnion.create = (types, params) => {
  return new ZodUnion({
    options: types,
    typeName: ZodFirstPartyTypeKind.ZodUnion,
    ...processCreateParams(params)
  });
};
function mergeValues(a, b) {
  const aType = getParsedType(a);
  const bType = getParsedType(b);
  if (a === b) {
    return { valid: true, data: a };
  } else if (aType === ZodParsedType.object && bType === ZodParsedType.object) {
    const bKeys = util.objectKeys(b);
    const sharedKeys = util.objectKeys(a).filter((key) => bKeys.indexOf(key) !== -1);
    const newObj = { ...a, ...b };
    for (const key of sharedKeys) {
      const sharedValue = mergeValues(a[key], b[key]);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newObj[key] = sharedValue.data;
    }
    return { valid: true, data: newObj };
  } else if (aType === ZodParsedType.array && bType === ZodParsedType.array) {
    if (a.length !== b.length) {
      return { valid: false };
    }
    const newArray = [];
    for (let index = 0; index < a.length; index++) {
      const itemA = a[index];
      const itemB = b[index];
      const sharedValue = mergeValues(itemA, itemB);
      if (!sharedValue.valid) {
        return { valid: false };
      }
      newArray.push(sharedValue.data);
    }
    return { valid: true, data: newArray };
  } else if (aType === ZodParsedType.date && bType === ZodParsedType.date && +a === +b) {
    return { valid: true, data: a };
  } else {
    return { valid: false };
  }
}
class ZodIntersection extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const handleParsed = (parsedLeft, parsedRight) => {
      if (isAborted(parsedLeft) || isAborted(parsedRight)) {
        return INVALID;
      }
      const merged = mergeValues(parsedLeft.value, parsedRight.value);
      if (!merged.valid) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.invalid_intersection_types
        });
        return INVALID;
      }
      if (isDirty(parsedLeft) || isDirty(parsedRight)) {
        status.dirty();
      }
      return { status: status.value, value: merged.data };
    };
    if (ctx.common.async) {
      return Promise.all([
        this._def.left._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        }),
        this._def.right._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        })
      ]).then(([left, right]) => handleParsed(left, right));
    } else {
      return handleParsed(this._def.left._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }), this._def.right._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      }));
    }
  }
}
ZodIntersection.create = (left, right, params) => {
  return new ZodIntersection({
    left,
    right,
    typeName: ZodFirstPartyTypeKind.ZodIntersection,
    ...processCreateParams(params)
  });
};
class ZodTuple extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.array) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.array,
        received: ctx.parsedType
      });
      return INVALID;
    }
    if (ctx.data.length < this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_small,
        minimum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      return INVALID;
    }
    const rest = this._def.rest;
    if (!rest && ctx.data.length > this._def.items.length) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.too_big,
        maximum: this._def.items.length,
        inclusive: true,
        exact: false,
        type: "array"
      });
      status.dirty();
    }
    const items = [...ctx.data].map((item, itemIndex) => {
      const schema = this._def.items[itemIndex] || this._def.rest;
      if (!schema)
        return null;
      return schema._parse(new ParseInputLazyPath(ctx, item, ctx.path, itemIndex));
    }).filter((x) => !!x);
    if (ctx.common.async) {
      return Promise.all(items).then((results) => {
        return ParseStatus.mergeArray(status, results);
      });
    } else {
      return ParseStatus.mergeArray(status, items);
    }
  }
  get items() {
    return this._def.items;
  }
  rest(rest) {
    return new ZodTuple({
      ...this._def,
      rest
    });
  }
}
ZodTuple.create = (schemas, params) => {
  if (!Array.isArray(schemas)) {
    throw new Error("You must pass an array of schemas to z.tuple([ ... ])");
  }
  return new ZodTuple({
    items: schemas,
    typeName: ZodFirstPartyTypeKind.ZodTuple,
    rest: null,
    ...processCreateParams(params)
  });
};
class ZodRecord extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.object) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.object,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const pairs = [];
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    for (const key in ctx.data) {
      pairs.push({
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, key)),
        value: valueType._parse(new ParseInputLazyPath(ctx, ctx.data[key], ctx.path, key)),
        alwaysSet: key in ctx.data
      });
    }
    if (ctx.common.async) {
      return ParseStatus.mergeObjectAsync(status, pairs);
    } else {
      return ParseStatus.mergeObjectSync(status, pairs);
    }
  }
  get element() {
    return this._def.valueType;
  }
  static create(first, second, third) {
    if (second instanceof ZodType) {
      return new ZodRecord({
        keyType: first,
        valueType: second,
        typeName: ZodFirstPartyTypeKind.ZodRecord,
        ...processCreateParams(third)
      });
    }
    return new ZodRecord({
      keyType: ZodString.create(),
      valueType: first,
      typeName: ZodFirstPartyTypeKind.ZodRecord,
      ...processCreateParams(second)
    });
  }
}
class ZodMap extends ZodType {
  get keySchema() {
    return this._def.keyType;
  }
  get valueSchema() {
    return this._def.valueType;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.map) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.map,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const keyType = this._def.keyType;
    const valueType = this._def.valueType;
    const pairs = [...ctx.data.entries()].map(([key, value], index) => {
      return {
        key: keyType._parse(new ParseInputLazyPath(ctx, key, ctx.path, [index, "key"])),
        value: valueType._parse(new ParseInputLazyPath(ctx, value, ctx.path, [index, "value"]))
      };
    });
    if (ctx.common.async) {
      const finalMap = /* @__PURE__ */ new Map();
      return Promise.resolve().then(async () => {
        for (const pair of pairs) {
          const key = await pair.key;
          const value = await pair.value;
          if (key.status === "aborted" || value.status === "aborted") {
            return INVALID;
          }
          if (key.status === "dirty" || value.status === "dirty") {
            status.dirty();
          }
          finalMap.set(key.value, value.value);
        }
        return { status: status.value, value: finalMap };
      });
    } else {
      const finalMap = /* @__PURE__ */ new Map();
      for (const pair of pairs) {
        const key = pair.key;
        const value = pair.value;
        if (key.status === "aborted" || value.status === "aborted") {
          return INVALID;
        }
        if (key.status === "dirty" || value.status === "dirty") {
          status.dirty();
        }
        finalMap.set(key.value, value.value);
      }
      return { status: status.value, value: finalMap };
    }
  }
}
ZodMap.create = (keyType, valueType, params) => {
  return new ZodMap({
    valueType,
    keyType,
    typeName: ZodFirstPartyTypeKind.ZodMap,
    ...processCreateParams(params)
  });
};
class ZodSet extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.set) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.set,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const def = this._def;
    if (def.minSize !== null) {
      if (ctx.data.size < def.minSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_small,
          minimum: def.minSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.minSize.message
        });
        status.dirty();
      }
    }
    if (def.maxSize !== null) {
      if (ctx.data.size > def.maxSize.value) {
        addIssueToContext(ctx, {
          code: ZodIssueCode.too_big,
          maximum: def.maxSize.value,
          type: "set",
          inclusive: true,
          exact: false,
          message: def.maxSize.message
        });
        status.dirty();
      }
    }
    const valueType = this._def.valueType;
    function finalizeSet(elements2) {
      const parsedSet = /* @__PURE__ */ new Set();
      for (const element of elements2) {
        if (element.status === "aborted")
          return INVALID;
        if (element.status === "dirty")
          status.dirty();
        parsedSet.add(element.value);
      }
      return { status: status.value, value: parsedSet };
    }
    const elements = [...ctx.data.values()].map((item, i) => valueType._parse(new ParseInputLazyPath(ctx, item, ctx.path, i)));
    if (ctx.common.async) {
      return Promise.all(elements).then((elements2) => finalizeSet(elements2));
    } else {
      return finalizeSet(elements);
    }
  }
  min(minSize, message) {
    return new ZodSet({
      ...this._def,
      minSize: { value: minSize, message: errorUtil.toString(message) }
    });
  }
  max(maxSize, message) {
    return new ZodSet({
      ...this._def,
      maxSize: { value: maxSize, message: errorUtil.toString(message) }
    });
  }
  size(size, message) {
    return this.min(size, message).max(size, message);
  }
  nonempty(message) {
    return this.min(1, message);
  }
}
ZodSet.create = (valueType, params) => {
  return new ZodSet({
    valueType,
    minSize: null,
    maxSize: null,
    typeName: ZodFirstPartyTypeKind.ZodSet,
    ...processCreateParams(params)
  });
};
class ZodLazy extends ZodType {
  get schema() {
    return this._def.getter();
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const lazySchema = this._def.getter();
    return lazySchema._parse({ data: ctx.data, path: ctx.path, parent: ctx });
  }
}
ZodLazy.create = (getter, params) => {
  return new ZodLazy({
    getter,
    typeName: ZodFirstPartyTypeKind.ZodLazy,
    ...processCreateParams(params)
  });
};
class ZodLiteral extends ZodType {
  _parse(input) {
    if (input.data !== this._def.value) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_literal,
        expected: this._def.value
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
  get value() {
    return this._def.value;
  }
}
ZodLiteral.create = (value, params) => {
  return new ZodLiteral({
    value,
    typeName: ZodFirstPartyTypeKind.ZodLiteral,
    ...processCreateParams(params)
  });
};
function createZodEnum(values, params) {
  return new ZodEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodEnum,
    ...processCreateParams(params)
  });
}
class ZodEnum extends ZodType {
  _parse(input) {
    if (typeof input.data !== "string") {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(this._def.values);
    }
    if (!this._cache.has(input.data)) {
      const ctx = this._getOrReturnCtx(input);
      const expectedValues = this._def.values;
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get options() {
    return this._def.values;
  }
  get enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Values() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  get Enum() {
    const enumValues = {};
    for (const val of this._def.values) {
      enumValues[val] = val;
    }
    return enumValues;
  }
  extract(values, newDef = this._def) {
    return ZodEnum.create(values, {
      ...this._def,
      ...newDef
    });
  }
  exclude(values, newDef = this._def) {
    return ZodEnum.create(this.options.filter((opt) => !values.includes(opt)), {
      ...this._def,
      ...newDef
    });
  }
}
ZodEnum.create = createZodEnum;
class ZodNativeEnum extends ZodType {
  _parse(input) {
    const nativeEnumValues = util.getValidEnumValues(this._def.values);
    const ctx = this._getOrReturnCtx(input);
    if (ctx.parsedType !== ZodParsedType.string && ctx.parsedType !== ZodParsedType.number) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        expected: util.joinValues(expectedValues),
        received: ctx.parsedType,
        code: ZodIssueCode.invalid_type
      });
      return INVALID;
    }
    if (!this._cache) {
      this._cache = new Set(util.getValidEnumValues(this._def.values));
    }
    if (!this._cache.has(input.data)) {
      const expectedValues = util.objectValues(nativeEnumValues);
      addIssueToContext(ctx, {
        received: ctx.data,
        code: ZodIssueCode.invalid_enum_value,
        options: expectedValues
      });
      return INVALID;
    }
    return OK(input.data);
  }
  get enum() {
    return this._def.values;
  }
}
ZodNativeEnum.create = (values, params) => {
  return new ZodNativeEnum({
    values,
    typeName: ZodFirstPartyTypeKind.ZodNativeEnum,
    ...processCreateParams(params)
  });
};
class ZodPromise extends ZodType {
  unwrap() {
    return this._def.type;
  }
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    if (ctx.parsedType !== ZodParsedType.promise && ctx.common.async === false) {
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.promise,
        received: ctx.parsedType
      });
      return INVALID;
    }
    const promisified = ctx.parsedType === ZodParsedType.promise ? ctx.data : Promise.resolve(ctx.data);
    return OK(promisified.then((data) => {
      return this._def.type.parseAsync(data, {
        path: ctx.path,
        errorMap: ctx.common.contextualErrorMap
      });
    }));
  }
}
ZodPromise.create = (schema, params) => {
  return new ZodPromise({
    type: schema,
    typeName: ZodFirstPartyTypeKind.ZodPromise,
    ...processCreateParams(params)
  });
};
class ZodEffects extends ZodType {
  innerType() {
    return this._def.schema;
  }
  sourceType() {
    return this._def.schema._def.typeName === ZodFirstPartyTypeKind.ZodEffects ? this._def.schema.sourceType() : this._def.schema;
  }
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    const effect = this._def.effect || null;
    const checkCtx = {
      addIssue: (arg) => {
        addIssueToContext(ctx, arg);
        if (arg.fatal) {
          status.abort();
        } else {
          status.dirty();
        }
      },
      get path() {
        return ctx.path;
      }
    };
    checkCtx.addIssue = checkCtx.addIssue.bind(checkCtx);
    if (effect.type === "preprocess") {
      const processed = effect.transform(ctx.data, checkCtx);
      if (ctx.common.async) {
        return Promise.resolve(processed).then(async (processed2) => {
          if (status.value === "aborted")
            return INVALID;
          const result = await this._def.schema._parseAsync({
            data: processed2,
            path: ctx.path,
            parent: ctx
          });
          if (result.status === "aborted")
            return INVALID;
          if (result.status === "dirty")
            return DIRTY(result.value);
          if (status.value === "dirty")
            return DIRTY(result.value);
          return result;
        });
      } else {
        if (status.value === "aborted")
          return INVALID;
        const result = this._def.schema._parseSync({
          data: processed,
          path: ctx.path,
          parent: ctx
        });
        if (result.status === "aborted")
          return INVALID;
        if (result.status === "dirty")
          return DIRTY(result.value);
        if (status.value === "dirty")
          return DIRTY(result.value);
        return result;
      }
    }
    if (effect.type === "refinement") {
      const executeRefinement = (acc) => {
        const result = effect.refinement(acc, checkCtx);
        if (ctx.common.async) {
          return Promise.resolve(result);
        }
        if (result instanceof Promise) {
          throw new Error("Async refinement encountered during synchronous parse operation. Use .parseAsync instead.");
        }
        return acc;
      };
      if (ctx.common.async === false) {
        const inner = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inner.status === "aborted")
          return INVALID;
        if (inner.status === "dirty")
          status.dirty();
        executeRefinement(inner.value);
        return { status: status.value, value: inner.value };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((inner) => {
          if (inner.status === "aborted")
            return INVALID;
          if (inner.status === "dirty")
            status.dirty();
          return executeRefinement(inner.value).then(() => {
            return { status: status.value, value: inner.value };
          });
        });
      }
    }
    if (effect.type === "transform") {
      if (ctx.common.async === false) {
        const base = this._def.schema._parseSync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (!isValid(base))
          return INVALID;
        const result = effect.transform(base.value, checkCtx);
        if (result instanceof Promise) {
          throw new Error(`Asynchronous transform encountered during synchronous parse operation. Use .parseAsync instead.`);
        }
        return { status: status.value, value: result };
      } else {
        return this._def.schema._parseAsync({ data: ctx.data, path: ctx.path, parent: ctx }).then((base) => {
          if (!isValid(base))
            return INVALID;
          return Promise.resolve(effect.transform(base.value, checkCtx)).then((result) => ({
            status: status.value,
            value: result
          }));
        });
      }
    }
    util.assertNever(effect);
  }
}
ZodEffects.create = (schema, effect, params) => {
  return new ZodEffects({
    schema,
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    effect,
    ...processCreateParams(params)
  });
};
ZodEffects.createWithPreprocess = (preprocess, schema, params) => {
  return new ZodEffects({
    schema,
    effect: { type: "preprocess", transform: preprocess },
    typeName: ZodFirstPartyTypeKind.ZodEffects,
    ...processCreateParams(params)
  });
};
class ZodOptional extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.undefined) {
      return OK(void 0);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
}
ZodOptional.create = (type, params) => {
  return new ZodOptional({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodOptional,
    ...processCreateParams(params)
  });
};
class ZodNullable extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType === ZodParsedType.null) {
      return OK(null);
    }
    return this._def.innerType._parse(input);
  }
  unwrap() {
    return this._def.innerType;
  }
}
ZodNullable.create = (type, params) => {
  return new ZodNullable({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodNullable,
    ...processCreateParams(params)
  });
};
class ZodDefault extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    let data = ctx.data;
    if (ctx.parsedType === ZodParsedType.undefined) {
      data = this._def.defaultValue();
    }
    return this._def.innerType._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  removeDefault() {
    return this._def.innerType;
  }
}
ZodDefault.create = (type, params) => {
  return new ZodDefault({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodDefault,
    defaultValue: typeof params.default === "function" ? params.default : () => params.default,
    ...processCreateParams(params)
  });
};
class ZodCatch extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const newCtx = {
      ...ctx,
      common: {
        ...ctx.common,
        issues: []
      }
    };
    const result = this._def.innerType._parse({
      data: newCtx.data,
      path: newCtx.path,
      parent: {
        ...newCtx
      }
    });
    if (isAsync(result)) {
      return result.then((result2) => {
        return {
          status: "valid",
          value: result2.status === "valid" ? result2.value : this._def.catchValue({
            get error() {
              return new ZodError(newCtx.common.issues);
            },
            input: newCtx.data
          })
        };
      });
    } else {
      return {
        status: "valid",
        value: result.status === "valid" ? result.value : this._def.catchValue({
          get error() {
            return new ZodError(newCtx.common.issues);
          },
          input: newCtx.data
        })
      };
    }
  }
  removeCatch() {
    return this._def.innerType;
  }
}
ZodCatch.create = (type, params) => {
  return new ZodCatch({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodCatch,
    catchValue: typeof params.catch === "function" ? params.catch : () => params.catch,
    ...processCreateParams(params)
  });
};
class ZodNaN extends ZodType {
  _parse(input) {
    const parsedType = this._getType(input);
    if (parsedType !== ZodParsedType.nan) {
      const ctx = this._getOrReturnCtx(input);
      addIssueToContext(ctx, {
        code: ZodIssueCode.invalid_type,
        expected: ZodParsedType.nan,
        received: ctx.parsedType
      });
      return INVALID;
    }
    return { status: "valid", value: input.data };
  }
}
ZodNaN.create = (params) => {
  return new ZodNaN({
    typeName: ZodFirstPartyTypeKind.ZodNaN,
    ...processCreateParams(params)
  });
};
class ZodBranded extends ZodType {
  _parse(input) {
    const { ctx } = this._processInputParams(input);
    const data = ctx.data;
    return this._def.type._parse({
      data,
      path: ctx.path,
      parent: ctx
    });
  }
  unwrap() {
    return this._def.type;
  }
}
class ZodPipeline extends ZodType {
  _parse(input) {
    const { status, ctx } = this._processInputParams(input);
    if (ctx.common.async) {
      const handleAsync = async () => {
        const inResult = await this._def.in._parseAsync({
          data: ctx.data,
          path: ctx.path,
          parent: ctx
        });
        if (inResult.status === "aborted")
          return INVALID;
        if (inResult.status === "dirty") {
          status.dirty();
          return DIRTY(inResult.value);
        } else {
          return this._def.out._parseAsync({
            data: inResult.value,
            path: ctx.path,
            parent: ctx
          });
        }
      };
      return handleAsync();
    } else {
      const inResult = this._def.in._parseSync({
        data: ctx.data,
        path: ctx.path,
        parent: ctx
      });
      if (inResult.status === "aborted")
        return INVALID;
      if (inResult.status === "dirty") {
        status.dirty();
        return {
          status: "dirty",
          value: inResult.value
        };
      } else {
        return this._def.out._parseSync({
          data: inResult.value,
          path: ctx.path,
          parent: ctx
        });
      }
    }
  }
  static create(a, b) {
    return new ZodPipeline({
      in: a,
      out: b,
      typeName: ZodFirstPartyTypeKind.ZodPipeline
    });
  }
}
class ZodReadonly extends ZodType {
  _parse(input) {
    const result = this._def.innerType._parse(input);
    const freeze = (data) => {
      if (isValid(data)) {
        data.value = Object.freeze(data.value);
      }
      return data;
    };
    return isAsync(result) ? result.then((data) => freeze(data)) : freeze(result);
  }
  unwrap() {
    return this._def.innerType;
  }
}
ZodReadonly.create = (type, params) => {
  return new ZodReadonly({
    innerType: type,
    typeName: ZodFirstPartyTypeKind.ZodReadonly,
    ...processCreateParams(params)
  });
};
var ZodFirstPartyTypeKind;
(function(ZodFirstPartyTypeKind2) {
  ZodFirstPartyTypeKind2["ZodString"] = "ZodString";
  ZodFirstPartyTypeKind2["ZodNumber"] = "ZodNumber";
  ZodFirstPartyTypeKind2["ZodNaN"] = "ZodNaN";
  ZodFirstPartyTypeKind2["ZodBigInt"] = "ZodBigInt";
  ZodFirstPartyTypeKind2["ZodBoolean"] = "ZodBoolean";
  ZodFirstPartyTypeKind2["ZodDate"] = "ZodDate";
  ZodFirstPartyTypeKind2["ZodSymbol"] = "ZodSymbol";
  ZodFirstPartyTypeKind2["ZodUndefined"] = "ZodUndefined";
  ZodFirstPartyTypeKind2["ZodNull"] = "ZodNull";
  ZodFirstPartyTypeKind2["ZodAny"] = "ZodAny";
  ZodFirstPartyTypeKind2["ZodUnknown"] = "ZodUnknown";
  ZodFirstPartyTypeKind2["ZodNever"] = "ZodNever";
  ZodFirstPartyTypeKind2["ZodVoid"] = "ZodVoid";
  ZodFirstPartyTypeKind2["ZodArray"] = "ZodArray";
  ZodFirstPartyTypeKind2["ZodObject"] = "ZodObject";
  ZodFirstPartyTypeKind2["ZodUnion"] = "ZodUnion";
  ZodFirstPartyTypeKind2["ZodDiscriminatedUnion"] = "ZodDiscriminatedUnion";
  ZodFirstPartyTypeKind2["ZodIntersection"] = "ZodIntersection";
  ZodFirstPartyTypeKind2["ZodTuple"] = "ZodTuple";
  ZodFirstPartyTypeKind2["ZodRecord"] = "ZodRecord";
  ZodFirstPartyTypeKind2["ZodMap"] = "ZodMap";
  ZodFirstPartyTypeKind2["ZodSet"] = "ZodSet";
  ZodFirstPartyTypeKind2["ZodFunction"] = "ZodFunction";
  ZodFirstPartyTypeKind2["ZodLazy"] = "ZodLazy";
  ZodFirstPartyTypeKind2["ZodLiteral"] = "ZodLiteral";
  ZodFirstPartyTypeKind2["ZodEnum"] = "ZodEnum";
  ZodFirstPartyTypeKind2["ZodEffects"] = "ZodEffects";
  ZodFirstPartyTypeKind2["ZodNativeEnum"] = "ZodNativeEnum";
  ZodFirstPartyTypeKind2["ZodOptional"] = "ZodOptional";
  ZodFirstPartyTypeKind2["ZodNullable"] = "ZodNullable";
  ZodFirstPartyTypeKind2["ZodDefault"] = "ZodDefault";
  ZodFirstPartyTypeKind2["ZodCatch"] = "ZodCatch";
  ZodFirstPartyTypeKind2["ZodPromise"] = "ZodPromise";
  ZodFirstPartyTypeKind2["ZodBranded"] = "ZodBranded";
  ZodFirstPartyTypeKind2["ZodPipeline"] = "ZodPipeline";
  ZodFirstPartyTypeKind2["ZodReadonly"] = "ZodReadonly";
})(ZodFirstPartyTypeKind || (ZodFirstPartyTypeKind = {}));
const stringType = ZodString.create;
const numberType = ZodNumber.create;
const booleanType = ZodBoolean.create;
const unknownType = ZodUnknown.create;
ZodNever.create;
const arrayType = ZodArray.create;
const objectType = ZodObject.create;
const unionType = ZodUnion.create;
ZodIntersection.create;
ZodTuple.create;
const recordType = ZodRecord.create;
const literalType = ZodLiteral.create;
const enumType = ZodEnum.create;
ZodPromise.create;
ZodOptional.create;
ZodNullable.create;
const preprocessType = ZodEffects.createWithPreprocess;
const WebSocketMessageSchema = objectType({
  type: stringType()
}).passthrough();
const StreamChunkSchema = objectType({
  type: literalType("stream_chunk").or(literalType("answer")),
  content: stringType().optional(),
  chunk: stringType().optional()
}).passthrough();
const SessionIdMessageSchema = objectType({
  type: literalType("session_id"),
  session_id: stringType()
}).passthrough();
const ConversationIdMessageSchema = objectType({
  type: literalType("conversation_id"),
  conversation_id: stringType()
}).passthrough();
const ProductSchema = objectType({
  id: unknownType(),
  // Accept any ID type (string, number)
  sku: stringType().optional(),
  name: stringType().optional(),
  // Recommendation match fields (SOI-801/802). Only `score`/`rank` are
  // shape-validated here; the richer match fields (summary/bullets/
  // detail/reasons) intentionally ride the `.passthrough()` below and are
  // resolved + validated downstream by normalizeRecommendedProduct(). This
  // keeps the schema shape-first and alias-tolerant.
  score: numberType().optional(),
  rank: numberType().optional()
}).passthrough();
const CategorySchema = objectType({
  id: unknownType(),
  name: stringType().optional()
}).passthrough();
const SourcesMessageSchema = objectType({
  type: literalType("sources"),
  products: arrayType(ProductSchema).optional(),
  categories: arrayType(CategorySchema).optional(),
  blogs: arrayType(objectType({}).passthrough()).optional()
}).passthrough();
const AnswerOptionSchema = objectType({
  id: unknownType(),
  text: stringType().optional(),
  answer: stringType().optional()
  // Legacy format
}).passthrough();
const DiscoveryQuestionMessageSchema = objectType({
  type: literalType("discovery_question").or(literalType("intent_question")).or(literalType("clarification_question")),
  question_id: unknownType().optional(),
  question: stringType().optional(),
  question_text: stringType().optional(),
  answers: arrayType(AnswerOptionSchema).optional(),
  options: arrayType(AnswerOptionSchema).optional()
  // Legacy format
}).passthrough();
const ErrorMessageSchema = objectType({
  type: literalType("error"),
  content: stringType().optional(),
  shopper_safe: booleanType().optional(),
  error_code: stringType().optional(),
  message: stringType().optional(),
  error: stringType().optional(),
  code: stringType().optional()
}).passthrough();
const PingMessageSchema = objectType({
  type: literalType("ping").or(literalType("pong"))
}).passthrough();
const FitEvaluationMessageSchema = objectType({
  type: literalType("fit_evaluation").or(literalType("fit_result")),
  fit_evaluation: unknownType().optional(),
  current_product: unknownType().optional(),
  alternative: unknownType().optional()
}).passthrough();
const QuestionMessageSchema = objectType({
  type: literalType("question"),
  question_id: unknownType(),
  question: stringType().optional(),
  question_text: stringType().optional(),
  answers: arrayType(AnswerOptionSchema).optional()
}).passthrough();
function validateMessage(data, schema, logPrefix = "[Omniguide]") {
  const result = schema.safeParse(data);
  if (!result.success) {
    logger.warn(`${logPrefix} Schema validation failed:`, {
      errors: result.error.errors,
      data
    });
    return null;
  }
  return result.data;
}
function validateWebSocketMessage(data) {
  return validateMessage(data, WebSocketMessageSchema, "[Omniguide WS]");
}
function safeJsonParse(text) {
  try {
    const sanitized = text.replace(/:\s*Infinity\s*([,}\]])/g, ":null$1").replace(/:\s*-Infinity\s*([,}\]])/g, ":null$1").replace(/:\s*NaN\s*([,}\]])/g, ":null$1");
    return JSON.parse(sanitized);
  } catch (error) {
    logger.warn("Failed to parse JSON:", error);
    return null;
  }
}
function parseAndValidateMessage(text) {
  const data = safeJsonParse(text);
  if (data === null) return null;
  return validateWebSocketMessage(data);
}
function isStreamChunk(msg) {
  return msg.type === "stream_chunk" || msg.type === "answer";
}
function isSessionIdMessage(msg) {
  return msg.type === "session_id";
}
function isSourcesMessage(msg) {
  return msg.type === "sources";
}
function isDiscoveryQuestion(msg) {
  return msg.type === "discovery_question" || msg.type === "intent_question" || msg.type === "clarification_question";
}
function isErrorMessage(msg) {
  return msg.type === "error";
}
function isPingMessage(msg) {
  return msg.type === "ping" || msg.type === "pong";
}
const DEFAULT_CONFIG$1 = {
  maxReconnectAttempts: 5,
  maxBackoffDelay: 3e4,
  baseDelay: 1e3,
  connectionTimeout: 1e4,
  heartbeatIntervalMs: 5e3
};
class BaseWebSocket {
  constructor(config) {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.isIntentionalClose = false;
    this.connectionPromise = null;
    this.connectionGeneration = 0;
    this.rejectPendingConnection = null;
    this.reconnectTimeoutId = null;
    this.heartbeatInterval = null;
    this.websiteCode = config.websiteCode;
    this.sessionId = config.sessionId ?? "";
    this.currentPageUrl = getCurrentPage();
    this.onMessage = config.onMessage ?? (() => {
    });
    this.onStatusChange = config.onStatusChange ?? (() => {
    });
    this.onError = config.onError ?? (() => {
    });
    this.maxReconnectAttempts = config.maxReconnectAttempts ?? DEFAULT_CONFIG$1.maxReconnectAttempts;
    this.maxBackoffDelay = config.maxBackoffDelay ?? DEFAULT_CONFIG$1.maxBackoffDelay;
    this.baseDelay = DEFAULT_CONFIG$1.baseDelay;
    this.connectionTimeout = config.connectionTimeout ?? DEFAULT_CONFIG$1.connectionTimeout;
    this.autoReconnect = config.autoReconnect ?? true;
    this.lazyReconnectOnServerClose = config.lazyReconnectOnServerClose ?? false;
    this.onReconnectAttempt = config.onReconnectAttempt;
    this.enableHeartbeat = config.enableHeartbeat ?? false;
    this.heartbeatIntervalMs = config.heartbeatIntervalMs ?? DEFAULT_CONFIG$1.heartbeatIntervalMs;
    this.logPrefix = config.logPrefix ?? "[BaseWebSocket]";
  }
  /**
   * Handle feature-specific messages - override in subclass
   */
  handleMessage(msg) {
    this.onMessage(msg);
  }
  /**
   * Connect to WebSocket server
   *
   * Uses a generation counter to guard against disconnect-during-connect races:
   * if disconnect() is called while connecting, the pending promise is rejected
   * and all stale WebSocket event handlers become no-ops.
   */
  connect() {
    if (this.connectionPromise) {
      return this.connectionPromise;
    }
    this.cancelPendingReconnect();
    const generation = ++this.connectionGeneration;
    this.isIntentionalClose = false;
    this.connectionPromise = new Promise((resolve, reject) => {
      this.rejectPendingConnection = reject;
      const wsUrl = this.getWebSocketUrl();
      this.onStatusChange("connecting");
      try {
        this.ws = new WebSocket(wsUrl);
      } catch (error) {
        this.connectionPromise = null;
        this.rejectPendingConnection = null;
        this.onStatusChange("disconnected");
        logger.debug(`${this.logPrefix} Failed to create WebSocket:`, {
          url: wsUrl,
          error: error instanceof Error ? error.message : String(error),
          origin: typeof window !== "undefined" ? window.location.origin : "unknown"
        });
        reject(
          new WebSocketError("Failed to create WebSocket", {
            cause: error instanceof Error ? error : void 0,
            url: wsUrl
          })
        );
        return;
      }
      const connectionTimeoutId = setTimeout(() => {
        if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
          this.ws.close();
          if (generation === this.connectionGeneration) {
            this.connectionPromise = null;
            this.rejectPendingConnection = null;
          }
          reject(new ConnectionTimeoutError(wsUrl, this.connectionTimeout));
        }
      }, this.connectionTimeout);
      this.ws.onopen = () => {
        clearTimeout(connectionTimeoutId);
        if (generation !== this.connectionGeneration) {
          if (this.ws) {
            this.ws.close();
            this.ws = null;
          }
          return;
        }
        this.rejectPendingConnection = null;
        this.reconnectAttempts = 0;
        this.onStatusChange("connected");
        if (this.enableHeartbeat) {
          this.startHeartbeat();
        }
        setTimeout(() => {
          resolve();
        }, 50);
      };
      this.ws.onmessage = (event) => {
        const msg = parseAndValidateMessage(event.data);
        if (msg === null) {
          return;
        }
        this.handleIncomingMessage(msg);
      };
      this.ws.onclose = (event) => {
        clearTimeout(connectionTimeoutId);
        if (generation !== this.connectionGeneration) return;
        this.connectionPromise = null;
        this.rejectPendingConnection = null;
        this.stopHeartbeat();
        const closeInfo = {
          code: event.code,
          reason: event.reason || "No reason provided",
          wasClean: event.wasClean,
          intentional: this.isIntentionalClose,
          url: wsUrl
        };
        if (!event.wasClean && !this.isIntentionalClose) {
          logger.warn(`${this.logPrefix} Connection closed unexpectedly:`, closeInfo);
        } else {
          logger.debug(`${this.logPrefix} Connection closed:`, closeInfo);
        }
        if (!this.isIntentionalClose) {
          if (event.code !== 1e3 && event.code !== 1001) {
            const error = new WebSocketError(
              `WebSocket closed unexpectedly: ${closeInfo.reason}`,
              {
                closeCode: event.code,
                closeReason: closeInfo.reason,
                url: wsUrl
              }
            );
            this.onError(error);
          }
          if (event.code === 1e3 && this.lazyReconnectOnServerClose) {
            this.reconnectAttempts = 0;
            this.onStatusChange("idle");
          } else if (this.autoReconnect) {
            this.onStatusChange("reconnecting");
            this.scheduleReconnect();
          } else {
            this.onStatusChange("disconnected");
          }
        } else {
          this.onStatusChange("disconnected");
        }
      };
      this.ws.onerror = () => {
        var _a, _b, _c;
        clearTimeout(connectionTimeoutId);
        if (generation !== this.connectionGeneration) return;
        this.connectionPromise = null;
        this.rejectPendingConnection = null;
        const diagnostics = {
          readyState: (_a = this.ws) == null ? void 0 : _a.readyState,
          url: wsUrl,
          origin: typeof window !== "undefined" ? window.location.origin : "unknown",
          protocol: typeof window !== "undefined" ? window.location.protocol : "unknown",
          websiteCode: this.websiteCode,
          sessionId: this.sessionId ? `${this.sessionId.substring(0, 20)}...` : "(none)",
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        };
        const error = new WebSocketError("WebSocket connection error occurred", {
          readyState: (_b = this.ws) == null ? void 0 : _b.readyState,
          url: wsUrl
        });
        logger.error(`${this.logPrefix} WebSocket error:`, { url: wsUrl, readyState: (_c = this.ws) == null ? void 0 : _c.readyState });
        logger.debug(`${this.logPrefix} WebSocket error diagnostics:`, diagnostics);
        this.onError(error);
        reject(error);
      };
    });
    return this.connectionPromise;
  }
  /**
   * Internal message handler - routes common messages and delegates to subclass
   */
  handleIncomingMessage(msg) {
    var _a;
    switch (msg.type) {
      case "ping":
        return;
      case "session_id":
        if (typeof msg["session_id"] === "string" && msg["session_id"]) {
          this.sessionId = msg["session_id"];
          (_a = this.onSessionIdUpdate) == null ? void 0 : _a.call(this, msg["session_id"]);
        }
        break;
    }
    this.handleMessage(msg);
  }
  /**
   * Schedule reconnection with exponential backoff + jitter.
   * Jitter prevents thundering-herd when many clients reconnect simultaneously.
   */
  scheduleReconnect() {
    var _a;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.onStatusChange("disconnected");
      this.onError(new MaxReconnectsError(this.maxReconnectAttempts));
      return;
    }
    const exponentialDelay = this.baseDelay * Math.pow(2, this.reconnectAttempts);
    const jitter = Math.random() * this.baseDelay;
    const delay = Math.min(exponentialDelay + jitter, this.maxBackoffDelay);
    const attemptInfo = {
      attempt: this.reconnectAttempts + 1,
      maxAttempts: this.maxReconnectAttempts,
      delayMs: Math.round(delay)
    };
    logger.debug(
      `${this.logPrefix} Reconnecting in ${attemptInfo.delayMs}ms (attempt ${attemptInfo.attempt}/${attemptInfo.maxAttempts})`
    );
    (_a = this.onReconnectAttempt) == null ? void 0 : _a.call(this, attemptInfo);
    this.reconnectTimeoutId = setTimeout(() => {
      this.reconnectTimeoutId = null;
      this.reconnectAttempts++;
      this.connect().catch(() => {
      });
    }, delay);
  }
  /**
   * Cancel any pending reconnect timeout
   */
  cancelPendingReconnect() {
    if (this.reconnectTimeoutId !== null) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }
  }
  /**
   * Start heartbeat to keep connection alive
   */
  startHeartbeat() {
    this.stopHeartbeat();
    this.sendPing();
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected()) {
        this.sendPing();
      } else {
        this.stopHeartbeat();
      }
    }, this.heartbeatIntervalMs);
  }
  /**
   * Stop heartbeat interval
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
  /**
   * Send ping message to keep connection alive
   */
  sendPing() {
    var _a;
    if (this.isConnected()) {
      try {
        (_a = this.ws) == null ? void 0 : _a.send(JSON.stringify({ type: "ping" }));
      } catch (error) {
        logger.warn(`${this.logPrefix} Failed to send ping:`, error);
      }
    }
  }
  /**
   * Send a message to the server
   */
  send(message) {
    var _a;
    if (!this.isConnected()) {
      throw new WebSocketError("WebSocket not connected");
    }
    const fullMessage = {
      ...message,
      website_code: this.websiteCode,
      current_page: this.currentPageUrl
    };
    (_a = this.ws) == null ? void 0 : _a.send(JSON.stringify(fullMessage));
  }
  /**
   * Check if WebSocket is connected
   */
  isConnected() {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
  /**
   * Disconnect WebSocket
   *
   * Increments the connection generation to invalidate any pending connect()
   * handlers, rejects the pending connection promise (so callers don't hang),
   * and cancels any scheduled reconnect.
   */
  disconnect() {
    this.isIntentionalClose = true;
    this.connectionGeneration++;
    this.stopHeartbeat();
    this.cancelPendingReconnect();
    if (this.rejectPendingConnection) {
      const reject = this.rejectPendingConnection;
      this.rejectPendingConnection = null;
      reject(new WebSocketError("Connection aborted: disconnect() called during connect()"));
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connectionPromise = null;
    this.onStatusChange("disconnected");
  }
  /**
   * Reset connection (close and reconnect)
   */
  async reset() {
    this.disconnect();
    this.isIntentionalClose = false;
    this.reconnectAttempts = 0;
    await this.connect();
  }
  /**
   * Get current session ID
   */
  getSessionId() {
    return this.sessionId;
  }
  /**
   * Update session ID
   */
  setSessionId(sessionId) {
    this.sessionId = sessionId;
  }
  /**
   * Set callback for session ID updates
   */
  setOnSessionIdUpdate(callback) {
    this.onSessionIdUpdate = callback;
  }
  /**
   * Update current page URL (for tracking)
   */
  setCurrentPageUrl(url) {
    this.currentPageUrl = url;
  }
}
function getWebSocketBaseUrl(apiBaseUrl) {
  const isSecure = apiBaseUrl.startsWith("https") || typeof window !== "undefined" && window.location.protocol === "https:";
  const protocol = isSecure ? "wss:" : "ws:";
  const urlObj = new URL(apiBaseUrl);
  return `${protocol}//${urlObj.host}`;
}
class ChatWebSocket extends BaseWebSocket {
  constructor(config) {
    super({
      ...config,
      // Search-specific settings
      enableHeartbeat: false,
      maxReconnectAttempts: 5,
      maxBackoffDelay: 3e4,
      logPrefix: "[ChatWebSocket]"
    });
    this.conversationId = "";
    this.apiBaseUrl = config.apiBaseUrl;
  }
  /**
   * Get WebSocket URL for search
   */
  getWebSocketUrl() {
    const baseUrl = getWebSocketBaseUrl(this.apiBaseUrl);
    return `${baseUrl}/ws/search/${this.sessionId}`;
  }
  /**
   * Set the conversation ID for subsequent messages
   */
  setConversationId(conversationId) {
    this.conversationId = conversationId || "";
  }
  /**
   * Get current conversation ID
   */
  getConversationId() {
    return this.conversationId;
  }
  /**
   * Reset conversation
   */
  resetConversation() {
    this.conversationId = "";
  }
  /**
   * Handle search-specific messages
   */
  handleMessage(msg) {
    if (msg.type === "conversation_id" && typeof msg["conversation_id"] === "string") {
      this.conversationId = msg["conversation_id"];
    }
    this.onMessage(msg);
  }
  /**
   * Send a query message to the server
   */
  sendQuery(content, metadata = {}) {
    const message = {
      type: "query",
      content,
      conversation_id: this.conversationId,
      session_id: this.sessionId,
      ...metadata
    };
    this.send(message);
  }
  /**
   * Send an intent question answer
   */
  sendIntentAnswer(answerText, answerId) {
    this.sendQuery(answerText, {
      intent_question_answer_id: answerId
    });
  }
  /**
   * Send a discovery question answer
   */
  sendDiscoveryAnswer(questionId, answerId, answerText, options = {}) {
    this.send({
      type: "discovery_answer",
      question_id: questionId,
      answer_id: answerId,
      answer_text: answerText,
      session_id: this.sessionId,
      ...options
    });
  }
}
async function readNdjson(body, signal, onLine) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffered = "";
  for (; ; ) {
    const { value, done } = await reader.read();
    if (done || signal.aborted) break;
    buffered += decoder.decode(value, { stream: true });
    const lines = buffered.split("\n");
    buffered = lines.pop() ?? "";
    for (const line of lines) {
      if (signal.aborted) return;
      if (line) onLine(line);
    }
  }
  buffered += decoder.decode();
  if (buffered.trim() && !signal.aborted) onLine(buffered);
}
class ChatStream {
  constructor(config) {
    this.config = config;
    this.conversationId = "";
    this.open = false;
    this.inFlight = null;
    this.legacy = null;
    this.sessionId = config.sessionId ?? "";
  }
  async connect() {
    var _a, _b;
    this.open = true;
    (_b = (_a = this.config).onStatusChange) == null ? void 0 : _b.call(_a, "connected");
  }
  disconnect() {
    var _a, _b, _c, _d;
    (_a = this.inFlight) == null ? void 0 : _a.abort();
    this.inFlight = null;
    (_b = this.legacy) == null ? void 0 : _b.disconnect();
    this.legacy = null;
    this.open = false;
    (_d = (_c = this.config).onStatusChange) == null ? void 0 : _d.call(_c, "disconnected");
  }
  /** After a fallback, the socket's own state: a dead socket must let `connect()` run again. */
  isConnected() {
    var _a;
    return this.open && (((_a = this.legacy) == null ? void 0 : _a.isConnected()) ?? true);
  }
  setConversationId(conversationId) {
    this.conversationId = conversationId || "";
  }
  getConversationId() {
    return this.conversationId;
  }
  setOnSessionIdUpdate(callback) {
    this.onSessionIdUpdate = callback;
  }
  /** Send a query; a query still streaming is cancelled, here and on the server. */
  sendQuery(content, metadata = {}) {
    var _a;
    (_a = this.inFlight) == null ? void 0 : _a.abort();
    const controller = new AbortController();
    this.inFlight = controller;
    const sent = this.legacy ? this.sendOverWebSocket(content, metadata, controller.signal) : this.post(content, metadata, controller.signal);
    sent.catch((err) => {
      var _a2, _b, _c, _d;
      if (controller.signal.aborted) return;
      logger.warn("[ChatStream] request failed:", err.message);
      (_b = (_a2 = this.config).onError) == null ? void 0 : _b.call(_a2, err);
      (_d = (_c = this.config).onMessage) == null ? void 0 : _d.call(_c, { type: "error" });
    }).finally(() => {
      if (this.inFlight === controller) this.inFlight = null;
    });
  }
  async post(content, metadata, signal) {
    const url = `${new URL(this.config.apiBaseUrl).origin}/api/v1/chat/${encodeURIComponent(this.sessionId)}/stream`;
    const res = await nativeFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        conversation_id: this.conversationId,
        session_id: this.sessionId,
        ...metadata,
        website_code: this.config.websiteCode,
        current_page: getCurrentPage()
      }),
      signal
    });
    if (res.status === 404) return this.fallBackToWebSocket(content, metadata, signal);
    if (!res.ok || !res.body) throw new Error(`chat stream HTTP ${res.status}`);
    await readNdjson(res.body, signal, (line) => this.dispatch(line));
  }
  async fallBackToWebSocket(content, metadata, signal) {
    if (signal.aborted) return;
    logger.debug("[ChatStream] no stream endpoint; using the WebSocket for this session");
    this.legacy = new ChatWebSocket({
      ...this.config,
      sessionId: this.sessionId,
      // Every send here connect()s first, so an idle close can wait for the next send.
      lazyReconnectOnServerClose: true,
      onMessage: (msg) => this.mirrorConversationId(msg)
    });
    if (this.onSessionIdUpdate) this.legacy.setOnSessionIdUpdate(this.onSessionIdUpdate);
    await this.sendOverWebSocket(content, metadata, signal);
  }
  async sendOverWebSocket(content, metadata, signal) {
    const ws = this.legacy;
    await ws.connect();
    if (signal.aborted) return;
    ws.setConversationId(this.conversationId);
    ws.sendQuery(content, metadata);
  }
  /** Socket frames skip dispatch(), so keep the next query's conversation id current. */
  mirrorConversationId(msg) {
    var _a, _b;
    if (msg.type === "conversation_id" && typeof msg["conversation_id"] === "string") {
      this.conversationId = msg["conversation_id"];
    }
    (_b = (_a = this.config).onMessage) == null ? void 0 : _b.call(_a, msg);
  }
  dispatch(line) {
    var _a, _b, _c;
    const msg = parseAndValidateMessage(line);
    if (!msg) return;
    if (msg.type === "session_id" && typeof msg["session_id"] === "string" && msg["session_id"]) {
      this.sessionId = msg["session_id"];
      (_a = this.onSessionIdUpdate) == null ? void 0 : _a.call(this, msg["session_id"]);
    }
    if (msg.type === "conversation_id" && typeof msg["conversation_id"] === "string") {
      this.conversationId = msg["conversation_id"];
    }
    (_c = (_b = this.config).onMessage) == null ? void 0 : _c.call(_b, msg);
  }
}
function asErrorLike(err) {
  if (typeof err !== "object" || err === null) return null;
  const { name, message } = err;
  if (typeof name !== "string" || typeof message !== "string") return null;
  return { name, message };
}
function isAbortError(err) {
  var _a;
  return ((_a = asErrorLike(err)) == null ? void 0 : _a.name) === "AbortError";
}
const DEFAULT_CONFIG = {
  timeout: 1e4,
  retries: 1,
  retryDelay: 1e3
};
class ApiClient {
  constructor(config) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.defaultTimeout = config.timeout ?? DEFAULT_CONFIG.timeout;
    this.defaultHeaders = {
      "Content-Type": "application/json",
      ...config.headers
    };
  }
  /**
   * Make an HTTP request
   */
  async request(endpoint, options = {}) {
    const url = endpoint.startsWith("http") ? endpoint : `${this.baseUrl}${endpoint}`;
    const timeout = options.timeout ?? this.defaultTimeout;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await nativeFetch(url, {
        method: options.method ?? "GET",
        headers: {
          ...this.defaultHeaders,
          ...options.headers
        },
        body: options.body ? JSON.stringify(options.body) : void 0,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!response.ok) {
        throw new APIError(`API request failed: ${response.statusText}`, {
          status: response.status,
          statusText: response.statusText,
          url
        });
      }
      const data = await response.json();
      return {
        data,
        status: response.status,
        headers: response.headers
      };
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof APIError) {
        throw error;
      }
      if (isAbortError(error)) {
        throw new APITimeoutError(url, timeout);
      }
      if (error instanceof Error) {
        throw new APIError(`API request failed: ${error.message}`, {
          cause: error,
          url
        });
      }
      throw new APIError("API request failed", { url });
    }
  }
  /**
   * GET request
   */
  async get(endpoint, options) {
    return this.request(endpoint, { ...options, method: "GET" });
  }
  /**
   * POST request
   */
  async post(endpoint, body, options) {
    return this.request(endpoint, { ...options, method: "POST", body });
  }
  /**
   * PUT request
   */
  async put(endpoint, body, options) {
    return this.request(endpoint, { ...options, method: "PUT", body });
  }
  /**
   * DELETE request
   */
  async delete(endpoint, options) {
    return this.request(endpoint, { ...options, method: "DELETE" });
  }
  /**
   * Update base URL
   */
  setBaseUrl(url) {
    this.baseUrl = url.replace(/\/$/, "");
  }
  /**
   * Update default headers
   */
  setHeaders(headers) {
    this.defaultHeaders = {
      ...this.defaultHeaders,
      ...headers
    };
  }
}
function createAPIWithRetry(config) {
  const api = new ApiClient(config);
  const retries = config.retries ?? DEFAULT_CONFIG.retries;
  const retryDelay = config.retryDelay ?? DEFAULT_CONFIG.retryDelay;
  return Object.assign(api, {
    async requestWithRetry(endpoint, options = {}) {
      let lastError;
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          return await api.request(endpoint, options);
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));
          if (error instanceof APIError && error.status && error.status >= 400 && error.status < 500) {
            throw error;
          }
          if (attempt < retries) {
            await new Promise((resolve) => {
              setTimeout(resolve, retryDelay * (attempt + 1));
            });
          }
        }
      }
      throw lastError ?? new APIError("Request failed after retries");
    }
  });
}
const TYPEAHEAD_ENDPOINT = API_ENDPOINTS.TYPEAHEAD_SEARCH;
async function fetchTypeaheadSearch(opts) {
  const { apiBaseUrl, request, origin, signal, fetchImpl = nativeFetch } = opts;
  const url = `${apiBaseUrl.replace(/\/$/, "")}${TYPEAHEAD_ENDPOINT}`;
  const headers = { "Content-Type": "application/json" };
  if (origin) {
    headers["X-Omniguide-Origin"] = origin;
  }
  let response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(request),
      signal
    });
  } catch (err) {
    if (isAbortError(err)) {
      return { kind: "aborted" };
    }
    logger.warn("Typeahead search failed:", err instanceof Error ? err.message : String(err));
    return { kind: "error" };
  }
  if (response.status === 503) {
    return { kind: "disabled" };
  }
  if (!response.ok) {
    return { kind: "error", status: response.status };
  }
  try {
    const data = await response.json();
    return { kind: "ok", data };
  } catch {
    return { kind: "error", status: response.status };
  }
}
const TYPEAHEAD_NEW_ARRIVALS_ENDPOINT = API_ENDPOINTS.TYPEAHEAD_NEW_ARRIVALS;
async function fetchTypeaheadNewArrivals(opts) {
  const { apiBaseUrl, websiteCode, productIds, origin, filters, fetchImpl = nativeFetch } = opts;
  if (productIds.length === 0) return [];
  const headers = { "Content-Type": "application/json" };
  if (origin) headers["X-Omniguide-Origin"] = origin;
  try {
    const response = await fetchImpl(`${apiBaseUrl.replace(/\/$/, "")}${TYPEAHEAD_NEW_ARRIVALS_ENDPOINT}`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        website_code: websiteCode,
        product_ids: productIds,
        ...(filters == null ? void 0 : filters.length) && { filters }
      })
    });
    if (!response.ok) {
      logger.warn("Typeahead new arrivals failed:", response.status);
      return [];
    }
    const data = await response.json();
    return Array.isArray(data == null ? void 0 : data.hits) ? data.hits : [];
  } catch (err) {
    logger.warn("Typeahead new arrivals failed:", err instanceof Error ? err.message : String(err));
    return [];
  }
}
const TYPEAHEAD_MIN_QUERY_LENGTH = 3;
const TYPEAHEAD_SECTION_ORDER = [
  "products",
  "categories",
  "content",
  "brands"
];
const TYPEAHEAD_MAX_FILTERS = 5;
const RANKING_DEBUG_PARAM = "og_ranking_debug";
const STORAGE_KEY$1 = "omniguide-ranking-debug";
const OFF_VALUES = ["0", "false", "off"];
const log$6 = createScopedLogger("rankingDebug");
function isRankingDebug() {
  try {
    const param = new URLSearchParams(window.location.search).get(RANKING_DEBUG_PARAM);
    if (param !== null) {
      if (OFF_VALUES.includes(param.toLowerCase())) localStorage.removeItem(STORAGE_KEY$1);
      else localStorage.setItem(STORAGE_KEY$1, "1");
    }
    return localStorage.getItem(STORAGE_KEY$1) === "1";
  } catch (err) {
    log$6.warn("Ranking debug unavailable", err);
    return false;
  }
}
function normalizeSessionLanguage(raw) {
  if (!raw || typeof raw !== "object") return void 0;
  const recognized = typeof raw.recognized === "string" && raw.recognized.trim() ? raw.recognized.trim() : void 0;
  const canonical = typeof raw.canonical === "string" && raw.canonical.trim() ? raw.canonical.trim() : void 0;
  if (!recognized && !canonical) return void 0;
  return {
    recognized,
    canonical,
    translationEnabled: typeof raw.translation_enabled === "boolean" ? raw.translation_enabled : void 0
  };
}
function normalizeSessionResponse(raw) {
  return {
    sessionId: raw.session_id ?? "",
    welcomeText: raw.welcome_text,
    seedQuestions: raw.seed_questions,
    aiDisabled: raw.ai_disabled,
    disabledReason: raw.disabled_reason,
    conversationResumable: raw.conversation_resumable,
    language: normalizeSessionLanguage(raw.language)
  };
}
function numericCount(raw) {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string" && raw.trim() !== "") {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
function answerChoiceFrom(raw) {
  const choice = { id: String(raw.id), value: raw.value };
  const count = numericCount(raw.product_count);
  if (count !== null) choice.productCount = count;
  const name = trimmed(raw.name);
  const canonicalValue = trimmed(raw.canonical_value);
  if (name) choice.name = name;
  if (canonicalValue) choice.canonicalValue = canonicalValue;
  return choice;
}
function trimmed(raw) {
  return typeof raw === "string" && raw.trim() ? raw.trim() : void 0;
}
function answerFromChoice(choice) {
  const { id, value, name, canonicalValue } = choice;
  return name && canonicalValue ? { id, text: value, name, canonicalValue } : { id, text: value };
}
function normalizeQuestions(raw) {
  if (!raw.questions || !Array.isArray(raw.questions)) {
    return [];
  }
  const sorted = [...raw.questions].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );
  return sorted.map((q) => {
    const rawAnswers = (q.answers || q.options || []).map((a) => ({
      id: a.id == null ? null : String(a.id),
      text: a.text || a.answer_text || a.answer || ""
    }));
    const renderHint = q.answer_render_hint ?? void 0;
    const choices = q.answer_choices ? q.answer_choices.map(answerChoiceFrom) : void 0;
    const answers = rawAnswers.length === 0 && (renderHint ?? "choice") === "choice" && choices && choices.length > 0 ? choices.map(answerFromChoice) : rawAnswers;
    return {
      id: String(q.question_id ?? q.id),
      question: q.question || q.question_text || "",
      answers,
      allowOther: q.allow_other,
      productTypeId: q.product_type_id,
      answerRenderHint: renderHint,
      answerChoices: choices
    };
  });
}
function normalizeFeedbackResponse(raw) {
  return {
    success: raw.success ?? false,
    feedbackId: raw.feedbackId ?? raw.feedback_id ?? "",
    message: raw.message
  };
}
const RestSessionResponseSchema = objectType({
  sessionId: stringType(),
  welcomeText: stringType().optional(),
  seedQuestions: arrayType(stringType()).optional(),
  aiDisabled: booleanType().optional(),
  disabledReason: stringType().nullable().optional(),
  conversationResumable: booleanType().optional(),
  language: objectType({
    recognized: stringType().optional(),
    canonical: stringType().optional(),
    translationEnabled: booleanType().optional()
  }).optional()
});
const RestDiscoveryAnswerSchema = objectType({
  id: stringType(),
  text: stringType()
});
const RestAnswerChoiceSchema = objectType({
  id: stringType(),
  value: stringType(),
  productCount: numberType().optional(),
  name: stringType().optional(),
  canonicalValue: stringType().optional()
});
const RestDiscoveryQuestionSchema = objectType({
  id: stringType(),
  question: stringType(),
  answers: arrayType(RestDiscoveryAnswerSchema),
  allowOther: booleanType().optional(),
  productTypeId: numberType().optional(),
  answerRenderHint: enumType(["choice", "autocomplete", "searchable_dropdown"]).optional(),
  answerChoices: arrayType(RestAnswerChoiceSchema).nullable().optional()
});
const RestQuestionsResponseSchema = arrayType(RestDiscoveryQuestionSchema);
const RestFeedbackResponseSchema = objectType({
  success: booleanType(),
  feedbackId: stringType(),
  message: stringType().optional()
});
class FeedbackAPI {
  constructor(config) {
    this.api = new ApiClient({ baseUrl: config.apiBaseUrl, timeout: 1e4 });
    this.websiteCode = config.websiteCode;
    this.getSessionId = config.getSessionId;
  }
  /**
   * Submit feedback to the API
   */
  async submitFeedback(feedbackData) {
    const sessionId = this.getSessionId();
    if (!sessionId) {
      throw new APIError("Session expired. Please refresh the page.", {
        context: { reason: "no_session" }
      });
    }
    const payload = {
      session_id: sessionId,
      website_code: this.websiteCode,
      entity_type: feedbackData.entityType,
      entity_id: feedbackData.entityId,
      vote: feedbackData.vote,
      comment: feedbackData.comment ?? "",
      context: feedbackData.context ?? {}
    };
    try {
      const response = await this.api.post("/api/v1/feedback", payload);
      const normalized = normalizeFeedbackResponse(response.data);
      const validated = RestFeedbackResponseSchema.safeParse(normalized);
      return validated.success ? validated.data : { success: false, feedbackId: "" };
    } catch (error) {
      if (error instanceof APIError) {
        if (error.status === 400) {
          throw new APIError("Invalid feedback data. Please try again.", {
            cause: error,
            status: error.status
          });
        } else if (error.status === 404) {
          throw new APIError("Service not found. Please contact support.", {
            cause: error,
            status: error.status
          });
        } else if (error.status === 429) {
          throw new APIError("Too many requests. Please wait a moment.", {
            cause: error,
            status: error.status
          });
        } else if (error.status && error.status >= 500) {
          throw new APIError("Service error. Please try again later.", {
            cause: error,
            status: error.status
          });
        }
      }
      throw error;
    }
  }
  /**
   * Submit thumbs up feedback
   */
  async thumbsUp(entityId, entityType, options) {
    return this.submitFeedback({
      entityId,
      entityType,
      vote: 1,
      ...options
    });
  }
  /**
   * Submit thumbs down feedback
   */
  async thumbsDown(entityId, entityType, options) {
    return this.submitFeedback({
      entityId,
      entityType,
      vote: -1,
      ...options
    });
  }
}
function createFeedbackAPI(config) {
  return new FeedbackAPI(config);
}
const BIGCOMMERCE_HYDRATION_SOURCE = Object.freeze({
  products: "/bc-search-products",
  categories: "/bc-search-categories",
  bigCommerceStorefront: true
});
function resolveHydrationSource(adapter) {
  var _a;
  return ((_a = adapter.getHydrationSource) == null ? void 0 : _a.call(adapter)) ?? BIGCOMMERCE_HYDRATION_SOURCE;
}
const bigCommerceSearchPage = (query) => `/search.php?search_query=${encodeURIComponent(query)}`;
function resolveSearchPage(adapter) {
  return adapter.getSearchPage ? adapter.getSearchPage() : bigCommerceSearchPage;
}
const NullPlatformAdapter = {
  getPlatformName: () => "null",
  isInitialized: () => false,
  getProductSku: () => null,
  getCredentials: () => ({}),
  hydrateProducts: async (products) => products,
  hydrateCategories: async (categories) => categories
};
class PlatformAdapterRegistry {
  constructor() {
    this.adapter = NullPlatformAdapter;
  }
  /**
   * Register a platform adapter
   */
  register(adapter) {
    this.adapter = adapter;
  }
  /**
   * Get the current platform adapter
   */
  get() {
    return this.adapter;
  }
  /**
   * Check if a real adapter is registered
   */
  isInitialized() {
    return this.adapter !== NullPlatformAdapter && this.adapter.isInitialized();
  }
  /**
   * Reset to null adapter
   */
  reset() {
    this.adapter = NullPlatformAdapter;
  }
}
const platformRegistry = new PlatformAdapterRegistry();
function getPlatformAdapter() {
  const adapter = platformRegistry.get();
  if (!adapter.isInitialized()) {
    logger.warn("Platform adapter not initialized");
  }
  return adapter;
}
function requirePlatformAdapter() {
  const adapter = platformRegistry.get();
  if (!adapter.isInitialized()) {
    throw new PlatformNotInitializedError(adapter.getPlatformName());
  }
  return adapter;
}
function createPlatformAdapter(partial) {
  return {
    getPlatformName: partial.getPlatformName,
    isInitialized: partial.isInitialized ?? (() => true),
    getProductSku: partial.getProductSku ?? (() => null),
    getCredentials: partial.getCredentials ?? (() => ({})),
    hydrateProducts: partial.hydrateProducts ?? (async (products) => products),
    hydrateCategories: partial.hydrateCategories ?? (async (categories) => categories),
    ...partial.getHydrationSource ? { getHydrationSource: partial.getHydrationSource } : {},
    ...partial.getSearchPage ? { getSearchPage: partial.getSearchPage } : {}
  };
}
class ResponseTimer {
  constructor(callbacks, config = {}) {
    this.thinkingTimer = null;
    this.timeoutTimer = null;
    this.state = "idle";
    this.callbacks = callbacks;
    this.thinkingThreshold = config.thinkingThreshold ?? LATENCY.THINKING_THRESHOLD;
    this.responseTimeout = config.responseTimeout ?? LATENCY.RESPONSE_TIMEOUT;
  }
  /**
   * Start the latency timer (call when sending a query)
   */
  start() {
    this.cancel();
    this.state = "waiting";
    this.thinkingTimer = setTimeout(() => {
      var _a, _b;
      this.state = "thinking";
      (_b = (_a = this.callbacks).onThinking) == null ? void 0 : _b.call(_a);
    }, this.thinkingThreshold);
    this.timeoutTimer = setTimeout(() => {
      var _a, _b;
      this.state = "timeout";
      (_b = (_a = this.callbacks).onTimeout) == null ? void 0 : _b.call(_a);
    }, this.responseTimeout);
  }
  /**
   * Cancel the timer (call when any response is received)
   */
  cancel() {
    var _a, _b;
    if (this.thinkingTimer) {
      clearTimeout(this.thinkingTimer);
      this.thinkingTimer = null;
    }
    if (this.timeoutTimer) {
      clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
    if (this.state !== "idle") {
      this.state = "idle";
      (_b = (_a = this.callbacks).onCancel) == null ? void 0 : _b.call(_a);
    }
  }
  /**
   * Get current latency state
   */
  getState() {
    return this.state;
  }
  /**
   * Check if timer is currently running
   */
  isRunning() {
    return this.state !== "idle";
  }
  /**
   * Clean up timers (call on unmount)
   */
  destroy() {
    this.cancel();
  }
}
function createResponseTimer(callbacks, config) {
  return new ResponseTimer(callbacks, config);
}
const filterEmptyContent = (sources) => sources.filter((source) => {
  var _a, _b;
  const { data } = source;
  if (!data) return false;
  return !!((_a = data.name) == null ? void 0 : _a.trim()) && !!((_b = data.url) == null ? void 0 : _b.trim());
});
const normalizeUrl = (url) => {
  const trimmed2 = url.trim();
  return trimmed2.endsWith("/") && trimmed2.length > 1 ? trimmed2.slice(0, -1) : trimmed2;
};
const dedupeByUrl = (sources) => {
  var _a, _b, _c;
  const seen = /* @__PURE__ */ new Map();
  for (const source of sources) {
    const raw = ((_a = source.data) == null ? void 0 : _a.url) ?? "";
    const key = normalizeUrl(raw);
    if (!key) {
      seen.set(raw, source);
      continue;
    }
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, source);
    } else {
      if (raw.endsWith("/") && !((_c = (_b = existing.data) == null ? void 0 : _b.url) == null ? void 0 : _c.endsWith("/"))) continue;
      seen.set(key, source);
    }
  }
  return [...seen.values()];
};
const filterRedundantContent = (sources, pairs) => {
  if (!(pairs == null ? void 0 : pairs.length)) return sources;
  const normalizedUrls = new Set(sources.map((s) => {
    var _a;
    return normalizeUrl(((_a = s.data) == null ? void 0 : _a.url) ?? "");
  }));
  const toRemove = /* @__PURE__ */ new Set();
  for (const [removable, required] of pairs) {
    if (normalizedUrls.has(normalizeUrl(required)) && normalizedUrls.has(normalizeUrl(removable))) {
      toRemove.add(normalizeUrl(removable));
    }
  }
  if (toRemove.size === 0) return sources;
  return sources.filter((s) => {
    var _a;
    return !toRemove.has(normalizeUrl(((_a = s.data) == null ? void 0 : _a.url) ?? ""));
  });
};
function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
}
var removeMarkdown;
var hasRequiredRemoveMarkdown;
function requireRemoveMarkdown() {
  if (hasRequiredRemoveMarkdown) return removeMarkdown;
  hasRequiredRemoveMarkdown = 1;
  removeMarkdown = function(md, options) {
    options = options || {};
    options.listUnicodeChar = options.hasOwnProperty("listUnicodeChar") ? options.listUnicodeChar : false;
    options.stripListLeaders = options.hasOwnProperty("stripListLeaders") ? options.stripListLeaders : true;
    options.gfm = options.hasOwnProperty("gfm") ? options.gfm : true;
    options.useImgAltText = options.hasOwnProperty("useImgAltText") ? options.useImgAltText : true;
    options.abbr = options.hasOwnProperty("abbr") ? options.abbr : false;
    options.replaceLinksWithURL = options.hasOwnProperty("replaceLinksWithURL") ? options.replaceLinksWithURL : false;
    options.separateLinksAndTexts = options.hasOwnProperty("separateLinksAndTexts") ? options.separateLinksAndTexts : null;
    options.htmlTagsToSkip = options.hasOwnProperty("htmlTagsToSkip") ? options.htmlTagsToSkip : [];
    options.throwError = options.hasOwnProperty("throwError") ? options.throwError : false;
    var output = md || "";
    output = output.replace(/^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/gm, "");
    try {
      if (options.stripListLeaders) {
        if (options.listUnicodeChar)
          output = output.replace(/^([\s\t]*)([\*\-\+]|\d+\.)\s+/gm, options.listUnicodeChar + " $1");
        else
          output = output.replace(/^([\s\t]*)([\*\-\+]|\d+\.)\s+/gm, "$1");
      }
      if (options.gfm) {
        output = output.replace(/\n={2,}/g, "\n").replace(/~{3}.*\n/g, "").replace(/~~/g, "").replace(/```(?:.*)\n([\s\S]*?)```/g, (_, code) => code.trim());
      }
      if (options.abbr) {
        output = output.replace(/\*\[.*\]:.*\n/, "");
      }
      let htmlReplaceRegex = /<[^>]*>/g;
      if (options.htmlTagsToSkip && options.htmlTagsToSkip.length > 0) {
        const joinedHtmlTagsToSkip = options.htmlTagsToSkip.join("|");
        htmlReplaceRegex = new RegExp(
          `<(?!/?(${joinedHtmlTagsToSkip})(?=>|s[^>]*>))[^>]*>`,
          "g"
        );
      }
      if (options.separateLinksAndTexts) {
        output = output.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1" + options.separateLinksAndTexts + "$2");
      }
      output = output.replace(htmlReplaceRegex, "").replace(/^[=\-]{2,}\s*$/g, "").replace(/\[\^.+?\](\: .*?$)?/g, "").replace(/\s{0,2}\[.*?\]: .*?$/g, "").replace(/\!\[(.*?)\][\[\(].*?[\]\)]/g, options.useImgAltText ? "$1" : "").replace(/\[([\s\S]*?)\]\s*[\(\[](.*?)[\)\]]/g, options.replaceLinksWithURL ? "$2" : "$1").replace(/^(\n)?\s{0,3}>\s?/gm, "$1").replace(/^\s{1,2}\[(.*?)\]: (\S+)( ".*?")?\s*$/g, "").replace(/^(\n)?\s{0,}#{1,6}\s*( (.+))? +#+$|^(\n)?\s{0,}#{1,6}\s*( (.+))?$/gm, "$1$3$4$6").replace(/([\*]+)(\S)(.*?\S)??\1/g, "$2$3").replace(/(^|\W)([_]+)(\S)(.*?\S)??\2($|\W)/g, "$1$3$4$5").replace(/(`{3,})(.*?)\1/gm, "$2").replace(/`(.+?)`/g, "$1").replace(/~(.*?)~/g, "$1");
    } catch (e) {
      if (options.throwError) throw e;
      console.error("remove-markdown encountered error: %s", e);
      return md;
    }
    return output;
  };
  return removeMarkdown;
}
var removeMarkdownExports = requireRemoveMarkdown();
const removeMd = /* @__PURE__ */ getDefaultExportFromCjs(removeMarkdownExports);
const MAX_SUMMARY_CHARS = 200;
function cleanText(raw = "") {
  if (!raw) return "";
  const lines = raw.split("\n");
  const filtered = [];
  let inToc = false;
  for (const line of lines) {
    const trimmed2 = line.trim();
    if (!trimmed2) continue;
    if (/^table of contents$/i.test(trimmed2)) {
      inToc = true;
      continue;
    }
    if (/^toggle$/i.test(trimmed2)) {
      continue;
    }
    if (inToc) {
      if (/^[*-]\s*\[.*]\(.*\)/i.test(trimmed2)) {
        continue;
      }
      if (/^\*?\s*\[.*]\(.*\)/i.test(trimmed2)) {
        continue;
      }
      if (/^#{1,6}\s*/.test(trimmed2)) {
        inToc = false;
      } else {
        continue;
      }
    }
    if (/^#{1,6}\s*/.test(trimmed2)) {
      continue;
    }
    filtered.push(trimmed2);
  }
  let text = filtered.join(" ");
  text = removeMd(text, { listUnicodeChar: "", useImgAltText: true });
  text = text.replace(/\s+/g, " ").trim();
  return text;
}
function shortenText(text, limit = MAX_SUMMARY_CHARS) {
  if (!text) return "";
  if (text.length <= limit) return text;
  return text.slice(0, limit).trimEnd();
}
function transformSummary(rawSummary) {
  return shortenText(cleanText(rawSummary));
}
function extractSkusFromMarkdown(content) {
  if (!content) return [];
  const skus = /* @__PURE__ */ new Set();
  let match;
  const markdownLinkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  while ((match = markdownLinkRegex.exec(content)) !== null) {
    const linkText = match[1] ?? "";
    const skuMatch = linkText.match(/\(SKU:\s*(\d+)\)|SKU:\s*(\d+)/i);
    if (skuMatch) {
      const sku = skuMatch[1] ?? skuMatch[2] ?? "";
      if (sku) skus.add(sku);
    }
  }
  const format1Regex = /\[product\s+sku=['"]([^'"]+)['"]\][^[]+\[\/product\]/g;
  while ((match = format1Regex.exec(content)) !== null) {
    if (match[1]) skus.add(match[1]);
  }
  const format2Regex = /\[[^\]]+\]\(sku=['"]([^'"]+)['"]\)/g;
  while ((match = format2Regex.exec(content)) !== null) {
    if (match[1]) skus.add(match[1]);
  }
  const format3Regex = /\[.+?\s+SKU:\s*(\d+)\]/g;
  while ((match = format3Regex.exec(content)) !== null) {
    if (match[1]) skus.add(match[1]);
  }
  return Array.from(skus);
}
const NOUN_CAPITALISING_LANGUAGES = /* @__PURE__ */ new Set(["de"]);
function inlineTypeName(name, locale = getLocale()) {
  if (NOUN_CAPITALISING_LANGUAGES.has(primarySubtag(locale))) return name;
  return name.replace(/\S+/g, (word) => {
    const parts = word.split("-");
    const joinedToAcronym = parts.some(hasInnerCapital);
    return parts.map((part) => keepsCase(part, joinedToAcronym) ? part : part.toLowerCase()).join("-");
  });
}
function hasInnerCapital(part) {
  return /[A-Z]/.test(part.slice(1));
}
function keepsCase(part, joinedToAcronym) {
  return hasInnerCapital(part) || joinedToAcronym && part === part.toUpperCase();
}
const es = {
  "common.close": "Cerrar",
  "common.clear": "Borrar",
  "common.send": "Enviar",
  "common.tryAgain": "Reintentar",
  "common.or": "o",
  "common.unableToConnect": "No se pudo conectar",
  "common.somethingWentWrong": "Algo salió mal",
  "common.serviceUnavailable": "El servicio no está disponible en este momento. Vuelve a intentarlo en unos instantes.",
  "common.requestFailed": "Se produjo un error al procesar tu solicitud. Vuelve a intentarlo.",
  "connection.connecting": "Conectando{dots}",
  "connection.reconnectingDots": "Reconectando{dots} ({attempt}/{max})",
  "connection.reconnectingCount": "Reconectando... ({attempt}/{max})",
  "connection.reconnecting": "Reconectando...",
  "connection.nextTry": "Nuevo intento en {seconds} s ({attempt}/{max})",
  "connection.retryIn": "Reconectando en {seconds} s",
  "connection.unableToConnectAssistant": "No se pudo conectar con el asistente.",
  "connection.lostWaiting": "Se perdió la conexión mientras esperábamos la respuesta.",
  "connection.couldNotReach": "No pudimos comunicarnos con el asistente. Revisa tu conexión e inténtalo de nuevo.",
  "search.dialogLabel": "Búsqueda con IA",
  "search.closeSearch": "Cerrar búsqueda",
  "search.askAssistant": "Pregúntale al asistente",
  "search.supportLabel": "Habla con un especialista",
  "search.backToSearch": "Volver a la búsqueda",
  "search.findGuide": "Encuentra tus {subject}",
  "search.askFollowUp": "Haz otra pregunta",
  "search.askAnything": "Pregunta lo que quieras",
  "search.verifyDetails": "Verifica los detalles en las páginas de los productos.",
  "search.recommended": "Recomendados",
  "search.shopByCategory": "Compra por categoría",
  "search.guidesAndDocs": "Guías y documentación",
  "search.askForAnswer": "{answer}: preguntar solo por {answer}",
  "search.previousProducts": "Productos anteriores",
  "search.nextProducts": "Productos siguientes",
  "search.thisConversation": "Esta conversación",
  "search.trending": "Tendencias",
  "search.seeAllResults": "Ver todos los resultados",
  "search.seeAllFiltered": "Ver todos los resultados de {filters}",
  "quickFilter.by": "Filtrar por {label}",
  "quickFilter.results": "Filtrar resultados",
  "quickFilter.applied": "Filtros aplicados",
  "quickFilter.remove": "Quitar filtro: {label}",
  "search.resultCount": { one: "{count} resultado", other: "{count} resultados" },
  "input.placeholderTop": "Busca o pregunta lo que quieras…",
  "input.placeholderCategory": "Pregunta lo que quieras…",
  "input.placeholderDefault": "Pregunta lo que quieras",
  "input.formLabel": "Haz una pregunta",
  "input.fieldLabel": "Escribe tu pregunta",
  "input.sending": "Enviando mensaje...",
  "input.sendMessage": "Enviar mensaje",
  "input.maxLength": "Máximo {max} caracteres",
  "input.jumpViewMore": "Presiona Enter para ver más de {label}",
  "input.jumpNavigate": "Presiona Enter para ir a {label}",
  "input.goTo": "Ir a {label}",
  "input.searchFor": "Buscar {query}",
  "input.askToggle": "o haz una pregunta",
  "input.newConversation": "Nueva conversación",
  "empty.askPrompt": "Haz una pregunta.",
  "empty.exampleBestOptions": "¿Cuáles son las mejores opciones?",
  "empty.exampleCompare": "Comparar productos",
  "empty.exampleHelpChoose": "Ayúdame a elegir",
  "empty.examplesLabel": "Preguntas de ejemplo para empezar",
  "section.products": "Productos",
  "section.categories": "Categorías",
  "section.brands": "Marcas",
  "section.guidesHelp": "Guías y ayuda",
  "section.relatedContent": "Contenido relacionado",
  "sheet.noProducts": "Ningún producto coincide con “{query}”.",
  "sheet.tryBroader": "Prueba con un término más general o pide una recomendación.",
  "sheet.popularSearches": "Búsquedas populares",
  "sheet.tryAsking": "Prueba a preguntar",
  "sheet.refine": "Refinar búsqueda",
  "sheet.suggestions": "Sugerencias",
  "price.was": "Antes",
  "price.range": "De {from} a {to}",
  "price.from": "Desde {price}",
  "price.loading": "Cargando precio",
  "price.save": "Ahorra {percent}%",
  "sheet.rating": "Calificación: {rating} de 5",
  "sheet.ratingWithCount": { one: "Calificación: {rating} de 5, {count} reseña", other: "Calificación: {rating} de 5, {count} reseñas" },
  "results.seeMore": "Ver más",
  "results.showMore": "Mostrar más",
  "results.seeMoreCount": { one: "Ver más ({count})", other: "Ver más ({count})" },
  "results.empty": "Los resultados aparecerán aquí mientras buscas",
  "card.topPick": "Mejor opción",
  "card.runnerUp": "Segunda opción",
  "card.inStock": "Disponible",
  "card.outOfStock": "Agotado",
  "card.view": "Ver {name}",
  "card.viewByBrand": "Ver {name} de {brand}",
  "card.viewProduct": "Ver producto",
  "card.buyTopPick": "Comprar la mejor opción",
  "card.complianceNotice": "Aviso legal:",
  "card.readArticle": "Leer artículo: {title}",
  "tag.topPick": "Mejor opción",
  "tag.runnerUp": "Segunda opción",
  "tag.badFit": "No encaja",
  "cq.showMatches": "Ver resultados",
  "cq.continue": "Continuar",
  "cq.progress": "{answered} de {total} respondidas",
  "cq.pickAny": "Elige las que quieras",
  "cq.search": "Buscar",
  "cq.searchLabel": "Buscar: {question}",
  "cq.somethingElseDescribe": "¿Otra cosa? Descríbela",
  "cq.somethingElse": "Otra cosa…",
  "intent.narrowDown": "Para afinar la búsqueda",
  "intent.other": "Otro",
  "intent.typeAnswer": "Escribe tu respuesta...",
  "options.popular": "Populares",
  "options.quickPicks": "Selección rápida",
  "options.quickPicksFor": "{question}: selección rápida",
  "options.more": "Más opciones",
  "options.moreFor": "{question}: más opciones",
  "options.filtered": "Opciones filtradas",
  "options.filteredFor": "{question}: opciones filtradas",
  "options.search": { one: "Buscar entre {count} opción…", other: "Buscar entre {count} opciones…" },
  "options.clearSearch": "Borrar búsqueda",
  "options.showAll": { one: "Mostrar {count} opción", other: "Mostrar las {count} opciones" },
  "options.showFewer": "Mostrar menos opciones",
  "options.showingAll": { one: "Se muestra {count} opción", other: "Se muestran las {count} opciones" },
  "options.matchCount": "{count} de {total}",
  "options.noneMatch": "Ninguna opción coincide con «{query}»",
  "options.noMatches": "Sin resultados",
  "options.filterLabel": "O filtra aquí",
  "options.filterPlaceholder": "Filtrar opciones…",
  "chat.label": "Chat del asistente de productos",
  "chat.messages": "Mensajes de la conversación",
  "chat.askSection": "Sección para hacer una pregunta",
  "chat.collapseSuggestions": "Contraer las preguntas sugeridas",
  "chat.pickLabelled": "{label}: {answer}",
  "chat.picksJoined": "{picks}, {pick}",
  "form.open": "Añadir detalles",
  "form.open.sizing": "Añade los detalles de tu talla para encontrar el ajuste perfecto.",
  "form.edit": "Editar detalles",
  "form.edit.sizing": "Editar los detalles de tu talla",
  "form.target": "{value}",
  "form.target.sizing": "Talla: {value}",
  "form.save": "Guardar",
  "form.choose": "Elige…",
  "form.cancel": "Cancelar",
  "form.number": "{value} {unit}",
  "fit.value": "Te queda: {value}",
  "fit.basis": "Te queda para {basis}",
  "fit.closest": "Lo más cercano: {value}",
  "fit.closestBasis": "Lo más cercano para {basis}",
  "chat.loading": "Cargando respuesta...",
  "chat.hideSteps": "Ocultar pasos",
  "chat.steps": { one: "{count} paso", other: "{count} pasos" },
  "nav.label": "Navegación de mensajes",
  "nav.group": "Navegar entre mensajes",
  "nav.previous": "Mensaje anterior",
  "nav.next": "Mensaje siguiente",
  "nav.position": "Mensaje {current} de {total}",
  "chips.askLabel": "Preguntar: {text}",
  "chips.suggested": "Preguntas sugeridas",
  "privacy.toggle": "Privacidad y configuración",
  "privacy.toggleExpanded": "Privacidad y configuración, expandido",
  "privacy.toggleCollapsed": "Privacidad y configuración, contraído",
  "privacy.options": "Opciones de privacidad",
  "privacy.consentUnavailable": "Consentimiento de seguimiento, desactivado porque el seguimiento del sitio está apagado",
  "privacy.consentEnabled": "Consentimiento de seguimiento, activado",
  "privacy.consentDisabled": "Consentimiento de seguimiento, desactivado",
  "privacy.enableViaCookies": "Activa el seguimiento en las preferencias de cookies del sitio",
  "privacy.consentReadMore": "Consentimiento de seguimiento ({link})",
  "privacy.readMore": "más información",
  "privacy.clearSessionLabel": "Borrar la sesión de chat",
  "privacy.clearSession": "Borrar sesión",
  "privacy.disclaimer": "Esta conversación usa IA. La supervisamos continuamente para garantizar resultados de calidad.",
  "privacy.readPolicy": "Consulta nuestra {link}.",
  "privacy.policyLink": "Política de privacidad",
  "status.thinking.1": "Analizando tu pregunta...",
  "status.thinking.2": "Entendiendo lo que necesitas...",
  "status.thinking.3": "Procesando tu solicitud...",
  "status.searching.1": "Buscando productos...",
  "status.searching.2": "Explorando nuestro catálogo...",
  "status.searching.3": "Buscando opciones relevantes...",
  "status.generating.1": "Escribiendo la respuesta...",
  "status.generating.2": "Preparando tu respuesta...",
  "status.generating.3": "Preparando recomendaciones...",
  "status.productRecommendation.1": "Y ahora, describiendo el producto ideal...",
  "status.productRecommendation.2": "Destacando las características clave...",
  "status.productRecommendation.3": "Explicando por qué te conviene...",
  "status.selectingProducts.1": "Buscando el producto adecuado...",
  "status.selectingProducts.2": "Evaluando opciones...",
  "status.selectingProducts.3": "Comparando características...",
  "status.finalizing.1": "Finalizando...",
  "status.finalizing.2": "Terminando...",
  "status.finalizing.3": "Ya casi...",
  "status.awaitingClarification.1": "Esperando tu respuesta...",
  "status.awaitingClarification.2": "Listo para tu respuesta...",
  "status.awaitingClarification.3": "En espera...",
  "status.error.1": "Ocurrió un error",
  "status.error.2": "Algo salió mal",
  "status.error.3": "No se pudo completar",
  "status.processing": "Procesando...",
  "feedback.options": "Opciones de comentarios",
  "feedback.question": "¿Te resultó útil?",
  "feedback.yes": "Sí, me resultó útil",
  "feedback.no": "No, no me resultó útil",
  "feedback.placeholder": "Cuéntanos por qué (opcional)",
  "feedback.inputLabel": "Comentario (opcional)",
  "feedback.submitting": "Enviando...",
  "feedback.submit": "Enviar comentario",
  "feedback.thanks": "¡Gracias por tus comentarios!",
  "feedback.failed": "No se pudo enviar el comentario",
  "srp.dialogLabel": "Resultados de búsqueda",
  "srp.searchProducts": "Buscar productos",
  "srp.close": "Cerrar resultados de búsqueda",
  "srp.soundsLikeQuestion": "Eso parece una pregunta.",
  "teaser.expand": "Expandir la guía de compra",
  "teaser.collapse": "Contraer la guía de compra",
  "teaser.dismiss": "Cerrar la guía de compra",
  "teaser.quickQuestions": "Unas preguntas rápidas",
  "teaser.headlineNoType": "Encuentra tu opción",
  "fit.eyebrow": "Compatibilidad",
  "fit.headline": "¿Este producto es para mí?",
  "fit.privacyBlurb": "Las respuestas se generan con IA y pueden contener errores. No vendemos ni compartimos tus respuestas.",
  "fit.resultsTitle": "¿Es este el producto adecuado para mí?",
  "fit.resultsSubtitle": "Según tus respuestas, esta es nuestra valoración de este producto para lo que necesitas.",
  "fit.expandResults": "Mostrar recomendaciones",
  "fit.collapseResults": "Ocultar recomendaciones",
  "fit.resultsEyebrow": "Guía de compra",
  "fit.seeRecommendation": "Ver nuestra recomendación",
  "fit.evaluating": "Comprobando si el producto encaja contigo...",
  "fit.whyMatch": "Por qué encaja",
  "fit.forYourHost": "Para tu {host}: {fits}",
  "fit.madeFor": "Hecho para {fits}",
  "fit.switchTo": "Cambiar a {variant}",
  "fit.ourAssessment": "Nuestra evaluación",
  "fit.recommendAnother": "¿Podemos recomendarle otra opción?",
  "fit.thisProduct": "Este producto",
  "fit.meets": "Cumple su respuesta:",
  "fit.misses": "No cumple su respuesta:",
  "fit.goodFitSoldOut": "Encaja bien, pero está agotado para tu equipo. Esta es la siguiente mejor opción",
  "fit.poweredByAi": "Con tecnología de IA",
  "fit.askQuestion": "Haz una pregunta",
  "guide.title": "Guía de compra",
  "guide.askSubmit": "Ir",
  "guide.youSaid": "Dijiste",
  "guide.fitsYour": "Para tu {host}",
  "guide.forgetGear": "Olvidar {host}",
  "guide.gearForgotten": "Olvidamos tu equipo. La guía empieza de nuevo.",
  "guide.gearNotForgotten": "No pudimos olvidar tu equipo. Inténtalo de nuevo.",
  "guide.loading": "Cargando la guía...",
  "guide.loadingQuestion": "Cargando la pregunta...",
  "guide.stepOf": "{n} de {total}",
  "guide.privacy": "Seguridad y privacidad",
  "guide.minimize": "Minimizar la guía de compra",
  "guide.backToQuestions": "Volver a las preguntas",
  "guide.finding": "Buscando el {subject} ideal para ti.",
  "guide.basedOn": "Según",
  "guide.reviewersSay": "Lo que dicen las reseñas",
  "guide.reviewBasis": { one: "Resumen de {count} reseña", other: "Resumen de {count} reseñas" },
  "guide.fits": "Compatible con {size}",
  "guide.resultsDisclaimer": "Los resultados se basan en los datos de nuestro catálogo. Usamos IA para encontrar y describir productos. Verifica antes de comprar.",
  "guide.adviceTitle": "Te damos nuestra recomendación.",
  "guide.adviceIntro": "Comparamos las opciones con tus respuestas y elegimos las que mejor encajan, con sus pros y contras.",
  "guide.adviceIntroFor": "Comparamos las opciones de {categoryLower} con tus respuestas y elegimos las que mejor encajan, con sus pros y contras.",
  "guide.startOver": "Empezar de nuevo",
  "reviews.customersSay": "Opiniones de clientes",
  "reviews.customersLike": "A los clientes les gusta",
  "reviews.show": "Mostrar opiniones",
  "reviews.hide": "Ocultar opiniones",
  "reviews.close": "Cerrar opiniones",
  "guide.questionOf": "Pregunta {n} de {total}",
  "guide.percentComplete": "{percent} % completado",
  "guide.progressLabel": "Pregunta {n} de {total}, {percent} % completado",
  "guide.useCaseScore": "{score} de 5",
  "guide.benefits": "BENEFICIOS",
  "guide.fallbackAttention": "Necesito tu atención...",
  "guide.noResultsTitle": "No encontramos productos que encajen",
  "guide.noResultsText": "No encontramos productos que cumplan tus requisitos. Prueba a cambiar tus respuestas para ampliar la búsqueda.",
  "guide.tryDifferentAnswers": "Probar otras respuestas",
  "guide.startGuide": "Empezar guía",
  "guide.startGuideShort": "",
  "guide.askQuestion": "o haz una pregunta",
  "guide.headline": "Encuentra tu {subject}.",
  "guide.headlineShort": "",
  "guide.subtitle": "Responde unas preguntas rápidas y encuentra tu {subject}."
};
const fr = {
  "common.close": "Fermer",
  "common.clear": "Effacer",
  "common.send": "Envoyer",
  "common.tryAgain": "Réessayer",
  "common.or": "ou",
  "common.unableToConnect": "Connexion impossible",
  "common.somethingWentWrong": "Une erreur s'est produite",
  "common.serviceUnavailable": "Le service est momentanément indisponible. Réessaie dans un instant.",
  "common.requestFailed": "Une erreur s'est produite lors du traitement de ta demande. Réessaie.",
  "connection.connecting": "Connexion{dots}",
  "connection.reconnectingDots": "Reconnexion{dots} ({attempt}/{max})",
  "connection.reconnectingCount": "Reconnexion... ({attempt}/{max})",
  "connection.reconnecting": "Reconnexion...",
  "connection.nextTry": "Nouvel essai dans {seconds} s ({attempt}/{max})",
  "connection.retryIn": "Reconnexion dans {seconds} s",
  "connection.unableToConnectAssistant": "Impossible de se connecter à l'assistant.",
  "connection.lostWaiting": "Connexion perdue en attendant la réponse.",
  "connection.couldNotReach": "Impossible de joindre l'assistant. Vérifie ta connexion et réessaie.",
  "search.dialogLabel": "Recherche IA",
  "search.closeSearch": "Fermer la recherche",
  "search.askAssistant": "Demande à l'assistant",
  "search.supportLabel": "Parle à un spécialiste",
  "search.backToSearch": "Retour à la recherche",
  "search.findGuide": "Trouve tes {subject}",
  "search.askFollowUp": "Pose une autre question",
  "search.askAnything": "Demande ce que tu veux",
  "search.verifyDetails": "Vérifie les détails sur les pages des produits.",
  "search.recommended": "Recommandés",
  "search.shopByCategory": "Parcourir par catégorie",
  "search.guidesAndDocs": "Guides et documentation",
  "search.askForAnswer": "{answer} : demander uniquement {answer}",
  "search.previousProducts": "Produits précédents",
  "search.nextProducts": "Produits suivants",
  "search.thisConversation": "Cette conversation",
  "search.trending": "Tendances",
  "search.seeAllResults": "Voir tous les résultats",
  "search.seeAllFiltered": "Voir tous les résultats pour {filters}",
  "quickFilter.by": "Filtrer par {label}",
  "quickFilter.results": "Filtrer les résultats",
  "quickFilter.applied": "Filtres appliqués",
  "quickFilter.remove": "Retirer le filtre : {label}",
  "search.resultCount": { one: "{count} résultat", other: "{count} résultats" },
  "input.placeholderTop": "Cherche ou demande ce que tu veux…",
  "input.placeholderCategory": "Demande ce que tu veux…",
  "input.placeholderDefault": "Demande ce que tu veux",
  "input.formLabel": "Pose une question",
  "input.fieldLabel": "Écris ta question",
  "input.sending": "Envoi du message...",
  "input.sendMessage": "Envoyer le message",
  "input.maxLength": "{max} caractères maximum",
  "input.jumpViewMore": "Appuie sur Entrée pour voir plus : {label}",
  "input.jumpNavigate": "Appuie sur Entrée pour ouvrir {label}",
  "input.goTo": "Aller à {label}",
  "input.searchFor": "Rechercher {query}",
  "input.askToggle": "ou pose une question",
  "input.newConversation": "Nouvelle conversation",
  "empty.askPrompt": "Pose une question.",
  "empty.exampleBestOptions": "Quelles sont les meilleures options ?",
  "empty.exampleCompare": "Comparer des produits",
  "empty.exampleHelpChoose": "Aide-moi à choisir",
  "empty.examplesLabel": "Exemples de questions pour commencer",
  "section.products": "Produits",
  "section.categories": "Catégories",
  "section.brands": "Marques",
  "section.guidesHelp": "Guides et aide",
  "section.relatedContent": "Contenu associé",
  "sheet.noProducts": "Aucun produit ne correspond à « {query} ».",
  "sheet.tryBroader": "Essaie un terme plus général ou demande une recommandation.",
  "sheet.popularSearches": "Recherches populaires",
  "sheet.tryAsking": "Essaie de demander",
  "sheet.refine": "Affiner la recherche",
  "sheet.suggestions": "Suggestions",
  "price.was": "Avant",
  "price.range": "De {from} à {to}",
  "price.from": "À partir de {price}",
  "price.loading": "Chargement du prix",
  "price.save": "Économise {percent} %",
  "sheet.rating": "Noté {rating} sur 5",
  "sheet.ratingWithCount": { one: "Noté {rating} sur 5, {count} avis", other: "Noté {rating} sur 5, {count} avis" },
  "results.seeMore": "Voir plus",
  "results.showMore": "Afficher plus",
  "results.seeMoreCount": { one: "Voir plus ({count})", other: "Voir plus ({count})" },
  "results.empty": "Les résultats s'afficheront ici pendant ta recherche",
  "card.topPick": "Meilleur choix",
  "card.runnerUp": "Alternative",
  "card.inStock": "En stock",
  "card.outOfStock": "Rupture de stock",
  "card.view": "Voir {name}",
  "card.viewByBrand": "Voir {name} de {brand}",
  "card.viewProduct": "Voir le produit",
  "card.buyTopPick": "Acheter le meilleur choix",
  "card.complianceNotice": "Avis de conformité :",
  "card.readArticle": "Lire l'article : {title}",
  "tag.topPick": "Meilleur choix",
  "tag.runnerUp": "Alternative",
  "tag.badFit": "Ne convient pas",
  "cq.showMatches": "Voir les résultats",
  "cq.continue": "Continuer",
  "cq.progress": "Réponses : {answered} sur {total}",
  "cq.pickAny": "Plusieurs choix possibles",
  "cq.search": "Rechercher",
  "cq.searchLabel": "Rechercher : {question}",
  "cq.somethingElseDescribe": "Autre chose ? Décris-le",
  "cq.somethingElse": "Autre chose…",
  "intent.narrowDown": "Pour affiner",
  "intent.other": "Autre",
  "intent.typeAnswer": "Écris ta réponse...",
  "options.popular": "Populaires",
  "options.quickPicks": "Choix rapides",
  "options.quickPicksFor": "{question} : choix rapides",
  "options.more": "Plus d'options",
  "options.moreFor": "{question} : plus d'options",
  "options.filtered": "Options filtrées",
  "options.filteredFor": "{question} : options filtrées",
  "options.search": { one: "Rechercher parmi {count} option…", other: "Rechercher parmi {count} options…" },
  "options.clearSearch": "Effacer la recherche",
  "options.showAll": { one: "Afficher {count} option", other: "Afficher les {count} options" },
  "options.showFewer": "Afficher moins d'options",
  "options.showingAll": { one: "{count} option affichée", other: "Les {count} options sont affichées" },
  "options.matchCount": "{count} sur {total}",
  "options.noneMatch": "Aucune option ne correspond à « {query} »",
  "options.noMatches": "Aucun résultat",
  "options.filterLabel": "Ou affine ici",
  "options.filterPlaceholder": "Filtrer les options…",
  "chat.label": "Chat de l'assistant produits",
  "chat.messages": "Messages de la conversation",
  "chat.askSection": "Section pour poser une question",
  "chat.collapseSuggestions": "Réduire les suggestions de questions",
  "chat.pickLabelled": "{label} : {answer}",
  "chat.picksJoined": "{picks}, {pick}",
  "form.open": "Ajouter des détails",
  "form.open.sizing": "Ajoute tes mensurations pour trouver la taille idéale.",
  "form.edit": "Modifier les détails",
  "form.edit.sizing": "Modifier tes mensurations",
  "form.target": "{value}",
  "form.target.sizing": "Taille : {value}",
  "form.save": "Enregistrer",
  "form.choose": "Choisis…",
  "form.cancel": "Annuler",
  "form.number": "{value} {unit}",
  "fit.value": "Convient : {value}",
  "fit.basis": "Convient pour {basis}",
  "fit.closest": "Le plus proche : {value}",
  "fit.closestBasis": "Le plus proche pour {basis}",
  "chat.loading": "Chargement de la réponse...",
  "chat.hideSteps": "Masquer les étapes",
  "chat.steps": { one: "{count} étape", other: "{count} étapes" },
  "nav.label": "Navigation des messages",
  "nav.group": "Naviguer entre les messages",
  "nav.previous": "Message précédent",
  "nav.next": "Message suivant",
  "nav.position": "Message {current} sur {total}",
  "chips.askLabel": "Demander : {text}",
  "chips.suggested": "Questions suggérées",
  "privacy.toggle": "Confidentialité et paramètres",
  "privacy.toggleExpanded": "Confidentialité et paramètres, développé",
  "privacy.toggleCollapsed": "Confidentialité et paramètres, réduit",
  "privacy.options": "Options de confidentialité",
  "privacy.consentUnavailable": "Consentement au suivi, désactivé car le suivi du site est désactivé",
  "privacy.consentEnabled": "Consentement au suivi, activé",
  "privacy.consentDisabled": "Consentement au suivi, désactivé",
  "privacy.enableViaCookies": "Active le suivi dans les préférences de cookies du site",
  "privacy.consentReadMore": "Consentement au suivi ({link})",
  "privacy.readMore": "en savoir plus",
  "privacy.clearSessionLabel": "Effacer la session de chat",
  "privacy.clearSession": "Effacer la session",
  "privacy.disclaimer": "Cette conversation utilise l'IA. Nous la surveillons en continu pour garantir des résultats de qualité.",
  "privacy.readPolicy": "Consulte notre {link}.",
  "privacy.policyLink": "Politique de confidentialité",
  "status.thinking.1": "Analyse de ta question...",
  "status.thinking.2": "Compréhension de tes besoins...",
  "status.thinking.3": "Traitement de ta demande...",
  "status.searching.1": "Recherche de produits...",
  "status.searching.2": "Exploration de notre catalogue...",
  "status.searching.3": "Recherche d'options pertinentes...",
  "status.generating.1": "Rédaction de la réponse...",
  "status.generating.2": "Préparation de ta réponse...",
  "status.generating.3": "Préparation des recommandations...",
  "status.productRecommendation.1": "Et maintenant, description du produit idéal...",
  "status.productRecommendation.2": "Mise en avant des points clés...",
  "status.productRecommendation.3": "Pourquoi ce choix te convient...",
  "status.selectingProducts.1": "Recherche du bon produit...",
  "status.selectingProducts.2": "Évaluation des options...",
  "status.selectingProducts.3": "Comparaison des caractéristiques...",
  "status.finalizing.1": "Finalisation...",
  "status.finalizing.2": "On termine...",
  "status.finalizing.3": "Presque fini...",
  "status.awaitingClarification.1": "En attente de ta réponse...",
  "status.awaitingClarification.2": "Prêt pour ta réponse...",
  "status.awaitingClarification.3": "En attente...",
  "status.error.1": "Une erreur est survenue",
  "status.error.2": "Un problème est survenu",
  "status.error.3": "Impossible de terminer",
  "status.processing": "Traitement...",
  "feedback.options": "Options d'avis",
  "feedback.question": "C'était utile ?",
  "feedback.yes": "Oui, c'était utile",
  "feedback.no": "Non, ce n'était pas utile",
  "feedback.placeholder": "Dis-nous pourquoi (facultatif)",
  "feedback.inputLabel": "Commentaire (facultatif)",
  "feedback.submitting": "Envoi...",
  "feedback.submit": "Envoyer l'avis",
  "feedback.thanks": "Merci pour ton avis !",
  "feedback.failed": "Impossible d'envoyer l'avis",
  "srp.dialogLabel": "Résultats de recherche",
  "srp.searchProducts": "Rechercher des produits",
  "srp.close": "Fermer les résultats de recherche",
  "srp.soundsLikeQuestion": "On dirait une question.",
  "teaser.expand": "Développer le guide d'achat",
  "teaser.collapse": "Réduire le guide d'achat",
  "teaser.dismiss": "Fermer le guide d'achat",
  "teaser.quickQuestions": "Quelques questions rapides",
  "teaser.headlineNoType": "Trouve ce qui te convient",
  "fit.eyebrow": "Compatibilité",
  "fit.headline": "Ce produit est-il fait pour moi ?",
  "fit.privacyBlurb": "Les réponses sont générées par l'IA et peuvent être inexactes. Tes réponses ne sont ni vendues ni partagées.",
  "fit.resultsTitle": "Est-ce le bon produit pour moi ?",
  "fit.resultsSubtitle": "D'après tes réponses, voici notre avis sur ce produit pour tes besoins.",
  "fit.expandResults": "Afficher les recommandations",
  "fit.collapseResults": "Masquer les recommandations",
  "fit.resultsEyebrow": "Guide d'achat",
  "fit.seeRecommendation": "Voir notre recommandation",
  "fit.evaluating": "Nous vérifions si le produit te convient...",
  "fit.whyMatch": "Pourquoi ce choix",
  "fit.forYourHost": "Pour {host} : {fits}",
  "fit.madeFor": "Conçu pour {fits}",
  "fit.switchTo": "Passer à {variant}",
  "fit.ourAssessment": "Notre évaluation",
  "fit.recommendAnother": "Pouvons-nous vous recommander une autre option ?",
  "fit.thisProduct": "Ce produit",
  "fit.meets": "Correspond à votre réponse :",
  "fit.misses": "Ne correspond pas à votre réponse :",
  "fit.goodFitSoldOut": "Un bon choix, mais en rupture de stock pour ton équipement. Voici la meilleure alternative",
  "fit.poweredByAi": "Propulsé par l'IA",
  "fit.askQuestion": "Pose une question",
  "guide.title": "Guide d'achat",
  "guide.askSubmit": "Valider",
  "guide.youSaid": "Tu as dit",
  "guide.fitsYour": "Pour : {host}",
  "guide.forgetGear": "Oublier {host}",
  "guide.gearForgotten": "Votre équipement a été oublié. Le guide recommence.",
  "guide.gearNotForgotten": "Nous n'avons pas pu oublier votre équipement. Veuillez réessayer.",
  "guide.loading": "Chargement du guide...",
  "guide.loadingQuestion": "Chargement de la question...",
  "guide.stepOf": "{n} sur {total}",
  "guide.privacy": "Sécurité et confidentialité",
  "guide.minimize": "Réduire le guide d'achat",
  "guide.backToQuestions": "Retour aux questions",
  "guide.finding": "Recherche du modèle idéal : {subject}.",
  "guide.basedOn": "D'après",
  "guide.reviewersSay": "Ce que disent les avis",
  "guide.reviewBasis": { one: "Résumé de {count} avis", other: "Résumé de {count} avis" },
  "guide.fits": "Compatible avec {size}",
  "guide.resultsDisclaimer": "Les résultats reposent sur les données de notre catalogue. Nous utilisons l'IA pour trouver et décrire les produits. Vérifie avant d'acheter.",
  "guide.adviceTitle": "Voici nos conseils.",
  "guide.adviceIntro": "Nous avons comparé les options à tes réponses et retenu celles qui conviennent le mieux, avec leurs compromis.",
  "guide.adviceIntroFor": "Nous avons comparé les options de {categoryLower} à tes réponses et retenu celles qui conviennent le mieux, avec leurs compromis.",
  "guide.startOver": "Recommencer",
  "reviews.customersSay": "Ce qu'en disent les clients",
  "reviews.customersLike": "Les clients apprécient",
  "reviews.show": "Afficher les avis",
  "reviews.hide": "Masquer les avis",
  "reviews.close": "Fermer les avis",
  "guide.questionOf": "Question {n} sur {total}",
  "guide.percentComplete": "{percent} % terminé",
  "guide.progressLabel": "Question {n} sur {total}, {percent} % terminé",
  "guide.useCaseScore": "{score} sur 5",
  "guide.benefits": "AVANTAGES",
  "guide.fallbackAttention": "J'ai besoin de ton attention...",
  "guide.noResultsTitle": "Aucun produit correspondant",
  "guide.noResultsText": "Nous n'avons trouvé aucun produit qui réponde à tes critères. Modifie tes choix pour élargir la recherche.",
  "guide.tryDifferentAnswers": "Essayer d'autres réponses",
  "guide.startGuide": "Lancer le guide",
  "guide.startGuideShort": "",
  "guide.askQuestion": "ou pose une question",
  "guide.headline": "Trouve ton modèle : {subject}.",
  "guide.headlineShort": "",
  "guide.subtitle": "Réponds à quelques questions rapides pour trouver ce qu'il te faut côté {subject}."
};
const de = {
  "common.close": "Schließen",
  "common.clear": "Löschen",
  "common.send": "Senden",
  "common.tryAgain": "Erneut versuchen",
  "common.or": "oder",
  "common.unableToConnect": "Keine Verbindung möglich",
  "common.somethingWentWrong": "Etwas ist schiefgelaufen",
  "common.serviceUnavailable": "Der Dienst ist gerade nicht verfügbar. Versuch es gleich noch einmal.",
  "common.requestFailed": "Bei der Bearbeitung deiner Anfrage ist ein Fehler aufgetreten. Versuch es noch einmal.",
  "connection.connecting": "Verbinde{dots}",
  "connection.reconnectingDots": "Verbinde neu{dots} ({attempt}/{max})",
  "connection.reconnectingCount": "Verbinde neu... ({attempt}/{max})",
  "connection.reconnecting": "Verbinde neu...",
  "connection.nextTry": "Nächster Versuch in {seconds} s ({attempt}/{max})",
  "connection.retryIn": "Neuer Verbindungsversuch in {seconds} s",
  "connection.unableToConnectAssistant": "Keine Verbindung zum Assistenten möglich.",
  "connection.lostWaiting": "Die Verbindung wurde während des Wartens auf die Antwort unterbrochen.",
  "connection.couldNotReach": "Wir konnten den Assistenten nicht erreichen. Prüfe deine Verbindung und versuche es erneut.",
  "search.dialogLabel": "KI-Suche",
  "search.closeSearch": "Suche schließen",
  "search.askAssistant": "Frag den Assistenten",
  "search.supportLabel": "Sprich mit einem Experten",
  "search.backToSearch": "Zurück zur Suche",
  "search.findGuide": "Finde deine {subject}",
  "search.askFollowUp": "Weitere Frage stellen",
  "search.askAnything": "Frag einfach",
  "search.verifyDetails": "Prüfe die Details auf den verlinkten Produktseiten.",
  "search.recommended": "Empfohlen",
  "search.shopByCategory": "Nach Kategorie shoppen",
  "search.guidesAndDocs": "Ratgeber und Dokumentation",
  "search.askForAnswer": "{answer}: nur nach {answer} fragen",
  "search.previousProducts": "Vorherige Produkte",
  "search.nextProducts": "Nächste Produkte",
  "search.thisConversation": "Diese Unterhaltung",
  "search.trending": "Gerade beliebt",
  "search.seeAllResults": "Alle Ergebnisse anzeigen",
  "search.seeAllFiltered": "Alle Ergebnisse für {filters} anzeigen",
  "quickFilter.by": "Nach {label} filtern",
  "quickFilter.results": "Ergebnisse filtern",
  "quickFilter.applied": "Aktive Filter",
  "quickFilter.remove": "Filter entfernen: {label}",
  "search.resultCount": { one: "{count} Ergebnis", other: "{count} Ergebnisse" },
  "input.placeholderTop": "Suchen oder etwas fragen…",
  "input.placeholderCategory": "Frag einfach…",
  "input.placeholderDefault": "Frag einfach",
  "input.formLabel": "Stell eine Frage",
  "input.fieldLabel": "Gib deine Frage ein",
  "input.sending": "Nachricht wird gesendet...",
  "input.sendMessage": "Nachricht senden",
  "input.maxLength": "Maximal {max} Zeichen",
  "input.jumpViewMore": "Drücke Enter, um mehr zu {label} zu sehen",
  "input.jumpNavigate": "Drücke Enter, um zu {label} zu wechseln",
  "input.goTo": "Zu {label}",
  "input.searchFor": "Nach {query} suchen",
  "input.askToggle": "oder stell eine Frage",
  "input.newConversation": "Neue Unterhaltung",
  "empty.askPrompt": "Stell eine Frage.",
  "empty.exampleBestOptions": "Was sind die besten Optionen?",
  "empty.exampleCompare": "Produkte vergleichen",
  "empty.exampleHelpChoose": "Hilf mir bei der Wahl",
  "empty.examplesLabel": "Beispielfragen für den Einstieg",
  "section.products": "Produkte",
  "section.categories": "Kategorien",
  "section.brands": "Marken",
  "section.guidesHelp": "Ratgeber & Hilfe",
  "section.relatedContent": "Ähnliche Inhalte",
  "sheet.noProducts": "Keine Produkte für „{query}“.",
  "sheet.tryBroader": "Versuche einen allgemeineren Begriff oder frag nach einer Empfehlung.",
  "sheet.popularSearches": "Beliebte Suchen",
  "sheet.tryAsking": "Frag zum Beispiel",
  "sheet.refine": "Suche verfeinern",
  "sheet.suggestions": "Vorschläge",
  "price.was": "Statt",
  "price.range": "Von {from} bis {to}",
  "price.from": "Ab {price}",
  "price.loading": "Preis wird geladen",
  "price.save": "Spare {percent} %",
  "sheet.rating": "Bewertet mit {rating} von 5",
  "sheet.ratingWithCount": { one: "Bewertet mit {rating} von 5, {count} Bewertung", other: "Bewertet mit {rating} von 5, {count} Bewertungen" },
  "results.seeMore": "Mehr anzeigen",
  "results.showMore": "Mehr anzeigen",
  "results.seeMoreCount": { one: "Mehr anzeigen ({count})", other: "Mehr anzeigen ({count})" },
  "results.empty": "Ergebnisse erscheinen hier, während du suchst",
  "card.topPick": "Top-Wahl",
  "card.runnerUp": "Alternative",
  "card.inStock": "Auf Lager",
  "card.outOfStock": "Ausverkauft",
  "card.view": "{name} ansehen",
  "card.viewByBrand": "{name} von {brand} ansehen",
  "card.viewProduct": "Produkt ansehen",
  "card.buyTopPick": "Top-Empfehlung kaufen",
  "card.complianceNotice": "Rechtlicher Hinweis:",
  "card.readArticle": "Artikel lesen: {title}",
  "tag.topPick": "Top-Wahl",
  "tag.runnerUp": "Alternative",
  "tag.badFit": "Passt nicht",
  "cq.showMatches": "Treffer anzeigen",
  "cq.continue": "Weiter",
  "cq.progress": "{answered} von {total} beantwortet",
  "cq.pickAny": "Mehrfachauswahl möglich",
  "cq.search": "Suchen",
  "cq.searchLabel": "Suchen: {question}",
  "cq.somethingElseDescribe": "Etwas anderes? Beschreib es",
  "cq.somethingElse": "Etwas anderes…",
  "intent.narrowDown": "Zum Eingrenzen",
  "intent.other": "Sonstiges",
  "intent.typeAnswer": "Gib deine Antwort ein...",
  "options.popular": "Beliebt",
  "options.quickPicks": "Schnellauswahl",
  "options.quickPicksFor": "{question}: Schnellauswahl",
  "options.more": "Weitere Optionen",
  "options.moreFor": "{question}: weitere Optionen",
  "options.filtered": "Gefilterte Optionen",
  "options.filteredFor": "{question}: gefilterte Optionen",
  "options.search": { one: "{count} Option durchsuchen…", other: "{count} Optionen durchsuchen…" },
  "options.clearSearch": "Suche löschen",
  "options.showAll": { one: "{count} Option anzeigen", other: "Alle {count} Optionen anzeigen" },
  "options.showFewer": "Weniger Optionen anzeigen",
  "options.showingAll": { one: "{count} Option wird angezeigt", other: "Alle {count} Optionen werden angezeigt" },
  "options.matchCount": "{count} von {total}",
  "options.noneMatch": "Keine Option passt zu „{query}“",
  "options.noMatches": "Keine Treffer",
  "options.filterLabel": "Oder hier filtern",
  "options.filterPlaceholder": "Optionen filtern…",
  "chat.label": "Chat mit dem Produktassistenten",
  "chat.messages": "Nachrichten der Unterhaltung",
  "chat.askSection": "Bereich zum Fragenstellen",
  "chat.collapseSuggestions": "Fragevorschläge einklappen",
  "chat.pickLabelled": "{label}: {answer}",
  "chat.picksJoined": "{picks}, {pick}",
  "form.open": "Details hinzufügen",
  "form.open.sizing": "Gib deine Größe an, um die perfekte Passform zu finden.",
  "form.edit": "Details bearbeiten",
  "form.edit.sizing": "Größenangaben bearbeiten",
  "form.target": "{value}",
  "form.target.sizing": "Größe: {value}",
  "form.save": "Speichern",
  "form.choose": "Auswählen…",
  "form.cancel": "Abbrechen",
  "form.number": "{value} {unit}",
  "fit.value": "Passt: {value}",
  "fit.basis": "Passt für {basis}",
  "fit.closest": "Passt am ehesten: {value}",
  "fit.closestBasis": "Passt am ehesten für {basis}",
  "chat.loading": "Antwort wird geladen...",
  "chat.hideSteps": "Schritte ausblenden",
  "chat.steps": { one: "{count} Schritt", other: "{count} Schritte" },
  "nav.label": "Nachrichtennavigation",
  "nav.group": "Zwischen Nachrichten wechseln",
  "nav.previous": "Vorherige Nachricht",
  "nav.next": "Nächste Nachricht",
  "nav.position": "Nachricht {current} von {total}",
  "chips.askLabel": "Fragen: {text}",
  "chips.suggested": "Vorgeschlagene Fragen",
  "privacy.toggle": "Datenschutz & Einstellungen",
  "privacy.toggleExpanded": "Datenschutz & Einstellungen, ausgeklappt",
  "privacy.toggleCollapsed": "Datenschutz & Einstellungen, eingeklappt",
  "privacy.options": "Datenschutzoptionen",
  "privacy.consentUnavailable": "Einwilligung zum Tracking, deaktiviert, weil das Tracking der Website ausgeschaltet ist",
  "privacy.consentEnabled": "Einwilligung zum Tracking, aktiviert",
  "privacy.consentDisabled": "Einwilligung zum Tracking, deaktiviert",
  "privacy.enableViaCookies": "Aktiviere das Tracking in den Cookie-Einstellungen der Website",
  "privacy.consentReadMore": "Einwilligung zum Tracking ({link})",
  "privacy.readMore": "mehr erfahren",
  "privacy.clearSessionLabel": "Chatsitzung löschen",
  "privacy.clearSession": "Sitzung löschen",
  "privacy.disclaimer": "Diese Unterhaltung nutzt KI. Wir überwachen sie laufend, um die Qualität sicherzustellen.",
  "privacy.readPolicy": "Lies unsere {link}.",
  "privacy.policyLink": "Datenschutzerklärung",
  "status.thinking.1": "Analysiere deine Frage...",
  "status.thinking.2": "Erfasse, was du brauchst...",
  "status.thinking.3": "Bearbeite deine Anfrage...",
  "status.searching.1": "Suche Produkte...",
  "status.searching.2": "Durchsuche unseren Katalog...",
  "status.searching.3": "Finde passende Optionen...",
  "status.generating.1": "Schreibe die Antwort...",
  "status.generating.2": "Formuliere deine Antwort...",
  "status.generating.3": "Bereite Empfehlungen vor...",
  "status.productRecommendation.1": "Und jetzt: das perfekte Produkt beschreiben...",
  "status.productRecommendation.2": "Hebe die wichtigsten Merkmale hervor...",
  "status.productRecommendation.3": "Erkläre, warum es passt...",
  "status.selectingProducts.1": "Suche das richtige Produkt...",
  "status.selectingProducts.2": "Bewerte Optionen...",
  "status.selectingProducts.3": "Vergleiche Merkmale...",
  "status.finalizing.1": "Letzte Schritte...",
  "status.finalizing.2": "Schließe ab...",
  "status.finalizing.3": "Fast fertig...",
  "status.awaitingClarification.1": "Warte auf deine Antwort...",
  "status.awaitingClarification.2": "Bereit für deine Eingabe...",
  "status.awaitingClarification.3": "Warte...",
  "status.error.1": "Ein Fehler ist aufgetreten",
  "status.error.2": "Etwas ist schiefgelaufen",
  "status.error.3": "Konnte nicht abgeschlossen werden",
  "status.processing": "Wird verarbeitet...",
  "feedback.options": "Feedback-Optionen",
  "feedback.question": "War das hilfreich?",
  "feedback.yes": "Ja, das war hilfreich",
  "feedback.no": "Nein, das war nicht hilfreich",
  "feedback.placeholder": "Sag uns, warum (optional)",
  "feedback.inputLabel": "Feedback-Text (optional)",
  "feedback.submitting": "Wird gesendet...",
  "feedback.submit": "Feedback senden",
  "feedback.thanks": "Danke für dein Feedback!",
  "feedback.failed": "Feedback konnte nicht gesendet werden",
  "srp.dialogLabel": "Suchergebnisse",
  "srp.searchProducts": "Produkte suchen",
  "srp.close": "Suchergebnisse schließen",
  "srp.soundsLikeQuestion": "Das klingt nach einer Frage.",
  "teaser.expand": "Kaufberater aufklappen",
  "teaser.collapse": "Kaufberater einklappen",
  "teaser.dismiss": "Kaufberater schließen",
  "teaser.quickQuestions": "Ein paar kurze Fragen",
  "teaser.headlineNoType": "Finde das Richtige für dich",
  "fit.eyebrow": "Kompatibilität",
  "fit.headline": "Ist dieses Produkt das Richtige für mich?",
  "fit.privacyBlurb": "Die Antworten werden mit KI erstellt und können ungenau sein. Deine Angaben werden weder verkauft noch weitergegeben.",
  "fit.resultsTitle": "Ist das das richtige Produkt für mich?",
  "fit.resultsSubtitle": "Basierend auf deinen Antworten ist das unsere Einschätzung dieses Produkts für deine Bedürfnisse.",
  "fit.expandResults": "Empfehlungen einblenden",
  "fit.collapseResults": "Empfehlungen ausblenden",
  "fit.resultsEyebrow": "Kaufberater",
  "fit.seeRecommendation": "Unsere Empfehlung ansehen",
  "fit.evaluating": "Wir prüfen, ob das Produkt zu dir passt...",
  "fit.whyMatch": "Warum das passt",
  "fit.forYourHost": "Für {host}: {fits}",
  "fit.madeFor": "Passend für {fits}",
  "fit.switchTo": "Wechseln zu {variant}",
  "fit.ourAssessment": "Unsere Einschätzung",
  "fit.recommendAnother": "Dürfen wir eine andere Option empfehlen?",
  "fit.thisProduct": "Dieses Produkt",
  "fit.meets": "Passt zu Ihrer Antwort:",
  "fit.misses": "Passt nicht zu Ihrer Antwort:",
  "fit.goodFitSoldOut": "Passt gut, ist aber für deine Ausrüstung ausverkauft. Hier die nächstbeste Wahl",
  "fit.poweredByAi": "KI-gestützt",
  "fit.askQuestion": "Stell eine Frage",
  "guide.title": "Kaufberater",
  "guide.askSubmit": "Los",
  "guide.youSaid": "Du hast gesagt",
  "guide.fitsYour": "Passend zu: {host}",
  "guide.forgetGear": "{host} vergessen",
  "guide.gearForgotten": "Ihre Ausrüstung wurde vergessen. Der Ratgeber beginnt von vorn.",
  "guide.gearNotForgotten": "Ihre Ausrüstung konnte nicht vergessen werden. Bitte versuchen Sie es erneut.",
  "guide.loading": "Der Ratgeber wird geladen...",
  "guide.loadingQuestion": "Die Frage wird geladen...",
  "guide.stepOf": "{n} von {total}",
  "guide.privacy": "Sicherheit & Datenschutz",
  "guide.minimize": "Kaufberater minimieren",
  "guide.backToQuestions": "Zurück zu den Fragen",
  "guide.finding": "Wir suchen das Passende für dich: {subject}.",
  "guide.basedOn": "Basierend auf",
  "guide.reviewersSay": "Was die Bewertungen sagen",
  "guide.reviewBasis": { one: "Zusammenfassung von {count} Bewertung", other: "Zusammenfassung von {count} Bewertungen" },
  "guide.fits": "Passt zu {size}",
  "guide.resultsDisclaimer": "Die Ergebnisse beruhen auf unseren Katalogdaten. Wir nutzen KI, um Produkte zu finden und zu beschreiben. Bitte prüf alles vor dem Kauf.",
  "guide.adviceTitle": "Unsere Empfehlung.",
  "guide.adviceIntro": "Wir haben die Optionen mit deinen Antworten verglichen und die passendsten ausgewählt – mit ihren Vor- und Nachteilen.",
  "guide.adviceIntroFor": "Wir haben die Optionen für {category} mit deinen Antworten verglichen und die passendsten ausgewählt – mit ihren Vor- und Nachteilen.",
  "guide.startOver": "Neu starten",
  "reviews.customersSay": "Das sagen Kunden",
  "reviews.customersLike": "Das gefällt Kunden",
  "reviews.show": "Bewertungen anzeigen",
  "reviews.hide": "Bewertungen ausblenden",
  "reviews.close": "Bewertungen schließen",
  "guide.questionOf": "Frage {n} von {total}",
  "guide.percentComplete": "{percent} % erledigt",
  "guide.progressLabel": "Frage {n} von {total}, {percent} % erledigt",
  "guide.useCaseScore": "{score} von 5",
  "guide.benefits": "VORTEILE",
  "guide.fallbackAttention": "Ich brauche kurz deine Aufmerksamkeit...",
  "guide.noResultsTitle": "Keine passenden Produkte gefunden",
  "guide.noResultsText": "Wir haben keine Produkte gefunden, die zu deinen Anforderungen passen. Pass deine Auswahl an, um die Suche zu erweitern.",
  "guide.tryDifferentAnswers": "Andere Antworten ausprobieren",
  "guide.startGuide": "Beratung starten",
  "guide.startGuideShort": "",
  "guide.askQuestion": "oder stell eine Frage",
  "guide.headline": "Finde das Richtige: {subject}.",
  "guide.headlineShort": "",
  "guide.subtitle": "Beantworte ein paar kurze Fragen und finde das Richtige: {subject}."
};
const log$5 = createScopedLogger("i18n");
const CATALOGS = { en, es, fr, de };
const pluralRules = /* @__PURE__ */ new Map();
function pluralCategory(locale, count) {
  let rules = pluralRules.get(locale);
  if (!rules) {
    try {
      rules = new Intl.PluralRules(locale);
    } catch {
      rules = new Intl.PluralRules("en");
    }
    pluralRules.set(locale, rules);
  }
  return rules.select(count);
}
function formatValue(value, locale) {
  if (typeof value !== "number") return value;
  try {
    return value.toLocaleString(locale);
  } catch {
    return String(value);
  }
}
function pickForm(message, locale, vars) {
  const count = vars == null ? void 0 : vars["count"];
  if (typeof count !== "number") return message.other;
  if (count === 0 && message.zero !== void 0) return message.zero;
  return message[pluralCategory(locale, count)] ?? message.other;
}
function interpolate(template, vars, locale) {
  if (!vars) return template;
  return template.replace(
    /\{(\w+)\}/g,
    (whole, name) => Object.prototype.hasOwnProperty.call(vars, name) ? formatValue(vars[name], locale) : whole
  );
}
function formatMessage(message, vars, locale) {
  const template = typeof message === "string" ? message : pickForm(message, locale, vars);
  return interpolate(template, vars, locale);
}
function shipped(id, locale) {
  var _a, _b;
  return ((_a = CATALOGS[locale]) == null ? void 0 : _a[id]) ?? ((_b = CATALOGS[primarySubtag(locale)]) == null ? void 0 : _b[id]) ?? en[id];
}
const warnedIds = /* @__PURE__ */ new Set();
function unknownId(id) {
  if (!warnedIds.has(id)) {
    warnedIds.add(id);
    log$5.warn(`Unknown message id "${id}": showing the id.`);
  }
  return id;
}
function translate(id, vars, locale = getLocale()) {
  return translateWithProp(id, void 0, vars, locale);
}
function translateWithProp(id, prop, vars, locale = getLocale()) {
  const override2 = prop === void 0 ? void 0 : cleanMessage(id, prop);
  const message = lookupOverride(id, locale, override2) ?? shipped(id, locale);
  return message === void 0 ? unknownId(id) : formatMessage(message, vars, locale);
}
function positive(value) {
  const n = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null;
}
function displayPriceRange(item) {
  const from = positive(item == null ? void 0 : item.min_price);
  const to = positive(item == null ? void 0 : item.max_price);
  if (from !== null && to !== null && to >= from) return { from, to };
  const price = positive(item == null ? void 0 : item.price);
  return price === null ? null : { from: price, to: price };
}
function quotesRange(range) {
  return range !== null && range.from < range.to;
}
function markdownOf(item) {
  const price = positive(item == null ? void 0 : item.price);
  if (price === null) return null;
  const sale = positive(item == null ? void 0 : item.sale_price);
  if (sale !== null && sale < price) return { now: sale, was: price, kind: "sale" };
  const retail = positive(item == null ? void 0 : item.retail_price);
  return retail !== null && retail > price ? { now: price, was: retail, kind: "msrp" } : null;
}
function resolvePriceFormat(currency, config) {
  if (!config) return "symbol";
  if (typeof config === "string") return config;
  if (config.byCurrency) {
    const override2 = config.byCurrency[currency.toUpperCase()];
    if (override2) return override2;
  }
  return config.default ?? "symbol";
}
const FALLBACK_FRACTION_DIGITS = 2;
function formatPriceParts(value, currency, locale = "en-US", style = "symbol") {
  if (!Number.isFinite(value)) return null;
  const intlDisplay = style === "code" ? "code" : style === "narrow" ? "narrowSymbol" : "symbol";
  let parts;
  try {
    parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: intlDisplay,
      // A whole amount drops its ".00" when opted in (SOI-2436), matching formatPrice.
      ...dropsCents(value, currency) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {}
    }).formatToParts(value);
  } catch {
    return {
      leadingCurrency: currency + " ",
      amount: value.toFixed(dropsCents(value, currency) ? 0 : FALLBACK_FRACTION_DIGITS),
      trailingCurrency: null
    };
  }
  let leading = "";
  let amount = "";
  let trailingBuffer = "";
  let trailing = "";
  let sawAmount = false;
  for (const part of parts) {
    if (part.type === "currency") {
      if (sawAmount) {
        trailing += trailingBuffer + part.value;
        trailingBuffer = "";
      } else {
        leading += part.value;
      }
    } else if (part.type === "literal") {
      if (!sawAmount) {
        leading += part.value;
      } else {
        trailingBuffer += part.value;
      }
    } else {
      amount += part.value;
      sawAmount = true;
    }
  }
  if (style === "symbol-code") {
    trailing = " " + currency;
  }
  return {
    leadingCurrency: leading.length > 0 ? leading : null,
    amount,
    trailingCurrency: trailing.length > 0 ? trailing : null
  };
}
const SAFE_PROTOCOLS = ["http:", "https:"];
function defaultBase() {
  return typeof window !== "undefined" && window.location ? window.location.origin : void 0;
}
function sanitizeUrl(raw) {
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.origin + url.pathname;
  } catch {
    return raw;
  }
}
function isSafeNavigationUrl(url, base = defaultBase()) {
  if (!url || typeof url !== "string") return false;
  try {
    const resolved = url.startsWith("http://") || url.startsWith("https://") ? new URL(url) : new URL(url, base);
    return SAFE_PROTOCOLS.includes(resolved.protocol);
  } catch {
    return false;
  }
}
function safeHref(url, base = defaultBase()) {
  if (!url) return void 0;
  return isSafeNavigationUrl(url, base) ? url : void 0;
}
let captured = null;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
function capturePageContext() {
  if (captured) return captured;
  if (typeof document === "undefined" || typeof navigator === "undefined") {
    captured = { referrer: "", user_agent: "" };
    return captured;
  }
  const ctx = {
    referrer: sanitizeUrl(document.referrer),
    user_agent: navigator.userAgent || ""
  };
  try {
    const params = new URLSearchParams(window.location.search);
    for (const key of UTM_KEYS) {
      const value = params.get(key);
      if (value) {
        ctx[key] = value;
      }
    }
  } catch {
  }
  captured = ctx;
  return captured;
}
function getPageContext() {
  return captured ?? capturePageContext();
}
const REGISTRY_KEY = "__omniguideSessions";
function conversationStorageKey(websiteId) {
  return `omniguide_conversation_id_${websiteId}`;
}
function readLocalStorage(key) {
  try {
    return typeof window !== "undefined" ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}
function writeLocalStorage(key, value) {
  try {
    if (typeof window === "undefined") return;
    if (value) {
      localStorage.setItem(key, value);
    } else {
      localStorage.removeItem(key);
    }
  } catch {
  }
}
function getRegistry() {
  if (typeof window === "undefined") return {};
  const win = window;
  if (!win[REGISTRY_KEY]) {
    win[REGISTRY_KEY] = {};
  }
  return win[REGISTRY_KEY];
}
function ensureEntry(websiteId) {
  const registry = getRegistry();
  if (!registry[websiteId]) {
    const storedConversationId = readLocalStorage(conversationStorageKey(websiteId));
    registry[websiteId] = {
      sessionId: null,
      conversationId: storedConversationId,
      sessionStart: null,
      featureStatus: null
    };
  }
  return registry[websiteId];
}
function getSessionId(websiteId) {
  return ensureEntry(websiteId).sessionId;
}
function existingSessionId(websiteId, storageKey) {
  const fromRegistry = getSessionId(websiteId);
  if (fromRegistry) return fromRegistry;
  try {
    const key = storageKey ?? DEFAULT_STORAGE_KEYS.sessionId;
    return localStorage.getItem(key) ?? void 0;
  } catch (error) {
    console.warn("[Omniguide] could not read the stored session:", error);
    return void 0;
  }
}
const factsClearedListeners = /* @__PURE__ */ new Map();
function onFactsCleared(websiteId, listener) {
  const set = factsClearedListeners.get(websiteId) ?? /* @__PURE__ */ new Set();
  factsClearedListeners.set(websiteId, set);
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}
function notifyFactsCleared(websiteId) {
  for (const listener of [...factsClearedListeners.get(websiteId) ?? []]) {
    try {
      listener();
    } catch (error) {
      console.error("[Omniguide] facts-cleared listener failed:", error);
    }
  }
}
function setSessionId(websiteId, sessionId) {
  ensureEntry(websiteId).sessionId = sessionId;
}
function clearSessionId(websiteId) {
  ensureEntry(websiteId).sessionId = null;
}
function getConversationId(websiteId) {
  return ensureEntry(websiteId).conversationId;
}
const conversationListeners = /* @__PURE__ */ new Map();
function onConversationChange(websiteId, listener) {
  let set = conversationListeners.get(websiteId);
  if (!set) {
    set = /* @__PURE__ */ new Set();
    conversationListeners.set(websiteId, set);
  }
  set.add(listener);
  return () => {
    set == null ? void 0 : set.delete(listener);
  };
}
function notifyConversationChange(websiteId, conversationId) {
  const set = conversationListeners.get(websiteId);
  if (!set) return;
  for (const listener of [...set]) {
    try {
      listener(conversationId);
    } catch (error) {
      console.error("[Omniguide] conversation listener failed:", error);
    }
  }
}
function setConversationId(websiteId, conversationId) {
  ensureEntry(websiteId).conversationId = conversationId;
  writeLocalStorage(conversationStorageKey(websiteId), conversationId);
  notifyConversationChange(websiteId, conversationId);
}
function getSessionStart(websiteId) {
  return ensureEntry(websiteId).sessionStart;
}
function setSessionStart(websiteId, start) {
  ensureEntry(websiteId).sessionStart = start;
}
function clearSession(websiteId) {
  const registry = getRegistry();
  delete registry[websiteId];
  featureStatusSubscribers.delete(websiteId);
  writeLocalStorage(conversationStorageKey(websiteId), null);
}
const featureStatusSubscribers = /* @__PURE__ */ new Map();
function getFeatureStatus(websiteId) {
  return ensureEntry(websiteId).featureStatus;
}
function setFeatureStatus(websiteId, status) {
  ensureEntry(websiteId).featureStatus = status;
  const subs = featureStatusSubscribers.get(websiteId);
  if (subs) {
    subs.forEach((cb) => cb(status));
  }
}
function onFeatureStatusChange(websiteId, callback) {
  if (!featureStatusSubscribers.has(websiteId)) {
    featureStatusSubscribers.set(websiteId, /* @__PURE__ */ new Set());
  }
  const subs = featureStatusSubscribers.get(websiteId);
  subs.add(callback);
  return () => {
    subs.delete(callback);
    if (subs.size === 0) {
      featureStatusSubscribers.delete(websiteId);
    }
  };
}
const log$4 = createScopedLogger("ConsentService");
const denied = () => ({ analytics: false, advertising: false });
function readCookie(name) {
  if (typeof document === "undefined") return null;
  const entry = document.cookie.split("; ").find((row) => row.startsWith(name + "="));
  if (!entry) return null;
  const eqIndex = entry.indexOf("=");
  return eqIndex === -1 ? null : entry.substring(eqIndex + 1);
}
const readBigCommerceConsent = ({ cookieName }) => {
  const raw = readCookie(cookieName);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw));
    const custom = parsed && parsed.custom || {};
    return {
      analytics: !!custom.marketingAndAnalytics,
      advertising: !!custom.advertising
    };
  } catch {
    return denied();
  }
};
const readMagentoConsent = ({ magentoCookieName, magentoWebsiteId }) => {
  const raw = readCookie(magentoCookieName);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return denied();
    const allowed = magentoWebsiteId !== void 0 ? parsed[String(magentoWebsiteId)] === 1 : Object.values(parsed).some((v) => v === 1);
    return { analytics: allowed, advertising: allowed };
  } catch {
    return denied();
  }
};
const readOsanoConsent = () => {
  var _a, _b;
  const osano = typeof window === "undefined" ? void 0 : window.Osano;
  if (!osano) return null;
  try {
    const consent = (_b = (_a = osano.cm) == null ? void 0 : _a.getConsent) == null ? void 0 : _b.call(_a);
    if (!consent) return denied();
    return { analytics: consent["ANALYTICS"] === "ACCEPT", advertising: consent["MARKETING"] === "ACCEPT" };
  } catch {
    return denied();
  }
};
const READERS = {
  osano: readOsanoConsent,
  bigcommerce: readBigCommerceConsent,
  magento: readMagentoConsent
};
const READER_ORDER = ["osano", "bigcommerce", "magento"];
function resolveConsentScopes(opts, reader) {
  const order = reader === "auto" ? READER_ORDER : [reader];
  for (const name of order) {
    const scopes = READERS[name](opts);
    if (scopes) return scopes;
  }
  return denied();
}
let sharedOmniguideConsent = true;
class ConsentService {
  constructor(config) {
    this.initialized = false;
    this._websiteScopes = { analytics: false, advertising: false };
    this.lastScopeJson = null;
    this.lastSessionId = null;
    this.lastCanSendAnalytics = null;
    this.watcherStarted = false;
    this.watcherIntervalId = null;
    this.apiBaseUrl = config.apiBaseUrl.replace(/\/$/, "");
    this.cookieName = config.cookieName ?? "tracking-preferences";
    const readerOptions = {
      cookieName: this.cookieName,
      magentoCookieName: config.magentoCookieName ?? "user_allowed_save_cookie",
      magentoWebsiteId: config.magentoWebsiteId
    };
    const reader = config.reader ?? "auto";
    this.getConsentScopes = config.getConsentScopes ?? (() => resolveConsentScopes(readerOptions, reader));
    this.readTiers();
  }
  /** Compute effective consent scopes from the two-tier model. */
  getEffectiveScopes() {
    return {
      analytics: this._websiteScopes.analytics && sharedOmniguideConsent,
      advertising: this._websiteScopes.advertising && sharedOmniguideConsent
    };
  }
  /** Any website scope granted — the summary exposed as `websiteConsent`. */
  get websiteConsent() {
    return this._websiteScopes.analytics || this._websiteScopes.advertising;
  }
  dispatchChange() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("consent-state-changed"));
    }
  }
  async sendScopeToServer(sessionId, scope) {
    const url = `${this.apiBaseUrl}${API_ENDPOINTS.CONSENT}`;
    const res = await nativeFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        scope
      })
    });
    return res.ok;
  }
  /** Read website consent from cookie. Omniguide consent is in-memory only. */
  readTiers() {
    this._websiteScopes = this.getConsentScopes();
  }
  /**
   * Initialize consent by reading website cookie + localStorage, then sync with server.
   * No-op if already initialized or no sessionId.
   */
  async ensureInitialized(sessionId) {
    if (!sessionId) return;
    this.lastSessionId = sessionId;
    if (this.initialized) return;
    this.readTiers();
    const scope = this.getEffectiveScopes();
    this.lastScopeJson = JSON.stringify(scope);
    try {
      const ok = await this.sendScopeToServer(sessionId, scope);
      if (!ok) {
        log$4.warn("Consent server returned non-200 — keeping cookie-derived consent");
      }
    } catch (e) {
      log$4.warn("Consent server unreachable — keeping cookie-derived consent:", e);
    }
    this.initialized = true;
    this.dispatchChange();
  }
  /**
   * Re-read consent from cookie + localStorage and sync with server if changed.
   */
  async refresh(sessionId) {
    if (!sessionId) return;
    this.lastSessionId = sessionId;
    this.readTiers();
    const scope = this.getEffectiveScopes();
    const scopeJson = JSON.stringify(scope);
    if (scopeJson !== this.lastScopeJson) {
      this.lastScopeJson = scopeJson;
      try {
        const ok = await this.sendScopeToServer(sessionId, scope);
        if (!ok) {
          log$4.warn("Consent refresh server returned non-200 — keeping cookie-derived consent");
        }
      } catch (e) {
        log$4.warn("Consent refresh server unreachable — keeping cookie-derived consent:", e);
      }
    }
    this.initialized = true;
    this.dispatchChange();
  }
  /**
   * Start periodic consent watcher that detects website cookie changes.
   */
  startWatcher(sessionId, intervalMs = 36e5) {
    if (this.watcherStarted || !sessionId) return;
    this.watcherStarted = true;
    this.watcherIntervalId = setInterval(async () => {
      await this.refresh(sessionId);
    }, intervalMs);
  }
  /**
   * Stop the periodic consent watcher.
   */
  stopWatcher() {
    if (this.watcherIntervalId) {
      clearInterval(this.watcherIntervalId);
      this.watcherIntervalId = null;
    }
    this.watcherStarted = false;
  }
  /**
   * Whether analytics events can be sent (effective consent).
   *
   * Consent comes from cookie + localStorage, both read synchronously in the
   * constructor via readTiers(). `initialized` only indicates that the consent
   * state has been synced to the server — it is NOT a precondition for sending
   * events. Gating on it caused click-driven events to drop when each
   * integration's ConsentService server-sync was still in flight at click time
   * (one ConsentService instance per page).
   */
  canSendAnalytics() {
    this.syncWebsiteConsent();
    const can = this.getEffectiveScopes().analytics;
    if (can !== this.lastCanSendAnalytics) {
      this.lastCanSendAnalytics = can;
      if (!can) {
        log$4.debug(`canSendAnalytics=false (websiteAnalytics=${this._websiteScopes.analytics}, omniguideConsent=${sharedOmniguideConsent})`);
      }
    }
    return can;
  }
  /**
   * Whether advertising events can be sent (effective consent).
   */
  canSendAdvertising() {
    this.syncWebsiteConsent();
    return this.getEffectiveScopes().advertising;
  }
  /**
   * Re-read the website cookie so a grant made DURING the session counts.
   *
   * Magento (and any banner-style CMP) sets its cookie when the visitor clicks
   * Allow, which is after we have already read it once. BigCommerce sets its
   * cookie before the SDK loads, so a one-shot read was enough there and this
   * never surfaced. The built-in readers are synchronous `document.cookie`
   * parses, so this is cheap enough to run on every gate check; a custom
   * `getConsentScopes` is expected to be cheap and synchronous too.
   */
  syncWebsiteConsent() {
    const next = this.getConsentScopes();
    if (next.analytics === this._websiteScopes.analytics && next.advertising === this._websiteScopes.advertising) return;
    this._websiteScopes = next;
    this.dispatchChange();
    if (this.lastSessionId) void this.refresh(this.lastSessionId);
  }
  /**
   * Re-read consent tiers into memory (no server call).
   */
  syncFromCookie() {
    this.readTiers();
  }
  /**
   * Get current consent state.
   */
  getState() {
    this.syncWebsiteConsent();
    const effective = this.getEffectiveScopes();
    return {
      initialized: this.initialized,
      analytics: effective.analytics,
      advertising: effective.advertising,
      websiteConsent: this.websiteConsent,
      omniguideConsent: sharedOmniguideConsent
    };
  }
  /**
   * Update the Omniguide consent preference.
   * Updates in-memory state — NEVER touches the website cookie or any storage.
   */
  async updatePreferences(sessionId, enabled) {
    sharedOmniguideConsent = enabled;
    this.initialized = true;
    this.dispatchChange();
    if (sessionId) {
      const scope = this.getEffectiveScopes();
      this.lastScopeJson = JSON.stringify(scope);
      try {
        await this.sendScopeToServer(sessionId, scope);
      } catch {
      }
    }
  }
}
function createConsentService(config) {
  return new ConsentService(config);
}
const log$3 = createScopedLogger("EventService");
const STORAGE_KEY = "omniguide_event_queue";
const MAX_AGE_MS = 24 * 60 * 60 * 1e3;
const KEEPALIVE_BODY_LIMIT = 56 * 1024;
class EventService {
  constructor(config) {
    this.unwatchConversation = null;
    this.queue = [];
    this.flushTimer = null;
    this.isFlushing = false;
    this.sessionId = null;
    this.conversationId = null;
    this.messageId = null;
    this.apiBaseUrl = config.apiBaseUrl.replace(/\/$/, "");
    this.consentService = config.consentService;
    this.websiteId = config.websiteId ?? "";
    this.bindConversation();
    this.flushInterval = config.flushInterval ?? 5e3;
    this.batchSize = config.batchSize ?? 50;
    this.maxRetries = config.maxRetries ?? 3;
    this.maxQueueSize = config.maxQueueSize ?? 200;
    this.storefrontToken = config.storefrontToken;
    this.storeHash = config.storeHash;
    this.boundVisibilityHandler = this.handleVisibilityChange.bind(this);
    this.boundPagehideHandler = this.handlePagehide.bind(this);
    this.loadQueue();
    this.startFlushTimer();
    this.setupUnloadHandlers();
  }
  // ── Public API ──────────────────────────────────────────────────
  /**
   * Queue a tracking event for backend delivery.
   * Events are batched and flushed periodically, or via beacon on page unload.
   */
  track(eventName, data = {}) {
    if (this.discardIfDenied()) return;
    const eventData = {
      event: eventName,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      ...data
    };
    if (this.messageId) {
      eventData["message_id"] = eventData["message_id"] ?? this.messageId;
    }
    if (this.conversationId) {
      eventData["conversation_id"] = eventData["conversation_id"] ?? this.conversationId;
    }
    const arm = getExperimentArm();
    if (arm) eventData["experiment_arm"] = arm;
    this.queue.push({
      data: eventData,
      attempts: 0,
      added_at: Date.now()
    });
    if (this.queue.length > this.maxQueueSize) {
      const removed = this.queue.splice(0, this.queue.length - this.maxQueueSize);
      log$3.warn(`Queue exceeded max size, dropped ${removed.length} oldest events`);
    }
    this.saveQueue();
    this.scheduleMicrotaskKick();
  }
  /**
   * Empty the queue when analytics consent is denied. Returns true if denied.
   * Covers events persisted by an earlier page and a mid-session revocation.
   */
  discardIfDenied() {
    if (this.consentService.canSendAnalytics()) return false;
    if (this.queue.length > 0) {
      log$3.debug(`Analytics consent denied: discarded ${this.queue.length} queued events`);
      this.queue = [];
      this.saveQueue();
    }
    return true;
  }
  // Click-driven events race navigation. Periodic flush (every flushInterval)
  // and setTimeout-based debounces fire too late — the browser starts
  // navigation right after the click handler returns, before any macrotask.
  //
  // Microtasks run between the end of the current task and the next macrotask
  // (and before navigation default-actions are dispatched). Initiating the
  // fetch in a microtask means the request is on the wire by the time the
  // browser tears the page down. `keepalive: true` (in sendBatch) keeps it
  // alive past unload.
  //
  // Bails without a sessionId — the event is already persisted in
  // localStorage and the periodic flush (or the next page's
  // EventService.loadQueue) will pick it up. Denied consent discards it.
  scheduleMicrotaskKick() {
    queueMicrotask(() => {
      this.tryKick();
    });
  }
  tryKick() {
    if (this.queue.length === 0 || this.isFlushing) return;
    if (!this.sessionId) return;
    if (this.discardIfDenied()) return;
    this.isFlushing = true;
    const batch = this.queue.splice(0, this.batchSize);
    this.saveQueue();
    const eventDataToSend = batch.map((e) => e.data);
    this.sendBatch(eventDataToSend).then(() => {
      this.isFlushing = false;
    }).catch((error) => {
      log$3.warn("Kick fetch failed, requeuing:", error);
      for (const queuedEvent of batch) {
        queuedEvent.attempts++;
        if (queuedEvent.attempts < this.maxRetries) {
          this.queue.push(queuedEvent);
        }
      }
      this.saveQueue();
      this.isFlushing = false;
    });
  }
  /**
   * Update session context. Call when conversation starts, session changes, etc.
   */
  /**
   * Track THIS website's conversation: read it now, then follow it.
   *
   * Reading first is not belt-and-braces. The registry restores a conversation
   * from localStorage (SOI-258), so on a reload one already exists before any
   * write happens — a subscription alone would leave every event unstamped
   * until the shopper's next conversation change, which on a provider-less
   * page may never come.
   *
   * Scoped to the websiteId rather than taken from the global event registry,
   * which holds one unscoped instance: several provider roots on a page each
   * build a service, and only the last to register is reachable there.
   */
  bindConversation() {
    var _a;
    (_a = this.unwatchConversation) == null ? void 0 : _a.call(this);
    this.unwatchConversation = null;
    if (!this.websiteId) return;
    this.conversationId = getConversationId(this.websiteId);
    this.unwatchConversation = onConversationChange(this.websiteId, (id) => {
      this.conversationId = id;
    });
  }
  updateContext(updates) {
    if (updates.websiteId !== void 0 && updates.websiteId !== this.websiteId) {
      this.websiteId = updates.websiteId;
      this.bindConversation();
    }
    if (updates.sessionId !== void 0) this.sessionId = updates.sessionId;
    if (updates.conversationId !== void 0) this.conversationId = updates.conversationId;
    if (updates.messageId !== void 0) this.messageId = updates.messageId;
    if (updates.websiteId !== void 0) this.websiteId = updates.websiteId;
    if (updates.storefrontToken !== void 0) this.storefrontToken = updates.storefrontToken;
    if (updates.storeHash !== void 0) this.storeHash = updates.storeHash;
  }
  /**
   * Flush queued events to the backend.
   * Called automatically by the flush timer — can also be called manually.
   */
  async flush() {
    if (this.queue.length === 0 || this.isFlushing) return;
    if (!this.sessionId) {
      log$3.debug("Flush deferred: no sessionId yet");
      return;
    }
    this.isFlushing = true;
    const batch = this.queue.splice(0, this.batchSize);
    this.saveQueue();
    try {
      await this.consentService.ensureInitialized(this.sessionId);
      if (this.discardIfDenied()) return;
      const eventDataToSend = batch.map((e) => e.data);
      await this.sendBatch(eventDataToSend);
    } catch (error) {
      log$3.error("Flush failed:", error);
      for (const queuedEvent of batch) {
        queuedEvent.attempts++;
        if (queuedEvent.attempts < this.maxRetries) {
          this.queue.push(queuedEvent);
        } else {
          log$3.error(`Event "${queuedEvent.data["event"]}" dropped after ${this.maxRetries} attempts`);
        }
      }
      this.saveQueue();
    } finally {
      this.isFlushing = false;
    }
  }
  /**
   * Send remaining events via navigator.sendBeacon (for page unload).
   * Returns true if the beacon was sent successfully.
   */
  sendBeacon() {
    if (this.queue.length === 0) return true;
    if (this.discardIfDenied()) return false;
    if (!this.sessionId) {
      this.saveQueue();
      return false;
    }
    const eventDataToSend = this.queue.map((e) => e.data);
    const payload = JSON.stringify(this.buildPayload(eventDataToSend));
    const success = typeof navigator !== "undefined" && navigator.sendBeacon ? navigator.sendBeacon(
      this.getEventUrl(),
      new Blob([payload], { type: "application/json" })
    ) : false;
    if (success) {
      this.queue = [];
      this.saveQueue();
    }
    return success;
  }
  /**
   * Legacy method — send events immediately (no queueing).
   * Kept for backward compatibility with existing callers.
   */
  async sendEvents(params) {
    const { events, sessionId, websiteId, conversationId, storefrontToken, storeHash } = params;
    if (!sessionId || !events || events.length === 0) return;
    try {
      await this.consentService.ensureInitialized(sessionId);
      if (!this.consentService.canSendAnalytics()) return;
      const url = this.getEventUrl();
      const currentPage = getCurrentPage();
      const headers = {
        "Content-Type": "application/json"
      };
      if (storefrontToken) {
        headers["X-Storefront-Token"] = storefrontToken;
      }
      if (storeHash) {
        headers["X-Storefront-Hash"] = storeHash;
      }
      await nativeFetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({
          session_id: sessionId,
          website_code: websiteId,
          events,
          current_page: currentPage,
          ...conversationId && { conversation_id: conversationId },
          page_context: getPageContext()
        })
      });
    } catch (error) {
      log$3.error("Failed to send event batch:", error);
    }
  }
  /**
   * Clean up timers and listeners. Call when the service is no longer needed.
   */
  destroy() {
    var _a;
    (_a = this.unwatchConversation) == null ? void 0 : _a.call(this);
    this.unwatchConversation = null;
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    this.removeUnloadHandlers();
    this.sendBeacon();
  }
  /**
   * Get current queue length (for testing / debugging).
   */
  getQueueLength() {
    return this.queue.length;
  }
  // ── Private ─────────────────────────────────────────────────────
  getEventUrl() {
    return `${this.apiBaseUrl}${API_ENDPOINTS.EVENT}`;
  }
  buildPayload(events) {
    return {
      session_id: this.sessionId,
      website_code: this.websiteId,
      conversation_id: this.conversationId,
      message_id: this.messageId,
      current_page: getCurrentPage(),
      events,
      page_context: getPageContext()
    };
  }
  async sendBatch(events) {
    const url = this.getEventUrl();
    const payload = this.buildPayload(events);
    const headers = {
      "Content-Type": "application/json"
    };
    if (this.storefrontToken) {
      headers["X-Storefront-Token"] = this.storefrontToken;
    }
    if (this.storeHash) {
      headers["X-Storefront-Hash"] = this.storeHash;
    }
    const body = JSON.stringify(payload);
    const response = await nativeFetch(url, {
      method: "POST",
      headers,
      body,
      keepalive: body.length <= KEEPALIVE_BODY_LIMIT
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
  }
  loadQueue() {
    if (typeof localStorage === "undefined") return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      const valid = parsed.filter((e) => Date.now() - e.added_at < MAX_AGE_MS);
      if (valid.length > 0) {
        this.queue.push(...valid);
        log$3.debug(`Loaded ${valid.length} event(s) from storage`);
      }
      localStorage.removeItem(STORAGE_KEY);
    } catch {
    }
  }
  saveQueue() {
    if (typeof localStorage === "undefined") return;
    try {
      if (this.queue.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
      }
    } catch {
    }
  }
  startFlushTimer() {
    if (this.flushTimer) clearInterval(this.flushTimer);
    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.flushInterval);
  }
  handleVisibilityChange() {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      this.sendBeacon();
    }
  }
  handlePagehide() {
    this.sendBeacon();
  }
  setupUnloadHandlers() {
    if (typeof window === "undefined") return;
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.boundVisibilityHandler);
    }
    window.addEventListener("pagehide", this.boundPagehideHandler);
  }
  removeUnloadHandlers() {
    if (typeof window === "undefined") return;
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.boundVisibilityHandler);
    }
    window.removeEventListener("pagehide", this.boundPagehideHandler);
  }
}
function createEventService(config) {
  return new EventService(config);
}
function appendUiLanguage(params) {
  const locale = getLocale();
  if (locale !== DEFAULT_LOCALE) params.set("ui_language", locale);
}
const SESSION_ID_HEADER = "X-Session-Id";
function sessionHeaders(config) {
  const sessionId = existingSessionId(config.websiteId, config.sessionStorageKey);
  return sessionId ? { "Content-Type": "application/json", [SESSION_ID_HEADER]: sessionId } : { "Content-Type": "application/json" };
}
async function fetchProductQuestions(config, sku) {
  if (!sku) {
    return { questions: [] };
  }
  const currentPage = getCurrentPage();
  const params = new URLSearchParams({
    website_code: config.websiteId,
    sku,
    current_page: currentPage
  });
  appendUiLanguage(params);
  const url = `${config.apiBaseUrl}${API_ENDPOINTS.PRODUCT_QUESTIONS}?${params}`;
  const response = await nativeFetch(url, {
    method: "GET",
    headers: sessionHeaders(config)
  });
  if (!response.ok) {
    if (response.status === 404) {
      return { questions: [] };
    }
    throw new Error(`Failed to fetch product questions: ${response.statusText}`);
  }
  const raw = await response.json();
  const normalized = normalizeQuestions(raw);
  const validated = RestQuestionsResponseSchema.safeParse(normalized);
  return {
    ...raw,
    questions: validated.success ? validated.data : []
  };
}
async function fetchCategoryQuestions(config, categoryUrl) {
  const resolvedUrl = categoryUrl ?? (typeof window !== "undefined" ? window.location.pathname : "");
  const currentPage = getCurrentPage();
  const params = new URLSearchParams({
    website_code: config.websiteId,
    category_url: resolvedUrl,
    current_page: currentPage
  });
  appendUiLanguage(params);
  const url = `${config.apiBaseUrl}${API_ENDPOINTS.CATEGORY_QUESTIONS}?${params}`;
  const response = await nativeFetch(url, {
    method: "GET",
    headers: sessionHeaders(config)
  });
  if (!response.ok) {
    if (response.status === 404) {
      return { questions: [] };
    }
    throw new Error(`Failed to fetch category questions: ${response.statusText}`);
  }
  const raw = await response.json();
  const normalized = normalizeQuestions(raw);
  const validated = RestQuestionsResponseSchema.safeParse(normalized);
  return {
    ...raw,
    questions: validated.success ? validated.data : []
  };
}
const log$2 = createScopedLogger("EventRegistry");
let instance = null;
let consentInstance = null;
const registrationListeners = /* @__PURE__ */ new Set();
function registerEventService(service) {
  instance = service;
  if (!service) return;
  for (const listener of [...registrationListeners]) {
    try {
      listener(service);
    } catch (error) {
      log$2.error("An EventService registration listener threw:", error);
    }
  }
}
function onEventServiceRegistered(listener) {
  registrationListeners.add(listener);
  return () => {
    registrationListeners.delete(listener);
  };
}
function getEventService() {
  return instance;
}
function trackEvent(eventName, data = {}) {
  if (!instance) return;
  instance.track(eventName, data);
}
function updateEventContext(updates) {
  if (!instance) return;
  instance.updateContext(updates);
}
function registerConsentService(service) {
  consentInstance = service;
}
function getConsentService() {
  return consentInstance;
}
function getConsentState() {
  if (!consentInstance) return null;
  return consentInstance.getState();
}
const log$1 = createScopedLogger("DataLayerBridge");
const POLL_INTERVAL_MS = 1e3;
const SOURCES = {
  elevar: { key: "ElevarDataLayer" },
  // The filter is the GTM source's, not the bridge's: an Elevar store that
  // ever names an event `gtm.something` must still be forwarded.
  gtm: { key: "dataLayer", skip: (name) => name.startsWith("gtm.") }
};
let forwarded = /* @__PURE__ */ new WeakSet();
const MAX_FORWARDS_PER_TICK = 50;
const MAX_ARRAY_ITEMS = 1e3;
let pageViewSent = false;
let refCount = 0;
let intervalId = null;
let stopLifecycleListeners = null;
let activeConfig = null;
const MAX_IDLE_TICKS = 60;
let idleTicks = 0;
let awaitingRegistration = null;
const ENVELOPE_KEYS = ["event", "timestamp", "message_id", "conversation_id", "experiment_arm"];
const SDK_ORIGIN_MARKER = "omniguide_sdk";
const BLOCKED_EVENTS = /* @__PURE__ */ new Set(["dl_user_data"]);
const BLOCKED_KEYS = ["user_properties", "customer", "user_data"];
const DROPPED_KEYS = [...ENVELOPE_KEYS, ...BLOCKED_KEYS, SDK_ORIGIN_MARKER];
function stripDroppedKeys(payload, report, ancestors = /* @__PURE__ */ new Set()) {
  return stripValue(payload, ancestors, report, {
    left: MAX_WALK_NODES,
    depth: 0,
    warned: false
  });
}
const OPAQUE = [Date, RegExp, Map, Set, WeakMap, WeakSet];
const MAX_WALK_NODES = 5e3;
const MAX_WALK_DEPTH = 12;
function isHostObject(value) {
  try {
    const node = value;
    if (typeof node.nodeType === "number" && typeof node.nodeName === "string") return true;
  } catch {
  }
  try {
    if (typeof Node !== "undefined" && value instanceof Node) return true;
  } catch {
  }
  try {
    if (typeof Window !== "undefined" && value instanceof Window) return true;
  } catch {
  }
  return false;
}
function stripValue(value, ancestors, report, walk) {
  if (!value || typeof value !== "object") return value;
  if (OPAQUE.some((ctor) => value instanceof ctor)) return value;
  if (isHostObject(value)) return void 0;
  if (ancestors.has(value)) return void 0;
  if (walk.depth >= MAX_WALK_DEPTH || walk.left <= 0) {
    report.lossy = true;
    if (!walk.warned) {
      walk.warned = true;
      const bound = walk.depth >= MAX_WALK_DEPTH ? `nesting deeper than ${MAX_WALK_DEPTH}` : `more than ${MAX_WALK_NODES} objects and arrays`;
      log$1.warn(`dataLayer entry: payload has ${bound}; forwarding it truncated.`);
    }
    return void 0;
  }
  walk.left--;
  ancestors.add(value);
  walk.depth++;
  try {
    if (Array.isArray(value)) {
      const items = [];
      let length = 0;
      try {
        const raw = Number(value.length);
        if (!Number.isFinite(raw) || raw < 0) {
          throw new RangeError(`unusable array length: ${String(value.length)}`);
        }
        const wanted = Math.floor(raw);
        length = Math.min(wanted, MAX_ARRAY_ITEMS);
        if (length < wanted) {
          report.lossy = true;
          log$1.warn(`dataLayer entry: array reports ${wanted} items; walking the first ${MAX_ARRAY_ITEMS}.`);
        }
      } catch (error) {
        report.lossy = true;
        log$1.warn("dataLayer entry: array length could not be read; forwarding without it:", error);
        return items;
      }
      for (let i = 0; i < length; i++) {
        if (walk.left <= 0) {
          report.lossy = true;
          break;
        }
        try {
          items.push(stripValue(value[i], ancestors, report, walk));
        } catch (error) {
          report.lossy = true;
          log$1.warn(`dataLayer entry: index ${i} could not be read; forwarding without it:`, error);
          items.push(void 0);
        }
      }
      return items;
    }
    const out = {};
    let keys;
    try {
      keys = Object.keys(value);
    } catch (error) {
      report.lossy = true;
      log$1.warn("dataLayer entry: its keys could not be listed; forwarding with an empty payload:", error);
      return out;
    }
    for (const key of keys) {
      if (DROPPED_KEYS.includes(key)) continue;
      try {
        out[key] = stripValue(value[key], ancestors, report, walk);
      } catch (error) {
        report.lossy = true;
        log$1.warn(`dataLayer entry: key "${key}" could not be read; forwarding without it:`, error);
      }
    }
    return out;
  } finally {
    ancestors.delete(value);
    walk.depth--;
  }
}
function safeRead(source, key, report) {
  try {
    return source[key];
  } catch (error) {
    report.lossy = true;
    log$1.warn(`dataLayer entry: key "${key}" could not be read:`, error);
    return void 0;
  }
}
function safeStrip(source, report) {
  try {
    return stripDroppedKeys(source, report);
  } catch (error) {
    report.lossy = true;
    log$1.warn("dataLayer entry: its payload could not be walked; forwarding with an empty payload:", error);
    return {};
  }
}
function parseEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const e = entry;
  const report = { lossy: false };
  if (safeRead(e, SDK_ORIGIN_MARKER, report)) return null;
  const named = safeRead(e, "event", report);
  if (typeof named === "string" && named) {
    if (BLOCKED_EVENTS.has(named)) return null;
    return { name: named, payload: safeStrip(e, report), lossy: report.lossy };
  }
  const gtagVerb = safeRead(e, "0", report);
  const gtagName = safeRead(e, "1", report);
  if (gtagVerb === "event" && typeof gtagName === "string" && gtagName) {
    if (BLOCKED_EVENTS.has(gtagName)) return null;
    const params = safeRead(e, "2", report);
    if (params && typeof params === "object" && safeRead(params, SDK_ORIGIN_MARKER, report)) return null;
    const payload = params && typeof params === "object" ? safeStrip(params, report) : {};
    return { name: gtagName, payload, lossy: report.lossy };
  }
  return null;
}
function detachPayload(payload) {
  try {
    return structuredClone(payload);
  } catch (error) {
    log$1.warn("structuredClone failed; forwarding the vendor object by reference:", error);
    return payload;
  }
}
function readArray(key) {
  const value = window[key];
  return Array.isArray(value) ? value : [];
}
function activeSources() {
  const specs = [];
  if (activeConfig == null ? void 0 : activeConfig.elevar) specs.push(SOURCES.elevar);
  if (activeConfig == null ? void 0 : activeConfig.gtm) specs.push(SOURCES.gtm);
  return specs;
}
function emitPageViewOnce(service) {
  if (!(activeConfig == null ? void 0 : activeConfig.pageView) || pageViewSent) return;
  try {
    service.track("page_view", {
      // Sanitised like every other analytics URL in the SDK: a shopper can
      // land on a path carrying a reset token or a session id in the query,
      // and page_location would otherwise ship it verbatim.
      page_location: sanitizeUrl(window.location.href),
      page_path: window.location.pathname,
      page_title: document.title
    });
    pageViewSent = true;
  } catch (error) {
    log$1.error("page_view could not be forwarded; continuing with sources:", error);
  }
}
const PURCHASE_EVENTS = /* @__PURE__ */ new Set(["purchase", "dl_purchase"]);
const TRANSACTION_ID_PATHS = [
  ["ecommerce", "transaction_id"],
  ["ecommerce", "purchase", "actionField", "id"],
  ["ecommerce", "purchase", "actionField", "transaction_id"],
  ["ecommerce", "actionField", "id"],
  ["ecommerce", "order_id"],
  ["transaction_id"],
  ["transactionId"],
  ["order_id"],
  ["orderId"]
];
const PURCHASE_CONTENT_PATHS = [
  ["value"],
  ["ecommerce", "value"],
  ["ecommerce", "purchase", "actionField", "revenue"],
  ["items"],
  ["ecommerce", "items"],
  ["ecommerce", "purchase", "products"]
];
const PURCHASE_STORAGE_KEY = "omniguide_purchases_seen";
const PURCHASE_MAX_AGE_MS = 24 * 60 * 60 * 1e3;
const PURCHASE_MAX_TRACKED = 50;
let countedPurchases = /* @__PURE__ */ new Map();
function readPath(payload, path) {
  let cursor = payload;
  for (const key of path) {
    if (!cursor || typeof cursor !== "object") return void 0;
    cursor = cursor[key];
  }
  return cursor;
}
function transactionIdOf(payload) {
  for (const path of TRANSACTION_ID_PATHS) {
    const value = readPath(payload, path);
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return null;
}
function purchaseHasContent(payload) {
  return PURCHASE_CONTENT_PATHS.some((path) => {
    const value = readPath(payload, path);
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "number") return Number.isFinite(value);
    if (typeof value === "string") return value.trim().length > 0;
    return false;
  });
}
function purchaseStore() {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}
function loadPurchaseRecord() {
  const store = purchaseStore();
  if (!store) return null;
  try {
    const stored = store.getItem(PURCHASE_STORAGE_KEY);
    if (!stored) return /* @__PURE__ */ Object.create(null);
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const cutoff = Date.now() - PURCHASE_MAX_AGE_MS;
    const fresh = /* @__PURE__ */ Object.create(null);
    for (const [id, at] of Object.entries(parsed)) {
      if (typeof at === "number" && at > cutoff) fresh[id] = at;
    }
    return fresh;
  } catch (error) {
    log$1.warn("Could not read the forwarded-purchase record:", error);
    return null;
  }
}
function purchaseAlreadyCounted(txId) {
  const cutoff = Date.now() - PURCHASE_MAX_AGE_MS;
  const countedAt = countedPurchases.get(txId);
  if (countedAt !== void 0 && countedAt > cutoff) return true;
  const record = loadPurchaseRecord();
  return record !== null && Object.prototype.hasOwnProperty.call(record, txId);
}
function markPurchaseCounted(txId) {
  const cutoff = Date.now() - PURCHASE_MAX_AGE_MS;
  for (const [id, at] of countedPurchases) {
    if (at <= cutoff) countedPurchases.delete(id);
  }
  countedPurchases.set(txId, Date.now());
  const store = purchaseStore();
  const record = loadPurchaseRecord();
  if (!store || record === null) return;
  record[txId] = Date.now();
  const newestFirst = Object.entries(record).sort(([, a], [, b]) => b - a).slice(0, PURCHASE_MAX_TRACKED);
  try {
    store.setItem(PURCHASE_STORAGE_KEY, JSON.stringify(Object.fromEntries(newestFirst)));
  } catch (error) {
    log$1.warn("Could not persist the forwarded-purchase record:", error);
  }
}
function screenPurchase(parsed) {
  if (!PURCHASE_EVENTS.has(parsed.name.toLowerCase())) return { forward: true, txId: null };
  const txId = transactionIdOf(parsed.payload);
  if (!txId) {
    if (!parsed.lossy && !purchaseHasContent(parsed.payload)) {
      log$1.warn(`Refusing an empty ${parsed.name} entry: no transaction id, value or items`);
      return { forward: false, txId: null };
    }
    if (parsed.lossy) {
      log$1.warn(
        `Forwarding a ${parsed.name} whose payload could not be fully read; it looks empty but may not be. Never refuse a sale on an unread payload.`
      );
    }
    log$1.warn(
      `Forwarding a ${parsed.name} with no recognised transaction id; it cannot be de-duplicated. Add its id path to TRANSACTION_ID_PATHS.`
    );
    return { forward: true, txId: null };
  }
  if (purchaseAlreadyCounted(txId)) {
    log$1.debug(`Order ${txId} was already forwarded; skipping this ${parsed.name}`);
    return { forward: false, txId: null };
  }
  return { forward: true, txId };
}
const DEDUPE_WINDOW_MS = POLL_INTERVAL_MS;
const DEDUPE_MAX_TRACKED = 50;
let recentEvents = /* @__PURE__ */ new Map();
function foldEventName(name) {
  const lower = name.toLowerCase();
  return lower.replace(/[^\p{L}\p{N}]+/gu, "") || lower;
}
const PER_PUSH_KEYS = /* @__PURE__ */ new Set(["event_id", "eventId", "eventCallback", "eventTimeout"]);
function isPerPushNoise(key) {
  return key.startsWith("gtm.") || PER_PUSH_KEYS.has(key);
}
function stableStringify(value) {
  if (typeof value === "function" || typeof value === "symbol") {
    throw new TypeError("a function or symbol value is not keyable");
  }
  if (!value || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (OPAQUE.some((ctor) => value instanceof ctor)) throw new TypeError("opaque value is not keyable");
  if (Array.isArray(value)) return `[${Array.from(value, stableStringify).join(",")}]`;
  const entries = Object.entries(value).filter(([key, child]) => child !== void 0 && !isPerPushNoise(key)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}
function dedupeKeyOf(parsed) {
  try {
    return `${foldEventName(parsed.name)}\0${stableStringify(parsed.payload)}`;
  } catch (error) {
    log$1.warn(`Forwarding ${parsed.name} unguarded; its payload could not be keyed:`, error);
    return null;
  }
}
function isOpen(occurrence, now) {
  return occurrence.at <= now && now - occurrence.at <= DEDUPE_WINDOW_MS;
}
function openOccurrences(key) {
  const held = recentEvents.get(key);
  if (!held) return [];
  const now = Date.now();
  const open = held.filter((occurrence) => isOpen(occurrence, now));
  if (open.length) recentEvents.set(key, open);
  else recentEvents.delete(key);
  return open;
}
function isAliasOfForwarded(key, name) {
  const waiting = openOccurrences(key).find((occurrence) => !occurrence.names.has(name));
  if (!waiting) return false;
  waiting.names.add(name);
  return true;
}
function markRecentlyForwarded(key, name) {
  const now = Date.now();
  for (const [seen, held] of recentEvents) {
    if (!held.some((occurrence) => isOpen(occurrence, now))) recentEvents.delete(seen);
  }
  const open = openOccurrences(key);
  open.push({ at: now, names: /* @__PURE__ */ new Set([name]) });
  recentEvents.delete(key);
  while (recentEvents.size >= DEDUPE_MAX_TRACKED) {
    const oldest = recentEvents.keys().next().value;
    if (oldest === void 0) break;
    recentEvents.delete(oldest);
  }
  recentEvents.set(key, open.slice(-10));
}
function screenEntry(parsed) {
  const order = screenPurchase(parsed);
  if (!order.forward) return { ...order, dedupeKey: null };
  if (parsed.lossy) {
    log$1.warn(
      `Forwarding ${parsed.name} without de-duplication: part of the entry could not be read, so it cannot be compared to another.`
    );
    return { ...order, dedupeKey: null };
  }
  const dedupeKey = dedupeKeyOf(parsed);
  if (dedupeKey !== null && isAliasOfForwarded(dedupeKey, parsed.name)) {
    log$1.debug(`Skipping ${parsed.name}: another spelling of it was just forwarded`);
    return { forward: false, txId: null, dedupeKey: null };
  }
  return { ...order, dedupeKey };
}
function drainSource(spec, service, budget) {
  var _a;
  let left = budget;
  for (const entry of readArray(spec.key)) {
    if (left <= 0) return 0;
    if (!entry || typeof entry !== "object") continue;
    if (forwarded.has(entry)) continue;
    forwarded.add(entry);
    try {
      const parsed = parseEntry(entry);
      if (!parsed) continue;
      if ((_a = spec.skip) == null ? void 0 : _a.call(spec, parsed.name)) continue;
      const claim = screenEntry(parsed);
      if (!claim.forward) continue;
      left--;
      service.track(parsed.name, detachPayload(parsed.payload));
      if (claim.txId) markPurchaseCounted(claim.txId);
      if (claim.dedupeKey) markRecentlyForwarded(claim.dedupeKey, parsed.name);
    } catch (error) {
      log$1.error(`Skipping unforwardable entry on ${spec.key}:`, error);
    }
  }
  return left;
}
function drain(unbounded = false) {
  const service = getEventService();
  if (!service) return;
  emitPageViewOnce(service);
  let budget = unbounded ? Number.POSITIVE_INFINITY : MAX_FORWARDS_PER_TICK;
  for (const spec of activeSources()) {
    budget = drainSource(spec, service, budget);
    if (budget <= 0) return;
  }
}
function tick(unbounded = false) {
  try {
    drain(unbounded);
  } catch (error) {
    log$1.error("Drain failed:", error);
  }
  if (getEventService()) {
    idleTicks = 0;
    return;
  }
  if (++idleTicks >= MAX_IDLE_TICKS) standDown();
}
function standDown() {
  clearPolling();
  log$1.debug(`No EventService after ${MAX_IDLE_TICKS} ticks; polling paused until one registers.`);
  awaitingRegistration ?? (awaitingRegistration = onEventServiceRegistered(() => {
    startPolling();
  }));
}
function startPolling() {
  idleTicks = 0;
  if (intervalId !== null || refCount <= 0) return;
  stopLifecycleListeners = listenForPageEnd();
  intervalId = window.setInterval(tick, POLL_INTERVAL_MS);
  tick();
}
function finalDrain() {
  tick(true);
  beaconFinalDrain();
}
function listenForPageEnd() {
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") finalDrain();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", finalDrain);
  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", finalDrain);
  };
}
function beaconFinalDrain() {
  const service = getEventService();
  if (!service) return;
  try {
    service.sendBeacon();
  } catch (error) {
    log$1.error("Could not beacon the final drain:", error);
  }
}
function clearPolling() {
  if (intervalId !== null) window.clearInterval(intervalId);
  if (stopLifecycleListeners) stopLifecycleListeners();
  intervalId = null;
  stopLifecycleListeners = null;
}
function stopPolling() {
  clearPolling();
  if (awaitingRegistration) awaitingRegistration();
  awaitingRegistration = null;
  idleTicks = 0;
  activeConfig = null;
}
function isDataLayerBridgeEnabled(config) {
  return Boolean(config && (config.elevar || config.gtm || config.pageView));
}
function startDataLayerBridge(config) {
  if (typeof window === "undefined") return () => {
  };
  if (!isDataLayerBridgeEnabled(config)) return () => {
  };
  activeConfig ?? (activeConfig = config);
  refCount++;
  startPolling();
  let detached = false;
  return () => {
    if (detached) return;
    detached = true;
    refCount--;
    if (refCount <= 0) {
      refCount = 0;
      stopPolling();
    }
  };
}
const log = createScopedLogger("PageEvents");
let createdWith = null;
function warnOnConfigMismatch(config) {
  if (!createdWith) return;
  if (createdWith.apiBaseUrl === config.apiBaseUrl && createdWith.websiteId === config.websiteId) return;
  log.warn(
    `Keeping the page's EventService (${createdWith.websiteId} @ ${createdWith.apiBaseUrl}); ignoring a later request for ${config.websiteId} @ ${config.apiBaseUrl}. Reload to change it.`
  );
}
function buildConsentService(config) {
  var _a, _b, _c, _d, _e;
  return createConsentService({
    apiBaseUrl: config.apiBaseUrl,
    reader: (_a = config.consent) == null ? void 0 : _a.reader,
    getConsentScopes: (_b = config.consent) == null ? void 0 : _b.getConsentScopes,
    cookieName: (_c = config.consent) == null ? void 0 : _c.cookieName,
    magentoCookieName: (_d = config.consent) == null ? void 0 : _d.magentoCookieName,
    magentoWebsiteId: (_e = config.consent) == null ? void 0 : _e.magentoWebsiteId
  });
}
function ensurePageEventService(config) {
  if (typeof window === "undefined") return null;
  const existing = getEventService();
  if (existing) {
    warnOnConfigMismatch(config);
    return existing;
  }
  if (!config.apiBaseUrl) {
    log.warn("No apiBaseUrl: events cannot be delivered from this page.");
    return null;
  }
  const consentService = getConsentService() ?? buildConsentService(config);
  registerConsentService(consentService);
  const eventService = createEventService({
    apiBaseUrl: config.apiBaseUrl,
    consentService,
    websiteId: config.websiteId
  });
  eventService.updateContext({
    sessionId: existingSessionId(config.websiteId, config.sessionStorageKey)
  });
  registerEventService(eventService);
  createdWith = { apiBaseUrl: config.apiBaseUrl, websiteId: config.websiteId };
  log.debug("Page-level EventService created");
  return eventService;
}
function shownSku(product) {
  var _a;
  const p = product;
  return ((_a = p == null ? void 0 : p.variant_match) == null ? void 0 : _a.variant_sku) || (p == null ? void 0 : p.sku) || void 0;
}
export {
  getSessionStart as $,
  resolvePriceFormat as A,
  BIGCOMMERCE_HYDRATION_SOURCE as B,
  translateWithProp as C,
  capturePageContext as D,
  platformRegistry as E,
  ensurePageEventService as F,
  createFeedbackAPI as G,
  getSessionId as H,
  getConsentService as I,
  onFactsCleared as J,
  notifyFactsCleared as K,
  normalizeRecommendedProducts as L,
  quotesRange as M,
  NullPlatformAdapter as N,
  displayPriceRange as O,
  TYPEAHEAD_SECTION_ORDER as P,
  fetchTypeaheadSearch as Q,
  RestSessionResponseSchema as R,
  isRankingDebug as S,
  TYPEAHEAD_MAX_FILTERS as T,
  fetchTypeaheadNewArrivals as U,
  TYPEAHEAD_MIN_QUERY_LENGTH as V,
  extractSkusFromMarkdown as W,
  createResponseTimer as X,
  answerChoiceFrom as Y,
  ChatStream as Z,
  resolveHydrationSource as _,
  setSessionId as a,
  isErrorMessage as a$,
  SDK_ORIGIN_MARKER as a0,
  filterEmptyContent as a1,
  filterRedundantContent as a2,
  setConversationId as a3,
  clearSessionId as a4,
  SdkParseError as a5,
  APIError as a6,
  APITimeoutError as a7,
  AnswerOptionSchema as a8,
  ApiClient as a9,
  SourcesMessageSchema as aA,
  StorageError as aB,
  StreamChunkSchema as aC,
  TYPEAHEAD_ENDPOINT as aD,
  TYPEAHEAD_NEW_ARRIVALS_ENDPOINT as aE,
  WebSocketError as aF,
  WebSocketMessageSchema as aG,
  asErrorLike as aH,
  cleanText as aI,
  clearSession as aJ,
  createAPIWithRetry as aK,
  createConsentService as aL,
  createEventService as aM,
  de as aN,
  dedupeByUrl as aO,
  es as aP,
  formatMessage as aQ,
  fr as aR,
  getConsentState as aS,
  getEventService as aT,
  getLastRecommendations as aU,
  getPageContext as aV,
  getPlatformAdapter as aW,
  getWebSocketBaseUrl as aX,
  isAbortError as aY,
  isDataLayerBridgeEnabled as aZ,
  isDiscoveryQuestion as a_,
  BaseWebSocket as aa,
  CategorySchema as ab,
  ChatWebSocket as ac,
  ConfigurationError as ad,
  ConnectionTimeoutError as ae,
  ConsentService as af,
  ConversationIdMessageSchema as ag,
  DiscoveryQuestionMessageSchema as ah,
  ErrorMessageSchema as ai,
  EventService as aj,
  FeedbackAPI as ak,
  FitEvaluationMessageSchema as al,
  MaxReconnectsError as am,
  OmniguideError as an,
  PingMessageSchema as ao,
  PlatformNotInitializedError as ap,
  ProductSchema as aq,
  QuestionMessageSchema as ar,
  RANKING_DEBUG_PARAM as as,
  RECOMMENDATIONS_EVENT as at,
  ResponseTimer as au,
  RestDiscoveryAnswerSchema as av,
  RestDiscoveryQuestionSchema as aw,
  RestFeedbackResponseSchema as ax,
  RestQuestionsResponseSchema as ay,
  SessionIdMessageSchema as az,
  getCurrentPage as b,
  isOmniguideError as b0,
  isPingMessage as b1,
  isSafeNavigationUrl as b2,
  isSessionIdMessage as b3,
  isSourcesMessage as b4,
  isStreamChunk as b5,
  normalizeFeedbackResponse as b6,
  normalizeRecommendedProduct as b7,
  numericCount as b8,
  onRecommendations as b9,
  parseAndValidateMessage as ba,
  registerConsentService as bb,
  registerEventService as bc,
  requirePlatformAdapter as bd,
  safeJsonParse as be,
  setCurrentPageOverride as bf,
  shortenText as bg,
  startDataLayerBridge as bh,
  trackEvent as bi,
  updateEventContext as bj,
  validateMessage as bk,
  validateWebSocketMessage as bl,
  wrapError as bm,
  readNdjson as bn,
  objectType as bo,
  booleanType as bp,
  numberType as bq,
  arrayType as br,
  stringType as bs,
  unionType as bt,
  unknownType as bu,
  recordType as bv,
  preprocessType as bw,
  enumType as bx,
  literalType as by,
  setFeatureStatus as c,
  setSessionStart as d,
  emitRecommendations as e,
  sanitizeUrl as f,
  getConversationId as g,
  isCurrentPage as h,
  inlineTypeName as i,
  normalizeQuestions as j,
  fetchProductQuestions as k,
  existingSessionId as l,
  markdownOf as m,
  normalizeSessionResponse as n,
  heldGear as o,
  fetchCategoryQuestions as p,
  translate as q,
  resolveSearchPage as r,
  safeHref as s,
  transformSummary as t,
  getFeatureStatus as u,
  onFeatureStatusChange as v,
  shownSku as w,
  createPlatformAdapter as x,
  bigCommerceSearchPage as y,
  formatPriceParts as z
};
