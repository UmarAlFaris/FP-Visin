"use strict";

const integer = new Intl.NumberFormat("en");
const percentage = new Intl.NumberFormat("en", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const provinceOrder = new Intl.Collator("id");
const cividis = ["#00224e", "#243f6c", "#575d6d", "#7d7c78", "#a59c74", "#cdbf6a", "#fee838"];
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

function mapColour(fraction) {
  const step = Math.min(1, Math.max(0, fraction)) * (cividis.length - 1);
  const index = Math.min(Math.floor(step), cividis.length - 2);
  const channels = [1, 3, 5].map((position) => {
    const first = Number.parseInt(cividis[index].slice(position, position + 2), 16);
    const last = Number.parseInt(cividis[index + 1].slice(position, position + 2), 16);
    return Math.round(first + (last - first) * (step - index));
  });
  return `rgb(${channels.join(", ")})`;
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
  let metric = "accepted";
  let leader;
  let selected = null;
  let opener = null;

  function metricValue(province) {
    return metric === "rate" ? percentage.format(rate(province)) : integer.format(province.accepted);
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

    const featured = selected ?? leader;
    byId("map-feature-label").textContent = selected
      ? `Selected province · ${metric === "rate" ? "Acceptance rate" : "Accepted count"}`
      : `Highest ${metric === "rate" ? "acceptance rate" : "accepted count"}`;
    byId("map-feature-value").textContent = metricValue(featured);
    byId("map-feature-name").textContent = featured.name;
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

  function closePopup() {
    if (!selected) return;
    const previous = opener;
    const name = selected.name;
    selected = null;
    opener = null;
    popup.hidden = true;
    placeholder.hidden = false;
    placePopup();
    renderSelection();
    status.textContent = `${name} test centre details closed.`;
    previous.focus();
  }

  function openPopup(province, trigger) {
    if (selected === province && opener === trigger) {
      closePopup();
      return;
    }
    selected = province;
    opener = trigger;
    const locations = province.locations;
    const total = `${integer.format(province.accepted)} accepted out of ${integer.format(province.participants)} recorded participants`;
    const noun = locations.length === 1 ? "test location" : "test locations";
    byId("detail-title").textContent = `Test centres in ${province.name}`;
    byId("detail-total").textContent = `${total} · ${percentage.format(rate(province))}`;
    byId("detail-scope").hidden = !province.excludesSharedUi;
    byId("detail-order").textContent = `${locations.length} ${noun}, ranked by accepted count${locations.length > 3 ? " · Scroll for all" : ""}`;
    centreScroll.tabIndex = locations.length > 3 ? 0 : -1;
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
    status.textContent = `${province.name}. ${locations.length} ${noun}.`;
    popup.focus({ preventScroll: true });
    popup.scrollIntoView({ block: "nearest" });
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
    const mapTitle = svgElement("title");
    path.append(mapTitle);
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
    if (province.excludesSharedUi) name.append(element("span", "Excludes shared UI sites", "row-scope"));
    const bar = element("span", undefined, "bar");
    bar.setAttribute("aria-hidden", "true");
    const fill = element("span");
    bar.append(fill);
    mark.append(rank, name, bar);
    const count = element("span", integer.format(province.accepted), "row-value");
    const rateValue = element("span", percentage.format(rate(province)), "row-value");
    const smallBase = element("span", `${integer.format(province.accepted)} of ${integer.format(province.participants)} · Small group`, "small-base");
    if (province.participants < 100) rateValue.append(smallBase);
    const icon = element("span", "i", "info-icon");
    icon.setAttribute("aria-hidden", "true");
    button.append(mark, count, rateValue, icon);
    row.append(button);
    entries.set(province.code, { row, button, rank, fill, count, rateValue, smallBase, mapPath: path, mapTitle });
  }

  function renderMetric() {
    const byRate = metric === "rate";
    const value = byRate ? rate : (province) => province.accepted;
    const sorted = [...data.provinces].sort((a, b) => value(b) - value(a) || provinceOrder.compare(a.name, b.name));
    leader = sorted[0];
    const measure = byRate ? "Acceptance rate" : "Accepted count";
    const maximum = byRate ? "100%" : integer.format(maxCount);
    byId("legend-title").textContent = measure;
    byId("legend-min").textContent = byRate ? "0%" : "0";
    byId("legend-max").textContent = maximum;
    byId("ranking-description").textContent = byRate
      ? "Ranked by rate · Accepted ÷ recorded participants"
      : `Ranked by accepted count · ${data.provinces.length} provinces`;
    byId("ranking-scale").textContent = `Bar scale ${byRate ? "0%" : "0"}–${maximum}`;

    sorted.forEach((province, index) => {
      const { row, button, rank, fill, count, rateValue, smallBase, mapPath, mapTitle } = entries.get(province.code);
      const fraction = value(province) / (byRate ? 1 : maxCount);
      const scope = province.excludesSharedUi ? " Excludes shared UI sites." : "";
      const smallGroup = byRate && province.participants < 100 ? ` Small group of ${integer.format(province.participants)} recorded participants.` : "";
      const rankDescription = `Rank ${index + 1}. ${integer.format(province.accepted)} accepted. ${percentage.format(rate(province))} acceptance rate.`;
      button.setAttribute("aria-label", `Show test centres in ${province.name}. ${rankDescription}${scope}${smallGroup}`);
      rank.textContent = String(index + 1);
      fill.style.width = `${fraction * 100}%`;
      count.classList.toggle("emphasis", !byRate);
      rateValue.classList.toggle("emphasis", byRate);
      smallBase.hidden = !byRate;
      mapPath.setAttribute("fill", mapColour(fraction));
      mapPath.setAttribute("aria-label", `Show test centres in ${province.name}. ${measure} ${metricValue(province)}.${scope}${smallGroup}`);
      mapTitle.textContent = `${province.name} · ${metricValue(province)}${byRate ? " acceptance rate" : " accepted"}${scope}`;
      ranking.append(row);
    });
    renderSelection();
    updateConnector();
  }

  document.documentElement.style.setProperty("--map-ramp", `linear-gradient(to right, ${cividis.join(", ")})`);
  byId("national-participants").textContent = integer.format(data.national.participants);
  byId("national-accepted").textContent = integer.format(data.national.accepted);
  byId("national-rate").textContent = percentage.format(rate(data.national));
  byId("shared-ui").textContent = `${integer.format(data.sharedUi.participants)} recorded participants and ${integer.format(data.sharedUi.accepted)} accepted`;
  byId("inferred-coverage").textContent = `${data.inferredLocations} sub-centre assignments follow the published location order.`;
  byId("detail-close").addEventListener("click", closePopup);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selected) {
      event.preventDefault();
      closePopup();
    }
  });
  for (const radio of document.querySelectorAll("input[name='metric']")) {
    radio.addEventListener("change", () => {
      metric = radio.value;
      renderMetric();
      status.textContent = `Ranked by ${metric === "rate" ? "acceptance rate" : "accepted count"}. ${leader.name} leads with ${metricValue(leader)}.`;
    });
  }
  desktop.addEventListener("change", placePopup);
  window.addEventListener("scroll", updateConnector, { passive: true });
  window.addEventListener("resize", updateConnector);
  document.querySelector(".masthead a").addEventListener("click", () => { byId("data-notes").open = true; });
  renderMetric();
  byId("dashboard").hidden = false;
}

const data = globalThis.UTBK_2024;
const boundaries = globalThis.UTBK_PROVINCE_PATHS;
if (data && boundaries && data.provinces.every(({ code }) => boundaries[code])) {
  initialize(data, boundaries);
} else {
  byId("data-error").hidden = false;
}
