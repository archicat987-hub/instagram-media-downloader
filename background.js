/* Insta Saver — download queue running in the extension service worker. */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "download") return;

  const items = Array.isArray(message.items) ? message.items : [];
  if (!items.length) {
    sendResponse({ count: 0, errors: [] });
    return true;
  }

  let finished = 0;
  const errors = [];

  items.forEach((item) => {
    chrome.downloads.download(
      {
        url: item.url,
        filename: item.name,
        conflictAction: "uniquify",
        saveAs: false,
      },
      () => {
        const problem = chrome.runtime.lastError;
        if (problem) errors.push(`${item.name}: ${problem.message}`);
        finished += 1;
        if (finished === items.length) {
          sendResponse({ count: items.length - errors.length, errors });
        }
      }
    );
  });

  return true;
});
