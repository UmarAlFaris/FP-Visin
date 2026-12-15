"use strict";

let language = "id";
try {
  if (localStorage.getItem("utbk-language") === "en") language = "en";
} catch { /* Storage can be disabled for local files. */ }

const tr = (id, en) => language === "id" ? id : en;
let integer, percentage, gapNumber;

// Keep the English source strings for repeated switches without reloading the page.
const translations = [];
for (const [key, attribute] of [["id", null], ["id-label", "aria-label"], ["id-placeholder", "placeholder"]]) {
  for (const node of document.querySelectorAll(`[data-${key}]`)) {
    const id = node.getAttribute("data-" + key);
    const en = attribute ? node.getAttribute(attribute) : node.textContent;
    translations.push(() => {
      if (attribute) node.setAttribute(attribute, tr(id, en));
      else node.textContent = tr(id, en);
    });
  }
}

function setLanguage(next) {
  language = next;
  document.documentElement.lang = language;
  document.querySelector('meta[name="description"]').content = tr(
    "Jelajahi jumlah dan persentase peserta yang diterima serta hasil per lokasi ujian UTBK 2024.",
    "Explore UTBK 2024 acceptance counts and rates by test location.");
  integer = new Intl.NumberFormat(language);
  const twoDecimals = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  percentage = new Intl.NumberFormat(language, { ...twoDecimals, style: "percent" });
  gapNumber = new Intl.NumberFormat(language, twoDecimals);
  for (const update of translations) update();
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === language));
  }
}

setLanguage(language);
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

function indonesian(text, className) {
  const span = element("span", text, className);
  span.lang = "id";
  return span;
}

// Keep the printed abbreviation while exposing its expansion in the reading order.
function localName(text, className, expanded = text) {
  const visible = indonesian(text, className);
  if (expanded === text) return [visible];
  visible.setAttribute("aria-hidden", "true");
  return [visible, indonesian(expanded, "sr-only")];
}

const institutionNames = {
  UI: "Universitas Indonesia", USU: "Universitas Sumatera Utara",
  UNP: "Universitas Negeri Padang", UBB: "Universitas Bangka Belitung",
  UMRAH: "Universitas Maritim Raja Ali Haji", UPN: "Universitas Pembangunan Nasional",
  UPI: "Universitas Pendidikan Indonesia", UNSIKA: "Universitas Singaperbangsa Karawang",
  UNTIRTA: "Universitas Sultan Ageng Tirtayasa", UNTAN: "Universitas Tanjungpura",
  UNSRAT: "Universitas Sam Ratulangi", UNPATTI: "Universitas Pattimura",
  UNCEN: "Universitas Cenderawasih", UNIPA: "Universitas Papua"
};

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
  21: "kepri", 31: "jakarta dki dkj", 32: "jabar", 33: "jateng", 34: "diy jogja yogya jogjakarta", 35: "jatim",
  52: "ntb", 53: "ntt", 61: "kalbar", 62: "kalteng", 63: "kalsel", 64: "kaltim", 65: "kaltara",
  71: "sulut", 72: "sulteng", 73: "sulsel", 74: "sultra", 76: "sulbar", 82: "malut",
  92: "pabar", 93: "pasel", 94: "pateng", 95: "papeg", 96: "pbd"
};
const measures = {
  accepted: {
    get label() { return tr("Jumlah diterima", "Accepted count"); }, value: p => p.accepted, format: n => integer.format(n),
    breaks: [1000, 2500, 5000, 10000, 20000]
  },
  rate: {
    get label() { return tr("Persentase diterima", "Acceptance rate"); }, value: rate, format: n => percentage.format(n),
    breaks: [.25, .30, .35, .40, .50]
  }
};
const smallGroup = p => p.participants < 100;
const groupLabel = () => tr("Kelompok kecil", "Small group");
const locationCount = p => `${p.locations.length} ` + tr("lokasi ujian", p.locations.length === 1 ? "test location" : "test locations");
function totals(p) {
  const accepted = integer.format(p.accepted);
  const total = integer.format(p.participants);
  return tr(`${accepted} diterima dari ${total} peserta tercatat`,
    `${accepted} accepted out of ${total} recorded participants`) + ` (${percentage.format(rate(p))})`;
}
function inferenceNote(p) {
  const inferred = p.locations.reduce((n, site) => n + (site.inferred ? site.participants : 0), 0);
  if (!inferred) return "";
  const count = integer.format(inferred);
  const total = integer.format(p.participants);
  const share = percentage.format(inferred / p.participants);
  return tr(
    `Untuk ${count} dari ${total} peserta (${share}), provinsi diperkirakan berdasarkan urutan lokasi ujian yang diterbitkan.`,
    `For ${count} of ${total} participants (${share}), the province was inferred from the published order of test locations.`);
}

function qualifier(p) {
  if (p.excludesSharedUi) return tr(" Tidak termasuk lokasi gabungan Universitas Indonesia.", " Excludes shared Universitas Indonesia sites.");
  if (smallGroup(p)) return tr(` Kelompok kecil, hanya ${p.participants} peserta tercatat.`, ` Small group of ${p.participants} recorded participants.`);
  return "";
}

const normalized = value => value.trim().toLowerCase().replace(/\s+/g, " ");
const alternateNames = {
  11: ["daerah istimewa aceh", "nanggroe aceh darussalam"],
  31: ["daerah khusus jakarta", "dki jakarta", "dkj jakarta", "daerah khusus ibu kota jakarta"],
  34: ["di yogyakarta"]
};
function matchesProvince(province, query) {
  return province.name.toLowerCase().includes(query) ||
    alternateNames[province.code]?.some(name => name.startsWith(query)) ||
    aliases[province.code]?.split(" ").some(alias => alias.startsWith(query));
}

function bandLabel(index, metric) {
  const { breaks, format } = measures[metric];
  if (index === 0) return tr("Di bawah ", "Below ") + formatBoundary(breaks[0]);
  const start = formatBoundary(breaks[index - 1]);
  if (index === breaks.length) return start + tr(" ke atas", " and above");
  return metric === "rate" ? start + tr(" hingga < ", " to under ") + formatBoundary(breaks[index]) : `${start}–${format(breaks[index] - 1)}`;

  function formatBoundary(value) {
    return metric === "rate" ? Math.round(value * 100) + "%" : format(value);
  }
}

function initialize(data, boundaries) {
  const maxCount = Math.ceil(Math.max(...data.provinces.map((province) => province.accepted)) / 10000) * 10000;
  const stacked = matchMedia("(max-width: 60rem)");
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
  const centreToggle = byId("centre-toggle");
  let allCentres = false;
  const status = byId("status");
  const entries = new Map();
  const provinces = new Map(data.provinces.map(p => [p.code, p]));
  // Match full names before shorter names such as Riau. Use text nodes only.
  const localTerms = [...data.provinces.map(p => p.name), "Universitas Indonesia",
    "Depok", "Salemba", "Fakfak", "UI"].sort((a, b) => b.length - a.length);
  const terms = new RegExp("\\b(" + localTerms.map(name =>
    name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "g");

  function writeMixed(node, text) {
    const parts = text.split(terms).map((part, i) => {
      if (i % 2 === 0) return part;
      if (part !== "UI") return indonesian(part);
      const abbr = element("abbr", part);
      abbr.lang = "id";
      abbr.title = institutionNames.UI;
      abbr.style.textDecoration = "none";
      return abbr;
    });
    node.replaceChildren(...parts);
  }

  function announce(text) {
    writeMixed(status, text.replace(/\bUI\b/g, institutionNames.UI));
  }
  const search = byId("province-search");
  const compareInput = byId("compare-province");
  const compareOptions = byId("compare-options");
  const compareToggle = byId("compare-toggle");
  const ordered = [...data.provinces].sort((a, b) => provinceOrder.compare(a.name, b.name));
  let compared = null;
  let activeIndex = -1;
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

  // Use every province, before display reversal or filtering. Shared UI has no provincial allocation.
  function renderOverview(sorted) {
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const summary = byId("distribution");
    const bold = value => element("strong", value);
    const extremes = tr(
      `Dari ${sorted.length} provinsi, ${first.name} tertinggi (${metricValue(first)}) dan ${last.name} terendah (${metricValue(last)}).`,
      `Across ${sorted.length} provinces, ${first.name} leads with ${metricValue(first)} and ${last.name} is lowest with ${metricValue(last)}.`);
    const excluded = [first, last].filter(p => p.excludesSharedUi).map(p => p.name).join(", ");
    const runnerUp = sorted[1];
    const exception = metric === "rate" && runnerUp && smallGroup(runnerUp) ? tr(
      ` ${runnerUp.name} di peringkat kedua hanya memiliki ${runnerUp.accepted} peserta diterima dari ${runnerUp.participants} peserta tercatat.`,
      ` Second-ranked ${runnerUp.name} has ${runnerUp.accepted} accepted out of just ${runnerUp.participants} recorded participants.`) : "";
    writeMixed(byId("ranking-overview"), extremes + (excluded ? tr(
      ` Angka ${excluded} tidak mencakup lokasi gabungan Universitas Indonesia.`,
      ` Figures for ${excluded} exclude the shared Universitas Indonesia sites.`) : "") + exception);

    if (metric === "accepted") {
      const sum = list => list.reduce((n, p) => n + p.accepted, 0);
      const share = percentage.format(sum(sorted.slice(0, 4)) / sum(sorted));
      summary.replaceChildren(tr("Empat provinsi teratas menyumbang ", "The top four provinces account for "),
        bold(share), tr(" dari total peserta diterima yang dapat dipetakan ke provinsi.", " of acceptances assigned to provinces."));
    } else {
      const middle = Math.floor(sorted.length / 2);
      const median = (rate(sorted[middle]) + rate(sorted[Math.floor((sorted.length - 1) / 2)])) / 2;
      const high = sorted.filter(p => rate(p) >= .5).length;
      summary.replaceChildren(tr("Median persentase diterima antarprovinsi adalah ", "The median provincial acceptance rate is "),
        bold(percentage.format(median)), ". ", bold(tr(`${high} dari ${sorted.length}`, `${high} of ${sorted.length}`)),
        tr(" provinsi mencapai 50% atau lebih.", " provinces reach at least 50%."));
    }
  }

  function rankDescription(p) {
    const rank = entries.get(p.code).rank.textContent;
    const label = measures[metric].label.toLowerCase();
    return tr(`Peringkat nasional ${rank} dari ${entries.size} berdasarkan ${label}.`,
      `National rank ${rank} of ${entries.size} by ${label}.`);
  }

  // Each inset fits its own outline. Only the colour scale is shared.
  function buildInsets() {
    for (const [group, codes] of [["sumatra", ["21", "19"]], ["java", ["31", "34", "51"]], ["maluku", ["81", "82"]]]) {
      for (const code of codes) {
        const province = provinces.get(code);
        const entry = entries.get(code);
        const button = element("button", undefined, "inset");
        button.id = "inset-" + code;
        button.type = "button";
        button.setAttribute("aria-controls", popup.id);
        const svg = svgElement("svg");
        svg.setAttribute("aria-hidden", "true");
        const { x, y, width, height } = entry.mapPath.getBBox();
        const pad = Math.max(width, height) * .04;
        svg.setAttribute("viewBox", [x - pad, y - pad, width + pad * 2, height + pad * 2].join(" "));
        const shape = svgElement("path");
        shape.setAttribute("d", boundaries[code]);
        svg.append(shape);
        button.append(svg, indonesian(province.name));
        byId(group + "-insets").append(button);
        button.addEventListener("click", () => openPopup(province, button));
        button.addEventListener("pointerenter", event => showPreview(event, province));
        button.addEventListener("pointerleave", hidePreview);
        entry.inset = button;
        entry.insetShape = shape;
      }
    }
  }

  function positionPin() {
    if (!selected) return;
    const [x, y] = anchors[selected.code];
    const matrix = map.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    const rect = viewport.getBoundingClientRect();
    const left = point.x - rect.left - viewport.clientLeft;
    const top = point.y - rect.top - viewport.clientTop;
    pin.style.left = left + "px";
    pin.style.top = top + "px";
    const shift = Math.min(rect.width - left - pin.offsetWidth - 8, Math.max(8 - left, -pin.offsetWidth / 2));
    pin.style.setProperty("--shift", shift + "px");
    pin.classList.toggle("below", top < pin.offsetHeight + 24);
  }

  function hidePreview() {
    preview.hidden = true;
    previewCode = null;
    mapGroup.querySelector(".previewing")?.classList.remove("previewing");
  }

  function showPreview(event, province) {
    if (event.pointerType === "touch" || event.buttons) return;
    if (previewCode !== province.code) {
      hidePreview();
      previewCode = province.code;
      entries.get(previewCode).mapPath.classList.add("previewing");
      byId("preview-name").textContent = province.name;
      const count = element("span", integer.format(province.accepted) + tr(" diterima", " accepted"));
      const pct = element("span", tr("Persentase ", "") + percentage.format(rate(province)) + tr("", " rate"));
      const [primary, secondary] = metric === "rate" ? [pct, count] : [count, pct];
      primary.className = "preview-primary";
      byId("preview-values").replaceChildren(primary, secondary);
      byId("preview-note").textContent = qualifier(province);
      byId("preview-action").textContent = selected === province && opener === event.currentTarget
        ? tr("Klik untuk menutup detail", "Click to close details")
        : tr("Klik untuk melihat ", "Click to view ") + locationCount(province);
      preview.hidden = false;
    }
    const bounds = viewport.getBoundingClientRect();
    const fromInset = event.currentTarget.classList.contains("inset");
    const anchor = fromInset && new DOMPoint(...anchors[province.code]).matrixTransform(map.getScreenCTM());
    const x = (anchor ? anchor.x : event.clientX) - bounds.left;
    const y = (anchor ? anchor.y : event.clientY) - bounds.top;
    const width = preview.offsetWidth;
    const height = preview.offsetHeight;
    const left = x + 16 + width < bounds.width ? x + 16 : x - width - 16;
    preview.style.left = Math.max(4, Math.min(left, bounds.width - width - 4)) + "px";
    preview.style.top = Math.max(4, Math.min(y - height / 2, bounds.height - height - 4)) + "px";
  }

  function updateConnector() {
    connector.setAttribute("hidden", "");
    if (!selected || stacked.matches || opener !== entries.get(selected.code).button) return;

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
    for (const [code, { button, mapPath, inset }] of entries) {
      const expanded = String(code === selected?.code);
      button.setAttribute("aria-expanded", expanded);
      mapPath.setAttribute("aria-expanded", expanded);
      inset?.setAttribute("aria-expanded", expanded);
    }
    mapOutline.toggleAttribute("hidden", !selected);
    if (selected) {
      for (const path of outlinePaths) path.setAttribute("d", boundaries[selected.code]);
      mapOutline.querySelector(".selection-fill").setAttribute("fill", entries.get(selected.code).mapPath.getAttribute("fill"));
      mapOutline.classList.toggle("fine", !!entries.get(selected.code).inset);
    }

    pin.hidden = !selected;
    byId("jump-details").hidden = !selected;
    if (selected) {
      pin.textContent = selected.name;
      positionPin();
    }
    const { label } = measures[metric];
    const featured = selected ?? leader;
    byId("map-feature-label").textContent = selected ? tr("Dipilih · ", "Selected · ") + label
      : tr(`${label} tertinggi`, `Highest ${label.toLowerCase()}`);
    byId("map-feature-value").textContent = metricValue(featured);
    byId("map-feature-name").textContent = featured.name;

    const selection = selected ? tr(`${selected.name} dipilih.`, `${selected.name} selected.`) +
      ` ${rankDescription(selected)} ${totals(selected)}.${qualifier(selected)}` : "";
    writeMixed(byId("map-description"), [
      tr(`${label} berdasarkan provinsi lokasi ujian. Warna lebih terang menunjukkan nilai lebih tinggi.`,
        `${label} by assigned test province. Lighter colours mean higher values.`),
      byId("ranking-overview").textContent, byId("distribution").textContent, selection,
      tr("Gunakan peringkat provinsi untuk menelusuri nilai dan lokasi ujian dengan papan ketik.",
        "Use the province ranking to explore values and test locations by keyboard.")
    ].filter(Boolean).join(" "));
  }

  function fitDock() {
    // Tall content must remain reachable with ordinary page scrolling.
    const fits = popup.offsetHeight + 30 <= innerHeight;
    dock.classList.toggle("tall", !fits);
    return fits;
  }

  function revealPanel() {
    const fits = fitDock();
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
    dismissOptions();
    selected = null;
    opener = null;
    hidePreview();
    popup.hidden = true;
    placeholder.hidden = false;
    updateConnector();
    renderSelection();
    if (restore) {
      previous.focus();
      announce(tr(`Detail ${name} ditutup.`, `${name} details closed.`));
    }
  }

  function openPopup(province, trigger) {
    if (selected === province && opener === trigger) {
      closePopup();
      return;
    }
    hidePreview();
    const cleared = entries.get(province.code).row.hidden;
    if (cleared) {
      search.value = "";
      filterRows();
    }
    selected = province;
    opener = trigger;
    allCentres = false;
    compared = null;
    dismissOptions();
    renderCentres();
    placeholder.hidden = true;
    popup.hidden = false;
    updateConnector();
    renderSelection();
    focusPanel();
    announce((cleared ? tr("Pencarian dihapus. ", "Search cleared. ") : "") +
      tr(`${province.name} dipilih. `, `${province.name} selected. `) + locationCount(province) + ".");
  }

  function renderCentres() {
    const province = selected;
    const measure = measures[metric];
    const locations = [...province.locations].sort((a, b) =>
      measure.value(b) - measure.value(a) || provinceOrder.compare(a.name, b.name));
    byId("compare-view").hidden = true;
    byId("location-view").hidden = false;
    byId("detail-title").lang = "id";
    byId("detail-title").textContent = province.name;
    byId("detail-total").hidden = false;
    byId("detail-rank").hidden = false;
    byId("detail-rank").textContent = rankDescription(province);
    const note = byId("detail-inference");
    note.textContent = inferenceNote(province);
    note.hidden = !note.textContent;
    popup.setAttribute("aria-describedby", ["detail-rank", "detail-total",
      province.excludesSharedUi && "shared-card", !note.hidden && note.id].filter(Boolean).join(" "));
    byId("detail-total").textContent = totals(province) + (smallGroup(province) ? " · " + groupLabel() : "") + ".";
    byId("shared-card").hidden = !province.excludesSharedUi;
    byId("detail-order").textContent = locationCount(province) + " · " + measure.label + tr(" tertinggi dahulu", ", highest first");
    const rows = locations.map((location) => {
      const item = element("li");
      const name = element("span");
      const fullName = location.name.replace(/^[A-Z]+\b/, key => institutionNames[key] ?? key);
      const locality = element("span", undefined, "centre-locality");
      const fullLocality = location.locality.replace(/\bKab\./g, "Kabupaten").replace(/\bProv\./g, "Provinsi");
      locality.append(...localName(location.locality, null, fullLocality));
      if (location.inferred) locality.append(tr(" · Provinsi diperkirakan", " · Inferred province"));
      name.append(...localName(location.name, "centre-name", fullName), locality);
      const counts = element("span", undefined, "centre-counts");
      const accepted = integer.format(location.accepted);
      const total = integer.format(location.participants);
      if (smallGroup(location)) name.append(element("span", groupLabel(), "small-location"));
      if (metric === "rate") {
        counts.append(element("strong", percentage.format(rate(location))),
          element("span", ". ", "sr-only"));
        const fraction = element("span", accepted, "centre-base");
        fraction.append(element("span", tr(" diterima", " accepted"), "sr-only"), tr(" dari ", " of ") + total);
        counts.append(fraction);
      } else {
        counts.append(element("strong", accepted), element("span", tr(" diterima", " accepted"), "sr-only"),
          tr(" dari ", " of ") + total);
      }
      counts.append(element("span", tr(" peserta tercatat", " recorded participants"), "sr-only"));
      item.append(name, counts);
      return item;
    });
    byId("centre-list").replaceChildren(...rows);
    updateExpansion();
  }

  function updateExpansion() {
    const items = byId("centre-list").children;
    for (let i = 3; i < items.length; i++) items[i].hidden = !allCentres;
    centreToggle.hidden = items.length <= 3;
    centreToggle.setAttribute("aria-expanded", String(allCentres));
    centreToggle.textContent = allCentres ? tr("Tampilkan lebih sedikit", "Show less")
      : tr("Tampilkan semua ", "Show all ") + locationCount(selected);
  }

  centreToggle.addEventListener("click", () => {
    allCentres = !allCentres;
    updateExpansion();
    fitDock();
    if (allCentres) {
      const firstNew = byId("centre-list").children[3];
      firstNew.tabIndex = -1;
      firstNew.focus({ preventScroll: true });
      firstNew.scrollIntoView({ block: "nearest" });
      status.textContent = locationCount(selected) + tr(" ditampilkan.", " shown.");
    } else {
      centreToggle.focus({ preventScroll: true });
      revealPanel();
      status.textContent = tr("Tiga lokasi pertama ditampilkan.", "First three locations shown.");
    }
    updateConnector();
  });

  function labelComparison() {
    byId("detail-title").removeAttribute("lang");
    byId("detail-title").textContent = tr("Bandingkan provinsi", "Compare provinces");
    writeMixed(byId("compare-label"), tr(`Bandingkan ${selected.name} dengan`, `Compare ${selected.name} with`));
  }

  function openCompare() {
    byId("location-view").hidden = true;
    byId("compare-view").hidden = false;
    byId("comparison").hidden = true;
    byId("detail-total").hidden = true;
    byId("detail-rank").hidden = true;
    popup.removeAttribute("aria-describedby");
    labelComparison();
    compared = null;
    compareInput.value = "";
    compareInput.focus({ preventScroll: true });
    showOptions();
    revealPanel();
  }

  function activateOption(index) {
    compareOptions.children[activeIndex]?.setAttribute("aria-selected", "false");
    activeIndex = index;
    const option = compareOptions.children[index];
    if (!option) {
      compareInput.removeAttribute("aria-activedescendant");
      return;
    }
    option.setAttribute("aria-selected", "true");
    compareInput.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  }

  function setOptionsOpen(open) {
    compareInput.setAttribute("aria-expanded", String(open));
    compareToggle.setAttribute("aria-expanded", String(open));
    compareToggle.setAttribute("aria-label", open ? tr("Tutup pilihan", "Hide options") : tr("Tampilkan pilihan", "Show options"));
    compareOptions.hidden = !open;
    byId("compare-empty").hidden = !open || compareOptions.childElementCount > 0;
    byId("comparison").hidden = open || !compared;
    updateConnector();
  }

  function showOptions(query = "") {
    const matches = ordered.filter(p => p !== selected && matchesProvince(p, query));
    // Typing "Riau" and pressing Enter should select Riau before Kepulauan Riau.
    const exact = matches.findIndex(p => normalized(p.name) === query);
    if (exact > 0) matches.unshift(...matches.splice(exact, 1));
    activateOption(-1);
    compareOptions.replaceChildren(...matches.map(p => {
      const item = element("li", p.name);
      item.lang = "id";
      item.id = "option-" + p.code;
      item.dataset.code = p.code;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", "false");
      return item;
    }));
    setOptionsOpen(true);
    compareOptions.scrollTop = 0;
    if (query && matches.length) activateOption(0);
    status.textContent = matches.length
      ? tr(`${matches.length} pilihan provinsi.`, `${matches.length} province options.`)
      : byId("compare-empty").textContent;
  }

  function dismissOptions() {
    activateOption(-1);
    compareInput.value = compared?.name ?? "";
    setOptionsOpen(false);
  }

  function cancelOptions() {
    dismissOptions();
    announce(compared
      ? tr(`Kembali ke perbandingan ${selected.name} dan ${compared.name}.`,
        `Restored comparison of ${selected.name} and ${compared.name}.`)
      : tr("Pilihan ditutup. Belum ada provinsi pembanding.", "Options closed. No comparison province selected."));
  }

  function chooseOption(option) {
    if (!option) return;
    compared = provinces.get(option.dataset.code);
    dismissOptions();
    compareInput.focus({ preventScroll: true });
    compareInput.select();
    showComparison();
    revealPanel();
  }

  compareInput.addEventListener("input", () => showOptions(normalized(compareInput.value)));
  compareInput.addEventListener("click", () => {
    if (compareOptions.hidden) {
      compareInput.select();
      showOptions();
    }
  });
  compareToggle.addEventListener("mousedown", event => event.preventDefault());
  compareToggle.addEventListener("click", () => {
    compareInput.focus();
    if (compareOptions.hidden) {
      compareInput.select();
      showOptions();
    } else cancelOptions();
  });
  compareOptions.addEventListener("mousedown", event => event.preventDefault());
  compareOptions.addEventListener("click", event => chooseOption(event.target.closest('[role="option"]')));
  compareInput.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "Tab" && !compareOptions.hidden) cancelOptions();
    if (event.key === "Escape" && !compareOptions.hidden) {
      event.preventDefault();
      event.stopPropagation();
      cancelOptions();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (compareOptions.hidden) showOptions();
      const count = compareOptions.childElementCount;
      if (!count) return;
      const down = event.key === "ArrowDown";
      const index = activeIndex < 0 ? (down ? 0 : count - 1) : (activeIndex + (down ? 1 : -1) + count) % count;
      activateOption(index);
    } else if (event.key === "Enter" && !compareOptions.hidden) {
      event.preventDefault();
      chooseOption(compareOptions.children[activeIndex]);
    }
  });
  // Wait for the click to land. Collapsing on blur moves the Back button before mouseup.
  document.addEventListener("click", event => {
    if (!compareOptions.hidden && !event.target.closest(".picker, .languages")) cancelOptions();
  }, true);

  function showComparison() {
    const a = selected;
    const b = compared;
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
      const row = element("tr");
      const th = element("th", title);
      th.scope = "row";
      row.append(th, element("td", format(left)), element("td", format(right)));
      table.append(row);
      const delta = Math.abs(left - right);
      const item = element("li");
      if (delta) {
        item.append(indonesian(left > right ? a.name : b.name), " · ", element("strong", gapLabel(delta)));
      } else {
        item.textContent = tr(`${title} sama`, `Same ${title.toLowerCase()}`);
      }
      gaps.append(item);
      messages.push(item.textContent.replace(" · ", tr(" memiliki ", " has ")));
    }
    addMeasure(measures.accepted.label, p => p.accepted, measures.accepted.format,
      n => integer.format(n) + tr(" peserta lebih banyak diterima", " more accepted"));
    addMeasure(tr("Jumlah peserta", "Participant count"), p => p.participants, measures.accepted.format,
      n => integer.format(n) + tr(" peserta lebih banyak", " more participants"));
    addMeasure(measures.rate.label, rate, measures.rate.format,
      n => (n < .0001 ? tr("kurang dari 0,01", "under 0.01") : gapNumber.format(n * 100)) +
        tr(" poin persentase lebih tinggi", " percentage points higher"));
    const notes = [];
    if (a.excludesSharedUi || b.excludesSharedUi) notes.push(tr(
      "Angka provinsi tidak mencakup lokasi gabungan Universitas Indonesia di Depok dan Salemba.",
      "Provincial figures exclude the shared Universitas Indonesia sites in Depok and Salemba."));
    for (const p of [a, b].filter(smallGroup)) notes.push(tr(
      `${p.name} hanya memiliki ${p.participants} peserta tercatat.`, `${p.name} has only ${p.participants} recorded participants.`));
    for (const p of [a, b]) {
      const note = inferenceNote(p);
      if (note) notes.push(`${p.name} · ${note}`);
    }
    byId("compare-note").hidden = !notes.length;
    byId("compare-note").replaceChildren(...notes.map(note => {
      const paragraph = element("p");
      writeMixed(paragraph, note);
      return paragraph;
    }));
    byId("comparison").hidden = !compareOptions.hidden;
    announce(a.name + tr(" dan ", " and ") + `${b.name}. ${messages.join(". ")}.` +
      (notes.length ? tr(" Lihat catatan perbandingan.", " See comparison notes.") : ""));
  }

  function backToCentres() {
    dismissOptions();
    renderCentres();
    byId("compare-open").focus();
    announce(`${selected.name}. ${locationCount(selected)}.`);
    revealPanel();
  }

  function filterRows() {
    const query = normalized(search.value);
    const shared = query === "ui" || (query.length >= 3 && "universitas indonesia".startsWith(query));
    let visible = 0;
    for (const [code, { row }] of entries) {
      const province = provinces.get(code);
      const matches = matchesProvince(province, query);
      row.hidden = shared ? !province.excludesSharedUi : !matches;
      if (!row.hidden) visible++;
    }
    if (selected && entries.get(selected.code).row.hidden) closePopup(false);
    byId("clear-search").hidden = !search.value;
    const results = byId("results");
    results.className = query ? "search-summary" : "sr-only";
    writeMixed(results, !visible ? tr("Provinsi tidak ditemukan. Coba ejaan lain atau hapus pencarian.", "No provinces found. Try a different spelling or clear the search.")
      : tr(`${visible} dari ${entries.size} provinsi`, `${visible} of ${entries.size} provinces`) +
        (shared ? tr(" · Lokasi gabungan UI", " · Shared UI sites") : "") +
        (query ? tr(" · Peringkat nasional", " · National ranks shown") : ""));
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
    const name = element("span", undefined, "province-name");
    name.append(indonesian(province.name));
    const scope = element("span", "", "row-scope");
    if (province.excludesSharedUi || smallGroup(province)) name.append(scope);
    const bar = element("span", undefined, "bar");
    bar.setAttribute("aria-hidden", "true");
    const fill = element("span");
    bar.append(fill);
    mark.append(rank, name, bar);
    const count = element("span", "", "row-value");
    const rateValue = element("span", "", "row-value");
    const icon = element("span", "i", "info-icon");
    icon.setAttribute("aria-hidden", "true");
    button.append(mark, count, rateValue, icon);
    const details = element("span");
    details.id = "province-description-" + province.code;
    details.hidden = true;
    row.append(button, details);
    entries.set(province.code, { row, button, rank, fill, count, rateValue, mapPath: path, scope, details });
  }

  function renderMetric() {
    hidePreview();
    const byRate = metric === "rate";
    const { label, value, breaks } = measures[metric];
    const sorted = [...data.provinces].sort((a, b) => value(b) - value(a) || provinceOrder.compare(a.name, b.name));
    leader = sorted[0];
    renderOverview(sorted);
    const direction = ascending ? tr("terendah dahulu", "lowest first") : tr("tertinggi dahulu", "highest first");
    const bandSizes = cividis.map(() => 0);
    byId("legend-title").textContent = label;
    byId("ranking-description").textContent = byRate
      ? tr("Diterima ÷ peserta tercatat", "Accepted ÷ recorded participants") + " · " + direction
      : `${label} · ${direction} · ${sorted.length} ` + tr("provinsi", "provinces");
    byId("ranking-scale").textContent = tr("Batang", "Bars") + ` 0–${byRate ? "100%" : integer.format(maxCount)}`;
    for (const radio of radios) radio.checked = radio.value === metric;
    for (const button of sortButtons) {
      const active = button.dataset.sort === metric;
      button.setAttribute("aria-pressed", String(active));
      button.querySelector("span").textContent = active ? (ascending ? "↑" : "↓") : "↕";
      const name = button.dataset.sort === "rate" ? tr("Persen diterima", "Rate") : measures.accepted.label;
      button.setAttribute("aria-label", active ? `${name}, ${direction}. ` + tr("Balik urutan", "Reverse order")
        : name + tr(", urutkan dari tertinggi", ", sort highest first"));
    }
    sorted.forEach((province, index) => {
      const { button, rank, fill, count, rateValue, mapPath, inset, insetShape, scope, details } = entries.get(province.code);
      for (const part of [count, rateValue, scope, details]) part.lang = language;
      count.textContent = integer.format(province.accepted);
      rateValue.textContent = percentage.format(rate(province));
      if (province.excludesSharedUi) writeMixed(scope, tr("Lokasi gabungan UI ditampilkan terpisah", "Shared UI sites shown separately"));
      if (smallGroup(province)) scope.textContent = province.accepted + tr(" dari ", " of ") + province.participants + " · " + groupLabel();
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
      // Accessible names are flat. Give the name its own language and keep
      // the instructions and values in a separate, translated description.
      writeMixed(details, tr(
        `Lihat lokasi ujian. ${rankDescription(province)} ` +
        `${count.textContent} diterima. Persentase diterima ${rateValue.textContent}.`,
        `Show test locations. ${rankDescription(province)} ` +
        `${count.textContent} accepted. ${rateValue.textContent} acceptance rate.`) + qualifier(province));
      for (const control of [button, mapPath, inset]) {
        if (!control) continue;
        control.setAttribute("lang", "id");
        control.setAttribute("aria-label", province.name);
        control.setAttribute("aria-describedby", details.id);
      }
      if (inset) insetShape.setAttribute("fill", cividis[band]);
    });

    // Reversing the display order never renumbers the national ranks.
    for (const p of ascending ? sorted.reverse() : sorted) ranking.append(entries.get(p.code).row);
    byId("legend-items").replaceChildren(...cividis.map((colour, index) => {
      const item = element("li");
      const swatch = element("span", "", "swatch");
      swatch.style.backgroundColor = colour;
      item.append(swatch, element("span", bandLabel(index, metric)), element("strong", String(bandSizes[index])),
        element("span", tr(" provinsi", bandSizes[index] === 1 ? " province" : " provinces"), "sr-only"));
      return item;
    }).reverse());
    renderSelection();
    updateConnector();
  }

  function sortRanking(nextMetric, reverse = false) {
    ascending = reverse && nextMetric === metric ? !ascending : false;
    metric = nextMetric;
    renderMetric();
    if (selected && byId("compare-view").hidden) renderCentres();
    const label = measures[metric].label.toLowerCase();
    announce(tr(
      `Diurutkan menurut ${label}, ${ascending ? "terendah" : "tertinggi"} dahulu. ${leader.name} tertinggi secara nasional dengan ${metricValue(leader)}. `,
      `Ranked by ${label}, ${ascending ? "lowest" : "highest"} first. ${leader.name} leads nationally with ${metricValue(leader)}. `
    ) + byId("results").textContent.replace(/\.$/, "") + "." +
      (selected && byId("compare-view").hidden ? " " + byId("detail-order").textContent + "." : ""));
  }

  function renderLanguage() {
    // setLanguage restores the translated text before we mark its Indonesian parts.
    for (const node of document.querySelectorAll("[data-mixed], .mapping-links a")) {
      writeMixed(node, node.textContent);
    }
    byId("national-participants").textContent = integer.format(data.national.participants);
    byId("national-accepted").textContent = integer.format(data.national.accepted);
    byId("national-rate").textContent = percentage.format(rate(data.national));
    const participants = integer.format(data.sharedUi.participants);
    const accepted = integer.format(data.sharedUi.accepted);
    writeMixed(byId("ui-method"), tr(
      `Total nasional menghitung kelompok gabungan Universitas Indonesia satu kali (${participants} peserta tercatat, ${accepted} diterima). ` +
      "Depok dan Salemba memakai satu kode sehingga data ini dikecualikan dari total, peringkat, dan perbandingan provinsi. Persentase dari kelompok di bawah 100 peserta diberi tanda.",
      `National totals include the shared Universitas Indonesia group of ${participants} recorded participants and ${accepted} accepted once. ` +
      "Depok and Salemba share a code, so provincial totals, rankings and comparisons exclude these records. We flag rates based on fewer than 100 participants."));
    byId("inferred-coverage").textContent = tr(
      `Untuk ${data.inferredLocations} subpusat, provinsi diperkirakan berdasarkan urutan lokasi dalam daftar.`,
      `For ${data.inferredLocations} sub-centres, we inferred the province from the order of published locations.`);
    byId("shared-values").textContent = totals(data.sharedUi);
    filterRows();
    renderMetric();
    if (!selected) return;
    if (byId("compare-view").hidden) renderCentres();
    else {
      labelComparison();
      if (compared) showComparison();
      if (!compareOptions.hidden) setOptionsOpen(true);
    }
  }

  for (const button of document.querySelectorAll("[data-lang]")) {
    button.addEventListener("click", () => {
      setLanguage(button.dataset.lang);
      try { localStorage.setItem("utbk-language", language); } catch { /* Session only. */ }
      renderLanguage();
      status.textContent = tr("Bahasa Indonesia dipilih.", "English selected.");
    });
  }

  byId("detail-close").addEventListener("click", () => closePopup());
  byId("compare-open").addEventListener("click", openCompare);
  byId("compare-back").addEventListener("click", backToCentres);
  byId("jump-map").addEventListener("click", () => {
    const path = entries.get(selected.code).mapPath;
    path.focus({ preventScroll: true });
    viewport.scrollIntoView({ block: "center" });
    announce(selected.name + tr(" disorot di peta. ", " highlighted on the map. ") + totals(selected) + ".");
  });
  byId("jump-details").addEventListener("click", focusPanel);
  search.addEventListener("input", () => {
    filterRows();
    announce(byId("results").textContent);
  });
  byId("clear-search").addEventListener("click", () => {
    search.value = "";
    filterRows();
    search.focus();
    status.textContent = tr("Pencarian dihapus. Semua provinsi ditampilkan.", "Search cleared. All provinces shown.");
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
  window.addEventListener("scroll", updateConnector, { passive: true });
  window.addEventListener("resize", () => {
    hidePreview();
    fitDock();
  });
  const layoutObserver = new ResizeObserver(() => {
    if (!selected) return;
    fitDock();
    positionPin();
    updateConnector();
  });
  layoutObserver.observe(viewport);
  layoutObserver.observe(popup);
  document.querySelector('a[href="#data-notes"]').addEventListener("click", () => { byId("data-notes").open = true; });
  byId("dashboard").hidden = false;
  buildInsets();
  renderLanguage();
}

const data = globalThis.UTBK_2024;
const boundaries = globalThis.UTBK_PROVINCE_PATHS;
if (data && boundaries && data.provinces.every(({ code }) => boundaries[code])) {
  // The aggregate retains its source labels. Expand the two abbreviated names for display.
  const fullNames = { 31: "Daerah Khusus Ibukota Jakarta", 34: "Daerah Istimewa Yogyakarta" };
  initialize({ ...data, provinces: data.provinces.map(p => ({ ...p, name: fullNames[p.code] ?? p.name })) }, boundaries);
} else {
  byId("data-error").hidden = false;
}
