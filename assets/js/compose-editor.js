"use strict";
// Bind the visual lists to the toolkit's native selections, including changes
// made by dragging on the canvas. Never duplicate the document model.
(() => {
  const get = id => document.getElementById(id);
  const sheet = get("cpSheet"), item = get("cpItem");
  const controls = get("composeControls");
  const pages = get("xeSheets"), items = get("xeItems");
  function syncList(list, select, labels) {
    while (list.children.length > labels.length) list.lastChild.remove();
    labels.forEach((text, index) => {
      let button = list.children[index];
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.addEventListener("click", () => {
          select.selectedIndex = index;
          select.dispatchEvent(new Event("change", { bubbles:true }));
        });
        list.append(button);
      }
      if (list===items) {
        button.title=text;
        button.setAttribute("aria-label",text);
        button.translate=false;
      }
      if (button.textContent !== text) button.textContent = text;
      button.setAttribute("aria-pressed", String(index === select.selectedIndex));
    });
    const current = list.children[select.selectedIndex];
    if (current) {
      const area = list.getBoundingClientRect(), rect = current.getBoundingClientRect();
      if (rect.left < area.left || rect.right > area.right) list.scrollLeft += rect.left-area.left;
      if (rect.top < area.top || rect.bottom > area.bottom) list.scrollTop += rect.top-area.top;
    }
  }
  function update() {
    const labels = Array.from(item.options, option => option.text);
    const filename=get("xeName");
    filename.hidden=item.selectedIndex<0;
    filename.textContent=labels[item.selectedIndex] || "";
    syncList(pages, sheet, Array.from(sheet.options, (_, i) => "Sheet " + (i+1)));
    const counts = Array(sheet.length).fill(0);
    for (const label of labels) {
      const match = label.match(/\(sheet (\d+)\)$/);
      if (match) counts[Number(match[1])-1]++;
    }
    Array.from(pages.children).forEach((button, index) => {
      button.dataset.count = counts[index];
      button.setAttribute("aria-label", "Sheet "+(index+1)+", "+counts[index]+" items");
    });
    syncList(items, item, labels);
    const empty = !labels.length;
    document.querySelector(".xe-empty").hidden = !empty;
    document.querySelector(".xe-items").hidden = empty;
    get("xePrompt").hidden = !get("cpEditor").disabled;
    get("cpClear").disabled = empty && sheet.length <= 1;
    get("cpArrange").disabled = empty;
  }
  new MutationObserver(update).observe(item, {childList:true});
  update();
  // Keep the drop target available while preventing a second concurrent import.
  const board = document.querySelector(".xe-board");
  for (const zone of [board, document.querySelector(".xe-import")]) {
    zone.addEventListener("drop", event => {
      if (controls.disabled) {
        event.preventDefault();
        event.stopImmediatePropagation();
        zone.classList.remove("dragover");
      }
    }, true);
  }
  const compact = matchMedia("(max-width: 760px)");
  document.querySelector(".xe-items").open = !compact.matches;
})();
