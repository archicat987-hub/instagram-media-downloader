/* Insta Saver — extraction of media URLs from an Instagram page. */
(() => {
  if (window.__instaSaverReady) return;
  window.__instaSaverReady = true;

  const CDN_RE = /(scontent|cdninstagram|fbcdn)/i;
  const EXT_RE = /\.(jpe?g|png|mp4)$/i;
  const seen = new Map();

  function normalize(raw) {
    if (typeof raw !== "string" || !raw) return null;
    let url;
    try {
      const text = raw.replace(/\\u0026/gi, "&").replace(/\\\//g, "/").trim();
      url = new URL(text, location.href);
    } catch (e) {
      return null;
    }
    if (!CDN_RE.test(url.hostname + url.pathname)) return null;
    if (!EXT_RE.test(url.pathname)) return null;
    return url;
  }

  function add(raw, forcedType, width = 0, height = 0) {
    const url = normalize(raw);
    if (!url) return;
    if (width > 0 && height > 0 && Math.max(width, height) < 240) return;

    const match = url.pathname.match(/\.(jpe?g|png|mp4)$/i);
    const ext = match ? match[1].toLowerCase() : "jpg";
    const type = forcedType || (ext === "mp4" ? "video" : "photo");
    const key = url.pathname + "|" + type;
    const previous = seen.get(key);

    // Instagram serves several sizes of the same file; keep the longest URL.
    if (!previous || url.href.length > previous.url.length) {
      seen.set(key, {
        url: url.href,
        type,
        ext: ext === "jpeg" ? "jpg" : ext,
      });
    }
  }

  function collectDom() {
    const scope =
      document.querySelector("article") ||
      document.querySelector("main") ||
      document;

    scope.querySelectorAll("img").forEach((img) => {
      add(img.currentSrc || img.src, null, img.naturalWidth, img.naturalHeight);
      const srcset = img.getAttribute("srcset") || "";
      srcset.split(",").forEach((part) => add(part.trim().split(/\s+/)[0]));
    });

    scope.querySelectorAll("video").forEach((video) => {
      add(video.currentSrc || video.src, "video");
      video.querySelectorAll("source").forEach((source) => add(source.src, "video"));
    });

    ["og:image", "og:video", "og:video:url"].forEach((property) => {
      const meta = document.querySelector(`meta[property="${property}"]`);
      if (meta) add(meta.content, property.includes("video") ? "video" : "photo");
    });

    document.querySelectorAll('a[href*=".mp4"]').forEach((link) => {
      add(link.href, "video");
    });
  }

  function collectScripts() {
    document.querySelectorAll("script").forEach((script) => {
      const raw = script.textContent || "";
      if (raw.length < 40) return;
      const text = raw
        .replace(/\\u0026/gi, "&")
        .replace(/\\\//g, "/")
        .replace(/\\"/g, '"');
      const pattern = /https?:[^"'<>\s\\]+\.(?:jpe?g|png|mp4)(?:\?[^"'<>\s\\]*)?/gi;
      let match;
      while ((match = pattern.exec(text)) !== null) add(match[0]);
    });
  }

  function buildItems() {
    seen.clear();
    collectDom();
    collectScripts();

    const counters = { photo: 0, video: 0 };
    return Array.from(seen.values()).map((entry, index) => {
      counters[entry.type] += 1;
      const number = String(counters[entry.type]).padStart(2, "0");
      return {
        id: `media-${index + 1}`,
        url: entry.url,
        type: entry.type,
        ext: entry.ext,
        name: `${entry.type}_${number}.${entry.ext}`,
      };
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === "collect") {
      sendResponse({ items: buildItems(), url: location.href });
      return true;
    }
  });
})();
