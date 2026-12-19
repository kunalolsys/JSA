window.addEventListener("message", (event) => {
  const payload = event.data;
  if (!payload || payload.type !== "JSA_FORM_REDIRECT" || !payload.url) return;
  try {
    const url = new URL(payload.url, window.location.origin);
    if (url.protocol === "http:" || url.protocol === "https:") {
      window.top.location.href = url.toString();
    }
  } catch {
    // ignore malformed URL
  }
});
