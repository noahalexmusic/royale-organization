(function () {
  "use strict";

  var KNOWN_OFFICIAL_URL =
    "https://supercell.com/en/games/clashroyale/blog/release-notes/october-balance-changes-2026/";

  var changes = [
    {
      name: "Cannon Cart",
      type: "NERF",
      stats: ["Damage: 212 → 202 (-5%)", "Mass: 3 → 6 (+100%)"],
      note: "Lower damage reduces its defensive pressure, while the mass change stops Goblins from pushing it around."
    },
    {
      name: "Dart Goblin",
      type: "NERF",
      stats: ["Damage: 151 → 143 (-5%)"],
      note: "A damage reduction targets Dart Goblin's strength in spell-bait decks."
    },
    {
      name: "Minion Giant",
      type: "NERF",
      stats: ["Damage: 168 → 153 (-9%)"],
      note: "Its fast offensive pressure is being reduced with another damage cut."
    },
    {
      name: "Rune Giant",
      type: "NERF",
      stats: ["Enchantment linger: 5s → 0.5s (-90%)"],
      note: "Enchantments now disappear almost immediately after Rune Giant is defeated."
    },
    {
      name: "Hero Electro Wizard",
      base: "Electro Wizard",
      variant: "HERO",
      type: "BUFF",
      stats: ["Attack delay after ability: Removed"],
      note: "The ability should feel more responsive because the post-ability attack delay is gone."
    },
    {
      name: "Electro Dragon",
      type: "BUFF",
      stats: ["First hit: 0.7s → 0.5s (-29%)"],
      note: "A faster first attack improves its defensive responsiveness."
    },
    {
      name: "Flying Machine",
      type: "BUFF",
      stats: ["Damage: 171 → 179 (+4%)"],
      note: "The ranged flying support card receives a small damage increase."
    },
    {
      name: "Void",
      type: "BUFF",
      stats: ["2–4 target damage: 296 → 307 (+3%)"],
      note: "The middle damage tier is stronger, improving key interactions against ranged troops."
    },
    {
      name: "Skeleton Barrel Evolution",
      base: "Skeleton Barrel",
      variant: "EVO",
      type: "REWORK",
      stats: ["Death damage: 192 → 163 (-15%)"],
      note: "The Evolution loses death damage as its base version is brought closer to it."
    },
    {
      name: "Skeleton Barrel",
      type: "REWORK",
      stats: ["Death damage: 145 → 163 (+12%)"],
      note: "Base Skeleton Barrel gains death damage to narrow the gap with its Evolution."
    },
    {
      name: "Skeletons",
      type: "REWORK",
      stats: ["Spawn spread: 0.4 → 0.5 tiles (+25%)"],
      note: "The wider spread makes middle-tile splits consistent."
    }
  ];

  var cardMap = {};
  var activeFilter = "ALL";

  function safe(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function typeLabel(type) {
    if (type === "NERF") return "Nerf ↓";
    if (type === "BUFF") return "Buff ↑";
    return "Rework ↻";
  }

  function artwork(change) {
    var card = cardMap[(change.base || change.name).toLowerCase()];
    if (!card) return "";

    if (change.variant === "HERO") {
      return card.heroImage || card.i || "";
    }

    if (change.variant === "EVO") {
      return card.evoImage || card.i || "";
    }

    return card.i || "";
  }

  function renderChanges() {
    var grid = document.getElementById("balanceGrid");
    if (!grid) return;

    var visible = changes.filter(function (change) {
      return activeFilter === "ALL" || change.type === activeFilter;
    });

    grid.innerHTML = visible.map(function (change) {
      var image = artwork(change);
      var stats = change.stats.map(function (stat) {
        return "<li>" + safe(stat) + "</li>";
      }).join("");

      return '<article class="balance-card balance-' +
        change.type.toLowerCase() + '">' +
        '<div class="balance-card-top">' +
          (image
            ? '<img src="' + safe(image) + '" alt="" loading="lazy">'
            : '<div class="balance-art-placeholder" aria-hidden="true">♛</div>') +
          '<div>' +
            '<span class="balance-type">' + safe(typeLabel(change.type)) + '</span>' +
            '<h3>' + safe(change.name) + '</h3>' +
          '</div>' +
        '</div>' +
        '<ul class="balance-stats">' + stats + '</ul>' +
        '<p>' + safe(change.note) + '</p>' +
      '</article>';
    }).join("");
  }

  function setupFilters() {
    var buttons = document.querySelectorAll("[data-balance-filter]");
    if (!buttons.length) return;

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        activeFilter = button.dataset.balanceFilter || "ALL";

        buttons.forEach(function (item) {
          var selected = item === button;
          item.classList.toggle("active", selected);
          item.setAttribute("aria-pressed", String(selected));
        });

        renderChanges();
      });
    });
  }

  function renderWipArtwork() {
    document.querySelectorAll("#decemberWipGrid .balance-card-top").forEach(function (top) {
      var heading = top.querySelector("h3");
      if (!heading || top.querySelector("img, .balance-art-placeholder")) return;
      var name = heading.textContent.trim();
      var variant = /^Hero /i.test(name) ? "HERO" : /^Evolved /i.test(name) ? "EVO" : "";
      var base = name.replace(/^(Hero|Evolved) /i, "");
      var card = cardMap[base.toLowerCase()];
      var image = card && (variant === "HERO" ? card.heroImage : variant === "EVO" ? card.evoImage : card.i);
      var placeholder = function () {
        var node = document.createElement("div");
        node.className = "balance-art-placeholder";
        node.setAttribute("aria-hidden", "true");
        node.textContent = "♛";
        return node;
      };
      if (!image) {
        top.prepend(placeholder());
        return;
      }
      var url;
      try { url = new URL(image, location.origin); } catch (_) { top.prepend(placeholder()); return; }
      if (url.protocol !== "https:" && url.origin !== location.origin) {
        top.prepend(placeholder());
        return;
      }
      var img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      img.addEventListener("error", function () { img.replaceWith(placeholder()); }, { once: true });
      img.src = url.href;
      top.prepend(img);
    });
  }

  function loadCardArt() {
    if (!document.getElementById("balanceGrid")) return;

    fetch("/api/cards?v=2", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Card API " + response.status);
        return response.json();
      })
      .then(function (data) {
        var list = Array.isArray(data)
          ? data
          : (data && Array.isArray(data.items) ? data.items : []);

        list.forEach(function (card) {
          if (card && card.n) {
            cardMap[String(card.n).toLowerCase()] = card;
          }
        });

        renderChanges();
        renderWipArtwork();
      })
      .catch(function () {
        renderChanges();
        renderWipArtwork();
      });
  }

  function setText(id, value) {
    var element = document.getElementById(id);
    if (element && value) element.textContent = value;
  }

  function monitorOfficialSource() {
    fetch("/data/balance-latest.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Balance monitor " + response.status);
        return response.json();
      })
      .then(function (data) {
        if (!data || !data.url) throw new Error("Missing source");

        var isKnown = data.url === KNOWN_OFFICIAL_URL;
        var updateText = data.latestUpdateLabel
          ? "Latest gameplay update: " + data.latestUpdateLabel
          : "Latest official Supercell balance article";

        setText("officialTitle", data.title);
        setText("officialMeta", updateText);
        setText("homeBalanceTitle", data.title);
        setText("homeBalanceMeta", updateText);

        var links = [
          document.getElementById("officialLink"),
          document.getElementById("homeBalanceSource")
        ];

        links.forEach(function (link) {
          if (link) link.href = data.url;
        });

        var status = document.getElementById("officialStatus");
        if (status) {
          status.textContent = isKnown
            ? "Official source monitored automatically every six hours; detailed card stats are reviewed separately."
            : "A newer official balance article was found. Detailed card stats are awaiting verification.";
        }

        var alert = document.getElementById("newUpdateAlert");
        if (alert) alert.hidden = isKnown;

        var homeBadge = document.getElementById("homeBalanceBadge");
        if (homeBadge) {
          homeBadge.textContent = isKnown ? "LIVE" : "NEW UPDATE";
          homeBadge.classList.toggle("new", !isKnown);
        }
      })
      .catch(function () {
        var status = document.getElementById("officialStatus");
        if (status) {
          status.textContent =
            "Live source check unavailable. Showing the latest verified update.";
        }
        setText("homeBalanceMeta", "Latest verified update: October 19, 2026");
      });
  }


  function loadBalanceFeed() {
    var target = document.getElementById("balanceFeed");
    if (!target) return;
    fetch("/api/balance-feed", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("Feed unavailable");
        return response.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.items) || !data.items.length) throw new Error("Empty feed");
        var decemberFinal = data.items.find(function (item) {
          return item.status === "FINAL" &&
            /december|season[ -]?90/i.test(item.title) &&
            !/2025|2024|2023/i.test(item.title);
        });
        var wip = document.getElementById("december-2026-wip");
        var archive = document.getElementById("october-balance-archive");
        if (archive) archive.hidden = true;
        if (decemberFinal && wip) {
          wip.hidden = true;
          var finalPanel = document.getElementById("decemberFinalPanel");
          if (finalPanel) {
            finalPanel.hidden = false;
            var finalLink = document.getElementById("decemberFinalLink");
            if (finalLink) finalLink.href = decemberFinal.url;
          }
        }
        target.innerHTML = data.items.map(function (item) {
          var label = item.status === "WIP" ? "WORK IN PROGRESS — NOT LIVE" :
            item.status === "FINAL" ? "FINAL ANNOUNCEMENT" : "BALANCE ANNOUNCEMENT";
          return '<article class="card">' +
            '<span class="balance-state">' + safe(label) + '</span>' +
            '<h3>' + safe(item.title) + '</h3>' +
            '<a class="text-link" href="' + safe(item.url) +
            '" target="_blank" rel="noopener noreferrer">Read the balance changes and card stats</a>' +
            '</article>';
        }).join("");
      })
      .catch(function () {
        target.innerHTML = '<p>Automatic announcement updates are temporarily unavailable. ' +
          '<a class="text-link" href="https://royaleapi.com/blog/tags/balance?lang=en" ' +
          'target="_blank" rel="noopener noreferrer">View recent balance announcements</a>.</p>';
      });
  }
  loadBalanceFeed();

  setupFilters();
  renderChanges();
  loadCardArt();
  monitorOfficialSource();
})();
