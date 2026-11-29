(function () {
  const searchInput = document.getElementById("policy-search");
  const policyGrid = document.getElementById("policy-grid");
  const countBadge = document.getElementById("policy-count");
  const emptyState = document.getElementById("empty-state");
  const emptyQuery = document.getElementById("empty-query");
  const clearBtn = document.getElementById("clear-search");

  if (!searchInput || !policyGrid) return;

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
})();
