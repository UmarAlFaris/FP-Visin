"use strict";

const integer = new Intl.NumberFormat("en");
const percentage = new Intl.NumberFormat("en", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const provinceOrder = new Intl.Collator("id");
const cividis = ["#00224e", "#35476c", "#666970", "#958f78", "#c8b866", "#fee838"];
const byId = (id) => document.getElementById(id);
const rate = (group) => group.accepted / group.participants;

function element(tag, label, className) {
  const node = document.createElement(tag);
  if (label !== undefined) node.textContent = label;
  if (className) node.className = className;
  return node;
}

function svgElement(tag) {
  return document.createElementNS("http://www.w3.org/2000/svg", tag);
}

// Interior label points in the bundled SVG. Kepri uses Bintan to keep the label clear of Kalimantan.
const anchors = {
  11: [76.5, 67.2],  12: [118.9, 110.1],  13: [155.7, 176],  14: [166.1, 142.5],
  15: [180.1, 188.7],  16: [217.6, 214.8],  17: [182.2, 220.9],  18: [233.6, 247.6],
  19: [248.5, 193.2],  21: [223, 133],  31: [267.6, 274.3],  32: [282.8, 287],
  33: [349.5, 288.2],  34: [337.9, 305.8],  35: [369.1, 300.8],  36: [257.1, 275.8],
  51: [432, 317],  52: [473.3, 323.6],  53: [538.4, 320.9],  61: [345.1, 164.4],
  62: [401.8, 175.8],  63: [437.8, 206.9],  64: [468.5, 130.4],  65: [457, 85.7],
  71: [611.9, 134.7],  72: [526.4, 178.8],  73: [523.8, 216.4],  74: [564.4, 229.3],
  75: [569.1, 137.6],  76: [511.2, 205.2],  81: [709.4, 213.4],  82: [677.5, 125],
  91: [888, 202.1],  92: [790.7, 182.7],  93: [912, 277.5],  94: [852.3, 231.7],
  95: [907.2, 235.5],  96: [765.4, 177.6]
};
const aliases = {
  11: "nad", 12: "sumut", 13: "sumbar", 16: "sumsel", 19: "babel bangka belitung",
  21: "kepri", 31: "jakarta dki", 32: "jabar", 33: "jateng", 34: "diy jogja yogya jogjakarta", 35: "jatim",
  52: "ntb", 53: "ntt", 61: "kalbar", 62: "kalteng", 63: "kalsel", 64: "kaltim", 65: "kaltara",
  71: "sulut", 72: "sulteng", 73: "sulsel", 74: "sultra", 76: "sulbar", 82: "malut",
  92: "pabar", 93: "pasel", 94: "pateng", 95: "papeg", 96: "pbd"
};
const measures = {
  accepted: {
    label: "Accepted count", value: p => p.accepted, format: n => integer.format(n),
    breaks: [1000, 2500, 5000, 10000, 20000]
  },
  rate: {
    label: "Acceptance rate", value: rate, format: n => percentage.format(n),
    breaks: [.25, .30, .35, .40, .50]
  }
};
const gapNumber = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const uiScope = "Provincial figures exclude the shared Universitas Indonesia sites in Depok and Salemba.";
const smallGroup = p => p.participants < 100;
const locationCount = p => `${p.locations.length} test location${p.locations.length === 1 ? "" : "s"}`;
const totals = p => `${integer.format(p.accepted)} accepted out of ${integer.format(p.participants)} recorded participants (${percentage.format(rate(p))})`;
function qualifier(p) {
  if (p.excludesSharedUi) return " Excludes shared Universitas Indonesia sites.";
  if (smallGroup(p)) return ` Small group of ${p.participants} recorded participants.`;
  return "";
}

function bandLabel(index, metric) {
  const { breaks, format } = measures[metric];
  if (index === 0) return `Below ${formatBoundary(breaks[0])}`;
  const start = formatBoundary(breaks[index - 1]);
  if (index === breaks.length) return `${start} and above`;
  return metric === "rate" ? `${start} to under ${formatBoundary(breaks[index])}` : `${start}–${format(breaks[index] - 1)}`;

  function formatBoundary(value) {
    return metric === "rate" ? Math.round(value * 100) + "%" : format(value);
  }
}

function initialize(data, boundaries) {
  const maxCount = Math.ceil(Math.max(...data.provinces.map((province) => province.accepted)) / 10000) * 10000;
  const desktop = matchMedia("(min-width: 63rem)");
  const mapGroup = byId("map-provinces");
  const mapOutline = byId("map-outline");
  const outlinePaths = mapOutline.querySelectorAll("path");
  const ranking = byId("province-list");
  const workspace = byId("ranking-workspace");
  const connector = byId("connector");
  const connectorPath = connector.querySelector("path");
  const dock = byId("detail-dock");
  const placeholder = byId("detail-placeholder");
  const popup = byId("province-detail");
  const centreScroll = byId("centre-scroll");
  const status = byId("status");
  const entries = new Map();
  const provinces = new Map(data.provinces.map(p => [p.code, p]));
  const search = byId("province-search");
  const compareSelect = byId("compare-province");
  const map = byId("map");
  const pin = byId("map-pin");
  const preview = byId("preview");
  const viewport = byId("map-viewport");
  const radios = document.querySelectorAll("input[name='metric']");
  const sortButtons = document.querySelectorAll("[data-sort]");
  let metric = "accepted";
  let ascending = false;
  let leader;
  let selected = null;
  let opener = null;
  let previewCode = null;

  function metricValue(p) {
    const measure = measures[metric];
    return measure.format(measure.value(p));
  }

  function positionPin() {
    if (!selected) return;
    const [x, y] = anchors[selected.code];
    const matrix = map.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    const rect = viewport.getBoundingClientRect();
    const left = point.x - rect.left;
    const top = point.y - rect.top;
    pin.style.left = left + "px";
    pin.style.top = top + "px";
    pin.classList.toggle("below", top < 54);
    const shift = Math.min(rect.width - left - pin.offsetWidth - 8, Math.max(8 - left, -pin.offsetWidth / 2));
    pin.style.setProperty("--shift", shift + "px");
  }

  function hidePreview() {
    preview.hidden = true;
    previewCode = null;
  }

  function showPreview(event, province) {
    if (event.pointerType === "touch" || event.buttons) return;
    if (previewCode !== province.code) {
      previewCode = province.code;
      byId("preview-name").textContent = province.name;
      const count = element("span", integer.format(province.accepted) + " accepted");
      const pct = element("span", percentage.format(rate(province)) + " rate");
      const [primary, secondary] = metric === "rate" ? [pct, count] : [count, pct];
      primary.className = "preview-primary";
      byId("preview-values").replaceChildren(primary, secondary);
      byId("preview-note").textContent = qualifier(province);
      byId("preview-action").textContent = selected === province && opener === event.currentTarget
        ? "Click to close details" : "Click to view " + locationCount(province);
      preview.hidden = false;
    }
    const bounds = viewport.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const width = preview.offsetWidth;
    const height = preview.offsetHeight;
    const left = x + 16 + width < bounds.width ? x + 16 : x - width - 16;
    preview.style.left = Math.max(4, Math.min(left, bounds.width - width - 4)) + "px";
    preview.style.top = Math.max(4, Math.min(y - height / 2, bounds.height - height - 4)) + "px";
  }

  function updateConnector() {
    connector.setAttribute("hidden", "");
    if (!selected || !desktop.matches || opener !== entries.get(selected.code).button) return;

    const surface = workspace.getBoundingClientRect();
    const row = opener.getBoundingClientRect();
    const detail = popup.getBoundingClientRect();
    const startY = row.top + row.height / 2;
    const endY = Math.max(detail.top + 18, Math.min(startY, detail.bottom - 18));
    if (startY < 0 || startY > innerHeight || Math.abs(startY - endY) > 130) return;

    const startX = row.right - surface.left;
    const endX = detail.left - surface.left;
    connectorPath.setAttribute("d", `M${startX},${startY - surface.top} L${endX},${endY - surface.top}`);
    connector.removeAttribute("hidden");
  }

  function renderSelection() {
    for (const [code, { button, mapPath }] of entries) {
      const expanded = String(code === selected?.code);
      button.setAttribute("aria-expanded", expanded);
      mapPath.setAttribute("aria-expanded", expanded);
    }
    mapOutline.toggleAttribute("hidden", !selected);
    if (selected) {
      for (const path of outlinePaths) path.setAttribute("d", boundaries[selected.code]);
    }

    pin.hidden = !selected;
    byId("jump-details").hidden = !selected;
    if (selected) {
      pin.textContent = selected.name;
      positionPin();
    }
    const { label } = measures[metric];
    const featured = selected ?? leader;
    byId("map-feature-label").textContent = selected ? `Selected · ${label}` : `Highest ${label.toLowerCase()}`;
    byId("map-feature-value").textContent = metricValue(featured);
    byId("map-feature-name").textContent = featured.name;

    const selection = selected ? ` Selected ${selected.name}, ${totals(selected)}.${qualifier(selected)}` : "";
    byId("map-description").textContent =
      `${label} by assigned test province. Lighter colours mean higher values. ` +
      `${leader.name} leads the 38 provinces with ${metricValue(leader)}.${selection} ` +
      "Use the province ranking to explore all values and test centres by keyboard.";
  }

  function placePopup() {
    let destination = dock;
    if (selected && !desktop.matches) {
      const { button, row } = entries.get(selected.code);
      destination = opener === button ? row : byId("map-detail-slot");
    }
    if (popup.parentElement !== destination) {
      const focused = popup.contains(document.activeElement) ? document.activeElement : null;
      destination.append(popup);
      focused?.focus({ preventScroll: true });
    }
    updateConnector();
  }

  function revealPanel() {
    // A comparison or a shared-site note can make the panel taller than its previous contents.
    const fits = popup.offsetHeight + 30 <= innerHeight;
    popup.scrollIntoView({ block: fits ? "nearest" : "start" });
    updateConnector();
  }

  function focusPanel() {
    hidePreview();
    popup.focus({ preventScroll: true });
    revealPanel();
  }

  function closePopup(restore = true) {
    if (!selected) return;
    const previous = opener;
    const name = selected.name;
    selected = null;
    opener = null;
    hidePreview();
    popup.hidden = true;
    placeholder.hidden = false;
    placePopup();
    renderSelection();
    if (restore) {
      previous.focus();
      status.textContent = `${name} details closed.`;
    }
  }

  function openPopup(province, trigger) {
    if (selected === province && opener === trigger) {
      closePopup();
      return;
    }
    hidePreview();
    if (entries.get(province.code).row.hidden) {
      search.value = "";
      filterRows();
    }
    selected = province;
    opener = trigger;
    const locations = province.locations;
    showCentres();
    byId("shared-card").hidden = !province.excludesSharedUi;
    byId("detail-order").textContent = `${locationCount(province)} by accepted count${locations.length > 3 ? " · Scroll for all" : ""}`;
    const rows = locations.map((location) => {
      const item = element("li");
      const name = element("span");
      const locality = location.inferred ? `${location.locality} · Inferred province` : location.locality;
      name.append(element("span", location.name, "centre-name"), element("span", locality, "centre-locality"));
      const counts = element("span", undefined, "centre-counts");
      counts.append(element("strong", integer.format(location.accepted)), element("span", " accepted out", "sr-only"),
        ` of ${integer.format(location.participants)}`, element("span", " recorded participants", "sr-only"));
      item.append(name, counts);
      return item;
    });
    byId("centre-list").replaceChildren(...rows);
    placeholder.hidden = true;
    popup.hidden = false;
    placePopup();
    centreScroll.scrollTop = 0;
    renderSelection();
    centreScroll.tabIndex = centreScroll.scrollHeight > centreScroll.clientHeight ? 0 : -1;
    status.textContent = `${province.name}. ${locationCount(province)}.${qualifier(province)}`;
    focusPanel();
  }

  function openCompare() {
    byId("location-view").hidden = true;
    byId("compare-view").hidden = false;
    byId("comparison").hidden = true;
    byId("detail-title").textContent = "Compare provinces";
    byId("detail-total").hidden = true;
    popup.removeAttribute("aria-describedby");
    byId("compare-label").textContent = `Compare ${selected.name} with`;
    compareSelect.replaceChildren(new Option("Choose a province", ""));
    compareSelect.options[0].disabled = true;
    const ordered = [...data.provinces].sort((a, b) => provinceOrder.compare(a.name, b.name));
    for (const p of ordered) {
      if (p !== selected) compareSelect.add(new Option(p.name, p.code));
    }
    compareSelect.focus();
    updateConnector();
  }

  function showComparison() {
    const a = selected;
    const b = provinces.get(compareSelect.value);
    if (!a || !b) return;
    byId("compare-a").textContent = a.name;
    byId("compare-b").textContent = b.name;
    const table = byId("compare-body");
    const gaps = byId("compare-gaps");
    table.replaceChildren();
    gaps.replaceChildren();
    const messages = [];
    function addMeasure(title, value, format, gapLabel) {
      const left = value(a);
      const right = value(b);
      const tr = element("tr");
      const th = element("th", title);
      th.scope = "row";
      tr.append(th, element("td", format(left)), element("td", format(right)));
      table.append(tr);
      const delta = Math.abs(left - right);
      const item = element("li");
      if (delta) {
        item.append(left > right ? a.name : b.name, " · ", element("strong", gapLabel(delta)));
      } else {
        item.textContent = `Equal ${title.toLowerCase()}`;
      }
      gaps.append(item);
      messages.push(item.textContent);
    }
    addMeasure("Accepted", p => p.accepted, measures.accepted.format, n => integer.format(n) + " more accepted");
    addMeasure("Participants", p => p.participants, measures.accepted.format, n => integer.format(n) + " more participants");
    addMeasure("Acceptance rate", rate, measures.rate.format, n => (n < .0001 ? "under 0.01" : gapNumber.format(n * 100)) + " percentage points higher");
    const notes = [];
    if (a.excludesSharedUi || b.excludesSharedUi) notes.push(uiScope);
    for (const p of [a, b].filter(smallGroup)) notes.push(`${p.name} has only ${p.participants} recorded participants.`);
    byId("compare-note").hidden = !notes.length;
    byId("compare-note").textContent = notes.join(" ");
    byId("comparison").hidden = false;
    status.textContent = `${a.name} and ${b.name}. ${messages.join(". ")}. ${notes.join(" ")}`;
    revealPanel();
  }

  function showCentres() {
    byId("compare-view").hidden = true;
    byId("location-view").hidden = false;
    byId("detail-title").textContent = selected.name;
    byId("detail-total").hidden = false;
    popup.setAttribute("aria-describedby", "detail-total");
    byId("detail-total").textContent = totals(selected) + (smallGroup(selected) ? " · Small group" : "");
    popup.scrollTop = 0;
  }

  function backToCentres() {
    showCentres();
    byId("compare-open").focus();
    status.textContent = `${selected.name}. ${locationCount(selected)}.`;
    revealPanel();
  }

  function filterRows() {
    const query = search.value.trim().toLowerCase().replace(/\s+/g, " ");
    const shared = query === "ui" || (query.length >= 3 && "universitas indonesia".startsWith(query));
    let visible = 0;
    for (const [code, { row }] of entries) {
      const province = provinces.get(code);
      const matches = province.name.toLowerCase().includes(query) ||
        aliases[code]?.split(" ").some(alias => alias.startsWith(query));
      row.hidden = shared ? !province.excludesSharedUi : !matches;
      if (!row.hidden) visible++;
    }
    if (selected && entries.get(selected.code).row.hidden) closePopup(false);
    byId("clear-search").hidden = !search.value;
    const results = byId("results");
    results.className = query ? "search-summary" : "sr-only";
    results.textContent = !visible ? "No provinces found. Try a different spelling or clear the search."
      : `${visible} of ${entries.size} provinces${shared ? " · Shared UI sites" : ""}${query ? " · National ranks shown" : ""}`;
    updateConnector();
  }

  for (const province of data.provinces) {
    const path = svgElement("path");
    path.id = `map-province-${province.code}`;
    path.classList.add("map-province");
    path.setAttribute("d", boundaries[province.code]);
    path.setAttribute("role", "button");
    path.setAttribute("tabindex", "-1");
    path.setAttribute("aria-controls", popup.id);
    path.addEventListener("pointerenter", event => showPreview(event, province));
    path.addEventListener("pointermove", event => showPreview(event, province));
    path.addEventListener("pointerleave", hidePreview);
    path.addEventListener("click", () => openPopup(province, path));
    path.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPopup(province, path);
      }
    });
    mapGroup.append(path);

    const row = element("li", undefined, "province-row");
    const button = element("button", undefined, "province-button");
    button.type = "button";
    button.setAttribute("aria-controls", popup.id);
    button.addEventListener("click", () => openPopup(province, button));
    const mark = element("span", undefined, "province-mark");
    const rank = element("span", undefined, "rank");
    rank.setAttribute("aria-hidden", "true");
    const name = element("span", province.name, "province-name");
    if (province.excludesSharedUi) name.append(element("span", "Shared UI sites shown separately", "row-scope"));
    if (smallGroup(province)) name.append(element("span", `${province.accepted} of ${province.participants} · Small group`, "row-scope"));
    const bar = element("span", undefined, "bar");
    bar.setAttribute("aria-hidden", "true");
    const fill = element("span");
    bar.append(fill);
    mark.append(rank, name, bar);
    const count = element("span", integer.format(province.accepted), "row-value");
    const rateValue = element("span", percentage.format(rate(province)), "row-value");
    const icon = element("span", "i", "info-icon");
    icon.setAttribute("aria-hidden", "true");
    button.append(mark, count, rateValue, icon);
    row.append(button);
    entries.set(province.code, { row, button, rank, fill, count, rateValue, mapPath: path });
  }

  function renderMetric() {
    hidePreview();
    const byRate = metric === "rate";
    const { label, value, breaks } = measures[metric];
    const sorted = [...data.provinces].sort((a, b) => value(b) - value(a) || provinceOrder.compare(a.name, b.name));
    leader = sorted[0];
    const direction = ascending ? "lowest first" : "highest first";
    const bandSizes = cividis.map(() => 0);
    byId("legend-title").textContent = label;
    byId("ranking-description").textContent = byRate
      ? `Accepted ÷ recorded participants · ${direction}`
      : `Accepted count · ${direction} · ${sorted.length} provinces`;
    byId("ranking-scale").textContent = `Bars 0–${byRate ? "100%" : integer.format(maxCount)}`;
    for (const radio of radios) radio.checked = radio.value === metric;
    for (const button of sortButtons) {
      const active = button.dataset.sort === metric;
      button.setAttribute("aria-pressed", String(active));
      button.querySelector("span").textContent = active ? (ascending ? "↑" : "↓") : "↕";
      const name = button.dataset.sort === "rate" ? "Rate" : "Accepted count";
      button.setAttribute("aria-label", active ? `${name}, ${direction}. Reverse order` : `${name}, sort highest first`);
    }
    sorted.forEach((province, index) => {
      const { button, rank, fill, count, rateValue, mapPath } = entries.get(province.code);
      const amount = value(province);
      // Only the map is classified. Bars retain a common, zero-based linear scale.
      const band = breaks.filter(threshold => amount >= threshold).length;
      bandSizes[band]++;
      mapPath.setAttribute("fill", cividis[band]);
      mapPath.classList.toggle("light-fill", band >= 3);
      fill.style.width = `${100 * amount / (byRate ? 1 : maxCount)}%`;
      rank.textContent = String(index + 1);
      count.classList.toggle("emphasis", !byRate);
      rateValue.classList.toggle("emphasis", byRate);
      const description = `Show test centres in ${province.name}. National rank ${index + 1} by ${label.toLowerCase()}. ` +
        `${integer.format(province.accepted)} accepted. ${percentage.format(rate(province))} acceptance rate.${qualifier(province)}`;
      button.setAttribute("aria-label", description);
      mapPath.setAttribute("aria-label", description);
    });

    // Reversing the display order never renumbers the national ranks.
    const currentFocus = popup.contains(document.activeElement) && document.activeElement;
    for (const p of ascending ? sorted.reverse() : sorted) ranking.append(entries.get(p.code).row);
    if (currentFocus) currentFocus.focus({ preventScroll: true });
    byId("legend-items").replaceChildren(...cividis.map((colour, index) => {
      const item = element("li");
      const swatch = element("span", "", "swatch");
      swatch.style.backgroundColor = colour;
      item.append(swatch, element("span", bandLabel(index, metric)), element("strong", String(bandSizes[index])),
        element("span", bandSizes[index] === 1 ? " province" : " provinces", "sr-only"));
      return item;
    }).reverse());
    renderSelection();
    updateConnector();
  }

  function sortRanking(nextMetric, reverse = false) {
    ascending = reverse && nextMetric === metric ? !ascending : false;
    metric = nextMetric;
    renderMetric();
    status.textContent = `Ranked by ${measures[metric].label.toLowerCase()}, ${ascending ? "lowest" : "highest"} first. ` +
      `${leader.name} leads nationally with ${metricValue(leader)}. ${byId("results").textContent}.`;
  }

  byId("national-participants").textContent = integer.format(data.national.participants);
  byId("national-accepted").textContent = integer.format(data.national.accepted);
  byId("national-rate").textContent = percentage.format(rate(data.national));
  byId("shared-ui").textContent = `${integer.format(data.sharedUi.participants)} recorded participants and ${integer.format(data.sharedUi.accepted)} accepted`;
  byId("inferred-coverage").textContent = `${data.inferredLocations} sub-centre assignments follow the published location order.`;
  byId("shared-values").textContent = totals(data.sharedUi);
  byId("detail-close").addEventListener("click", () => closePopup());
  byId("compare-open").addEventListener("click", openCompare);
  byId("compare-back").addEventListener("click", backToCentres);
  compareSelect.addEventListener("change", showComparison);
  byId("jump-map").addEventListener("click", () => {
    const path = entries.get(selected.code).mapPath;
    path.focus({ preventScroll: true });
    viewport.scrollIntoView({ block: "center" });
    status.textContent = `${selected.name} highlighted on the map. ${totals(selected)}.`;
  });
  byId("jump-details").addEventListener("click", focusPanel);
  search.addEventListener("input", () => {
    filterRows();
    status.textContent = byId("results").textContent;
  });
  byId("clear-search").addEventListener("click", () => {
    search.value = "";
    filterRows();
    search.focus();
    status.textContent = "Search cleared. All provinces shown.";
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (event.target === search && search.value) {
      event.preventDefault();
      byId("clear-search").click();
    } else if (!preview.hidden) {
      hidePreview();
    } else if (selected) {
      event.preventDefault();
      if (!byId("compare-view").hidden) backToCentres();
      else closePopup();
    }
  });
  for (const radio of radios) radio.addEventListener("change", () => sortRanking(radio.value));
  for (const button of sortButtons) button.addEventListener("click", () => sortRanking(button.dataset.sort, true));
  desktop.addEventListener("change", placePopup);
  window.addEventListener("scroll", updateConnector, { passive: true });
  window.addEventListener("resize", hidePreview);
  const layoutObserver = new ResizeObserver(() => {
    if (!selected) return;
    positionPin();
    if (!byId("location-view").hidden) centreScroll.tabIndex = centreScroll.scrollHeight > centreScroll.clientHeight ? 0 : -1;
    updateConnector();
  });
  layoutObserver.observe(viewport);
  layoutObserver.observe(popup);
  document.querySelector('a[href="#data-notes"]').addEventListener("click", () => { byId("data-notes").open = true; });
  renderMetric();
  filterRows();
  byId("dashboard").hidden = false;
}

const data = globalThis.UTBK_2024;
const boundaries = globalThis.UTBK_PROVINCE_PATHS;
if (data && boundaries && data.provinces.every(({ code }) => boundaries[code])) {
  initialize(data, boundaries);
} else {
  byId("data-error").hidden = false;
}
