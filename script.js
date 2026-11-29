(function () {
  const searchInput = document.getElementById("policy-search");
  const policyGrid = document.getElementById("policy-grid");
  const countBadge = document.getElementById("policy-count");
  const emptyState = document.getElementById("empty-state");
  const emptyQuery = document.getElementById("empty-query");
  const clearBtn = document.getElementById("clear-search");

  if (searchInput && policyGrid) {
    const rows = Array.from(policyGrid.querySelectorAll(".policy-row"));

    function updateFilter() {
      const query = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;

      rows.forEach((row) => {
        const text = (row.dataset.title || row.textContent || "").toLowerCase();
        const matches = !query || text.includes(query);
        row.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      if (countBadge) {
        countBadge.textContent = `${visibleCount} ${visibleCount === 1 ? "policy" : "policies"}`;
      }

      if (emptyState && emptyQuery) {
        const isEmpty = visibleCount === 0;
        emptyState.hidden = !isEmpty;
        emptyQuery.textContent = searchInput.value.trim();
      }
    }

    searchInput.addEventListener("input", updateFilter);

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        searchInput.value = "";
        updateFilter();
        searchInput.focus();
      });
    }
  }

  // Live online visitors counter (no Firebase)
  const onlineCountEl = document.getElementById("online-count");
  if (!onlineCountEl) return;

  function getTabId() {
    const fallback = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      let id = sessionStorage.getItem("luma_online_id");
      if (!id) {
        id = fallback;
        sessionStorage.setItem("luma_online_id", id);
      }
      return id;
    } catch (_) {
      return fallback;
    }
  }

  const tabId = getTabId();
  const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
  if (!isHttp) return;

  async function pingOnline() {
    try {
      const res = await fetch(`/api/online?id=${encodeURIComponent(tabId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.online === "number" && Number.isFinite(data.online)) {
        const count = Math.max(1, data.online);
        onlineCountEl.textContent = `${count} online`;
      }
    } catch (_) {
      // Keep current displayed count if offline or static preview
    }
  }

  pingOnline();
  const intervalId = window.setInterval(pingOnline, 25000);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      pingOnline();
    }
  });

  window.addEventListener("pagehide", () => {
    window.clearInterval(intervalId);
    if (navigator.sendBeacon) {
      navigator.sendBeacon(`/api/online?id=${encodeURIComponent(tabId)}&leave=1`);
    }
  });
})();
