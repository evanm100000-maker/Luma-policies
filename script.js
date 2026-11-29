(function () {
  const searchInput = document.getElementById("policy-search");
  const groups = Array.from(document.querySelectorAll("[data-group]"));
  const countBadge = document.getElementById("policy-count");
  const emptyState = document.getElementById("empty-state");
  const emptyQuery = document.getElementById("empty-query");
  const clearBtn = document.getElementById("clear-search");

  if (!searchInput || groups.length === 0) return;

  function updateFilter() {
    const query = searchInput.value.trim().toLowerCase();
    let totalVisible = 0;

    groups.forEach((group) => {
      const rows = Array.from(group.querySelectorAll(".policy-row"));
      const groupCountEl = group.querySelector("[data-group-count]");
      let groupVisible = 0;

      rows.forEach((row) => {
        const text = (row.dataset.title || row.textContent || "").toLowerCase();
        const matches = !query || text.includes(query);
        row.hidden = !matches;
        if (matches) {
          groupVisible += 1;
          totalVisible += 1;
        }
      });

      group.hidden = groupVisible === 0;
      if (groupCountEl) {
        groupCountEl.textContent = `${groupVisible} ${groupVisible === 1 ? "policy" : "policies"}`;
      }
    });

    if (countBadge) {
      countBadge.textContent = `${totalVisible} ${totalVisible === 1 ? "policy" : "policies"}`;
    }

    if (emptyState && emptyQuery) {
      const isEmpty = totalVisible === 0;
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
