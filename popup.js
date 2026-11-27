/* Insta Saver — popup logic. */
const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const listEl = $("list");

let items = [];

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", Boolean(isError));
}

function render(list) {
  listEl.replaceChildren();

  if (!list.length) {
    setStatus("Медио не найдено. Откройте пост, карусель или рилс и обновите список.");
    return;
  }

  const photos = list.filter((item) => item.type === "photo").length;
  const videos = list.length - photos;
  setStatus(`Найдено ${list.length}: фото ${photos}, видео ${videos}`);

  list.forEach((item) => {
    const row = document.createElement("label");
    row.className = "item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.dataset.id = item.id;

    let thumb;
    if (item.type === "photo") {
      thumb = document.createElement("img");
      thumb.className = "thumb";
      thumb.src = item.url;
      thumb.alt = "";
      thumb.loading = "lazy";
    } else {
      thumb = document.createElement("div");
      thumb.className = "thumb";
      thumb.textContent = "▶";
    }

    const meta = document.createElement("div");
    meta.className = "meta";

    const name = document.createElement("div");
    name.className = "name";
    name.textContent = item.name;
    name.title = item.name;

    const badge = document.createElement("span");
    badge.className = "badge" + (item.type === "video" ? " video" : "");
    badge.textContent = item.type === "video" ? "Видео" : "Фото";

    meta.append(name, badge);
    row.append(checkbox, thumb, meta);
    listEl.append(row);
  });
}

async function collect() {
  setStatus("Ищу медиа на странице…");
  listEl.replaceChildren();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !/instagram\.com/.test(tab.url)) {
    setStatus("Откройте страницу поста, карусели или рилса в Instagram.", true);
    return;
  }

  let response;
  try {
    response = await chrome.tabs.sendMessage(tab.id, { type: "collect" });
  } catch (e) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      response = await chrome.tabs.sendMessage(tab.id, { type: "collect" });
    } catch (error) {
      setStatus("Не удалось прочитать страницу. Обновите её и попробуйте.", true);
      return;
    }
  }

  items = response && Array.isArray(response.items) ? response.items : [];
  render(items);
}

async function download(selectedOnly) {
  const chosen = selectedOnly
    ? items.filter((item) => {
        const box = listEl.querySelector(`input[data-id="${item.id}"]`);
        return box && box.checked;
      })
    : items;

  if (!chosen.length) {
    setStatus("Выберите хотя бы один файл.", true);
    return;
  }

  document.querySelectorAll(".btn").forEach((button) => (button.disabled = true));
  try {
    const result = await chrome.runtime.sendMessage({ type: "download", items: chosen });
    const failed = result.errors.length;
    setStatus(
      `Запущено загрузок: ${result.count}` +
        (failed ? `, ошибок: ${failed}` : "")
    );
  } catch (error) {
    setStatus("Не удалось запустить загрузку.", true);
  } finally {
    document.querySelectorAll(".btn").forEach((button) => (button.disabled = false));
  }
}

$("all").addEventListener("click", () => download(false));
$("selected").addEventListener("click", () => download(true));
$("refresh").addEventListener("click", collect);

collect();
