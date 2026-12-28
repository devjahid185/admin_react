// Keep the existing semantic tables and actions, while giving each mobile card
// the column name it needs when the desktop table header is visually hidden.
export function enhanceMobileContent(root) {
  if (!root) return;

  root.querySelectorAll("table").forEach((table) => {
    const headings = Array.from(table.querySelectorAll("thead tr:first-child th"));
    if (!headings.length) return;

    table.dataset.mobileCards = "";
    table.querySelectorAll("tbody tr").forEach((row) => {
      let column = 0;
      Array.from(row.children).forEach((cell) => {
        if (cell.tagName !== "TD" && cell.tagName !== "TH") return;
        const span = Number(cell.getAttribute("colspan") || 1);
        const label = span > 1 ? "" : headings[column]?.textContent?.trim() || "";
        if (cell.dataset.mobileLabel !== label) cell.dataset.mobileLabel = label;
        column += span;
      });
    });
  });

  root.querySelectorAll('[class~="fixed"][class~="inset-0"]').forEach((overlay) => {
    const directPanel = Array.from(overlay.children).find((child) =>
      child.tagName === "DIV" && /(?:^|\s)max-w-/.test(child.className || ""),
    );
    if (directPanel || overlay.getAttribute("role") === "dialog") {
      overlay.dataset.mobileSheet = "";
    }
  });
}
