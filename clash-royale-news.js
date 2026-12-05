(async function () {
  "use strict";
  const status = document.getElementById("cr-news-status");
  const grid = document.getElementById("cr-news-grid");
  const provisional = document.getElementById("cr-provisional-grid");
  if (!status || !grid || !provisional) return;
  function render(target, entries, empty) {
    target.replaceChildren();
    let count = 0;
    for (const entry of entries) {
      if (!entry || typeof entry.title !== "string" || typeof entry.url !== "string") continue;
      let url;
      try { url = new URL(entry.url); } catch { continue; }
      if (url.origin !== "https://supercell.com" || !url.pathname.startsWith("/en/games/clashroyale/blog/")) continue;
      const card = document.createElement("article");
      card.className = "news-card";
      const label = document.createElement("span");
      label.className = "news-label";
      label.textContent = entry.balanceStatus === "provisional" ? "Supercell • Provisional" : "Supercell • Game news";
      const heading = document.createElement("h3");
      heading.textContent = entry.title.replace(/\s*×\s*Clash Royale\s*$/, "");
      const link = document.createElement("a");
      link.href = "/news-article.html?article=" + encodeURIComponent(url.pathname);
      link.textContent = "Read article";
      card.append(label, heading, link);
      target.append(card);
      count++;
    }
    if (!count) {
      const message = document.createElement("p");
      message.textContent = empty;
      target.append(message);
    }
  }
  try {
    const response = await fetch("/data/clash-royale-news.json", {cache:"no-store"});
    if (!response.ok) throw new Error("Feed unavailable");
    const data = await response.json();
    if (!Array.isArray(data.articles) || !Array.isArray(data.provisionalBalanceAnnouncements)) throw new Error("Invalid feed");
    const entries = data.articles.filter(a => a && a.balanceStatus !== "provisional");
    const archive = document.getElementById("cr-news-archive");
    render(grid, entries.slice(0, 6), "No news available.");
    if (archive) render(archive, entries.slice(6), "No older articles available.");
    render(provisional, data.provisionalBalanceAnnouncements.filter(a => a && a.balanceStatus === "provisional"), "No explicitly provisional announcements found in the monitored Supercell archive. See the balance changes page for other sourced proposals.");
    const checked = new Date(data.checkedAt);
    status.textContent = Number.isFinite(checked.getTime()) ? "Last source check: " + checked.toLocaleString() : "Source check time unavailable.";
  } catch {
    status.textContent = "News feed unavailable. Please visit Supercell directly.";
    grid.replaceChildren();
    provisional.replaceChildren();
  }
})();
