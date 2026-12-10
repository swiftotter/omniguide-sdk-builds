function resolveContainer(mount, defaultId) {
  if (!mount) {
    return document.getElementById(defaultId);
  }
  const target = mount.target instanceof HTMLElement ? mount.target : document.querySelector(mount.target);
  if (!target) {
    return null;
  }
  const position = mount.position ?? "inside";
  if (position === "inside") {
    return target;
  }
  if (position === "replace") {
    const container2 = document.createElement("div");
    target.replaceWith(container2);
    return container2;
  }
  const container = document.createElement("div");
  insertAt(container, target, position);
  return container;
}
function placeElement(el, mount) {
  const target = mount.target instanceof HTMLElement ? mount.target : document.querySelector(mount.target);
  const position = mount.position ?? "inside";
  if (!(target == null ? void 0 : target.isConnected) || position === "replace" || target === el || el.contains(target)) return false;
  if (position === "inside") target.appendChild(el);
  else insertAt(el, target, position);
  return true;
}
function insertAt(el, target, position) {
  var _a;
  (_a = target.parentNode) == null ? void 0 : _a.insertBefore(el, position === "before" ? target : target.nextSibling);
}
export {
  placeElement as p,
  resolveContainer as r
};
