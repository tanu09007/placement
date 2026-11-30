(function () {
  const host = window.location.hostname || "127.0.0.1";
  const isLocalFrontend = window.location.port === "5500";
  const apiBase = isLocalFrontend
  ? `${window.location.protocol}//${host}:5000/api`
  : "https://placement-98g6.onrender.com/api";

  async function api(path, options = {}) {
    const request = {
      method: options.method || "GET",
      credentials: "include",
      headers: { Accept: "application/json", ...(options.headers || {}) },
    };
    if (options.body !== undefined) {
      request.headers["Content-Type"] = "application/json";
      request.body = JSON.stringify(options.body);
    }

    const response = await fetch(`${apiBase}${path}`, request);
    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json") ? await response.json() : null;
    if (!response.ok) {
      const error = new Error(data && data.message ? data.message : `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function showMessage(element, message, success = false) {
    if (!element) return;
    element.textContent = message || "";
    element.classList.toggle("success", Boolean(success && message));
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  window.portal = { api, showMessage, formatDate, makeElement, apiBase };
})();
