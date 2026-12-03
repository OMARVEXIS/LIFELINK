/*
 * charts.js  (Presentation Tier - SVG charts and the coverage map)
 * Builds small animated SVG graphics from real data:
 *   donut()  - requests by status
 *   bars()   - donors by blood group
 *   map()    - cities with donors / hospitals, and alert lines from a request
 * All colours and animations come from css/style.css (no inline styles).
 */
const LLCharts = (function () {
  const E = LLUI.escape;

  // ---------- donut chart ----------
  // segments: [{ label, value, cls }]
  function donut(segments, centerLabel) {
    const total = segments.reduce(function (sum, s) { return sum + s.value; }, 0);
    let circles = '<circle class="donut-bg" cx="60" cy="60" r="44" pathLength="100"/>';
    let legend = "";
    let used = 0;
    segments.forEach(function (s) {
      legend += '<li><span class="legend-dot seg--' + s.cls + '"></span><span>' + E(s.label) + "</span><strong>" + s.value + "</strong></li>";
      if (total > 0 && s.value > 0) {
        const percent = s.value / total * 100;
        circles += '<circle class="donut-seg seg--' + s.cls + '" cx="60" cy="60" r="44" pathLength="100" stroke-dasharray="' + percent.toFixed(2) + " " + (100 - percent).toFixed(2) +
          '" stroke-dashoffset="' + (-used).toFixed(2) + '"/>';
        used += percent;
      }
    });
    return '<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 120 120" role="img" aria-label="Requests by status">' + circles + "</svg>" +
      '<div class="donut-center"><strong data-count="' + total + '">0</strong><span>' + E(centerLabel) + "</span></div></div>" +
      '<ul class="legend">' + legend + "</ul></div>";
  }

  // ---------- bar chart ----------
  // items: [{ label, value }]
  function bars(items) {
    const max = Math.max.apply(null, items.map(function (i) { return i.value; }).concat([1]));
    const width = 320;
    const slot = width / items.length;
    let svg = '<svg class="bars" viewBox="0 0 ' + width + ' 170" role="img" aria-label="Donors by blood group">' +
      '<line class="bars-axis" x1="0" y1="140" x2="' + width + '" y2="140"/>';
    items.forEach(function (item, index) {
      const height = item.value === 0 ? 3 : Math.max(8, item.value / max * 110);
      const x = index * slot + slot * 0.2;
      svg += '<rect class="bar bar--' + (index % 4) + '" x="' + x.toFixed(1) + '" y="' + (140 - height).toFixed(1) + '" width="' + (slot * 0.6).toFixed(1) + '" height="' + height.toFixed(1) + '" rx="6"/>' +
        '<text class="bar-value" x="' + (x + slot * 0.3).toFixed(1) + '" y="' + (132 - height).toFixed(1) + '" text-anchor="middle">' + item.value + "</text>" +
        '<text class="bar-label" x="' + (x + slot * 0.3).toFixed(1) + '" y="160" text-anchor="middle">' + E(item.label) + "</text>";
    });
    return svg + "</svg>";
  }

  // ---------- coverage map ----------
  const WIDTH = 520;
  const HEIGHT = 340;
  const BOUNDS = { minLat: 29.9, maxLat: 33.9, minLng: 71.2, maxLng: 74.7 };
  // Where to write each city name so close cities do not overlap.
  const LABELS = {
    "Chiniot": { dx: -14, dy: -12, anchor: "end" },
    "Faisalabad": { dx: 14, dy: 20, anchor: "start" },
    "Jhang": { dx: -14, dy: 5, anchor: "end" },
    "Lahore": { dx: -12, dy: -14, anchor: "end" },
    "Multan": { dx: 14, dy: 5, anchor: "start" },
    "Islamabad": { dx: 14, dy: 5, anchor: "start" }
  };

  function project(city) {
    const c = LLConfig.CITIES[city];
    return {
      x: (c.lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng) * (WIDTH - 120) + 60,
      y: (BOUNDS.maxLat - c.lat) / (BOUNDS.maxLat - BOUNDS.minLat) * (HEIGHT - 90) + 45
    };
  }

  /*
   * map(options)
   *   donors:    { city: count }      pulsing red circles (bigger = more donors)
   *   hospitals: { city: count }      small cross markers
   *   origin:    "Chiniot"            request city (strong ping + alert lines start here)
   *   alerted:   { city: count }      cities where donors were alerted (animated lines)
   */
  function map(options) {
    const donors = options.donors || {};
    const hospitals = options.hospitals || {};
    const alerted = options.alerted || {};
    const origin = options.origin || null;

    let svg = '<svg class="map" viewBox="0 0 ' + WIDTH + " " + HEIGHT + '" role="img" aria-label="Map of cities with donors">' +
      '<defs><pattern id="mapDots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" class="map-dot"/></pattern></defs>' +
      '<rect class="map-bg" width="' + WIDTH + '" height="' + HEIGHT + '" rx="20"/><rect width="' + WIDTH + '" height="' + HEIGHT + '" rx="20" fill="url(#mapDots)"/>';

    // alert lines first (so they are under the markers)
    if (origin) {
      const from = project(origin);
      Object.keys(alerted).forEach(function (city) {
        if (city === origin) { return; }
        const to = project(city);
        const midX = (from.x + to.x) / 2;
        const midY = Math.min(from.y, to.y) - 40;
        svg += '<path class="map-line" d="M' + from.x.toFixed(1) + " " + from.y.toFixed(1) + " Q" + midX.toFixed(1) + " " + midY.toFixed(1) + " " + to.x.toFixed(1) + " " + to.y.toFixed(1) + '"/>';
      });
    }

    Object.keys(LLConfig.CITIES).forEach(function (city) {
      const p = project(city);
      const label = LABELS[city];
      const donorCount = (donors[city] || 0) + (alerted[city] || 0);
      const radius = donorCount > 0 ? 10 + Math.min(donorCount, 6) * 2.5 : 0;
      svg += '<g class="map-city">';
      if (donorCount > 0) {
        svg += '<circle class="map-pulse" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + radius + '"/>' +
          '<circle class="map-donor" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (radius * 0.55).toFixed(1) + '"/>' +
          '<text class="map-count" x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) + '" text-anchor="middle">' + donorCount + "</text>";
      } else {
        svg += '<circle class="map-empty" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4"/>';
      }
      if (hospitals[city]) {
        svg += '<g class="map-hospital" transform="translate(' + (p.x + 10).toFixed(1) + " " + (p.y - 22).toFixed(1) + ')"><rect width="14" height="14" rx="4"/><path d="M7 3.5v7M3.5 7h7"/></g>';
      }
      if (origin === city) {
        svg += '<circle class="map-origin-ping" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="12"/><circle class="map-origin-ping map-origin-ping--2" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="12"/>' +
          '<circle class="map-origin" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="7"/>';
      }
      svg += '<text class="map-label" x="' + (p.x + label.dx).toFixed(1) + '" y="' + (p.y + label.dy).toFixed(1) + '" text-anchor="' + label.anchor + '">' + E(city) + "</text></g>";
    });
    return svg + "</svg>";
  }

  // Counts donors per city from the users list.
  function donorsByCity() {
    const result = {};
    LLStorage.where("users", function (u) { return u.role === LLConfig.ROLES.DONOR; })
      .forEach(function (u) { result[u.city] = (result[u.city] || 0) + 1; });
    return result;
  }

  function hospitalsByCity() {
    const result = {};
    LLStorage.where("hospitals", function (h) { return h.status === LLConfig.HOSPITAL_STATUS.VERIFIED; })
      .forEach(function (h) { result[h.city] = (result[h.city] || 0) + 1; });
    return result;
  }

  return { donut: donut, bars: bars, map: map, donorsByCity: donorsByCity, hospitalsByCity: hospitalsByCity };
})();
