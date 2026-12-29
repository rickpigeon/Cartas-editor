import { MODULE_ID, MODULE_TITLE } from "./constants.mjs";

const recent = new Map();

export function reportError(err, where = "") {
  console.error(`${MODULE_ID} |${where ? ` ${where} |` : ""}`, err);
  const message = String(err?.message ?? err ?? "?");
  const now = Date.now();
  if ( now - (recent.get(message) ?? 0) < 3000 ) return;
  recent.set(message, now);
  try {
    ui.notifications?.error(`${MODULE_TITLE}${where ? ` (${where})` : ""}: ${message}`, { permanent: true });
  } catch ( notifyError ) {
    console.error(notifyError);
  }
}

export function guard(fn, where) {
  return function(...args) {
    try {
      const result = fn.apply(this, args);
      if ( result && typeof result.then === "function" ) return result.catch(err => reportError(err, where));
      return result;
    } catch ( err ) {
      reportError(err, where);
    }
  };
}


export function watchUncaught() {
  const marker = `/modules/${MODULE_ID}/`;
  const ours = value => String(value?.stack ?? "").includes(marker);
  window.addEventListener("unhandledrejection", event => {
    if ( ours(event.reason) ) reportError(event.reason);
  });
  window.addEventListener("error", event => {
    if ( ours(event.error) || String(event.filename ?? "").includes(marker) ) reportError(event.error ?? event.message);
  });
}
