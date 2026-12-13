/* ============================================================
   长白云 · 示意地图
   用等距圆柱投影把真实经纬度画成 SVG。海岸线是粗略简化的，
   相对位置准确，但不要当导航用。
   ============================================================ */

const MAP = { w: 262, h: 302, lon0: 165.8, lat0: -33.9, kx: 16.6, ky: 21.9, pad: 1.5 };

/* 经纬度 → 画布坐标 */
function project(lat, lon) {
  const x = (lon - MAP.lon0) * MAP.kx + MAP.pad;
  const y = (-lat + MAP.lat0) * MAP.ky + MAP.pad;
  return [x, y];
}
const toPath = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${project(p[0], p[1]).map((v) => v.toFixed(1)).join(" ")}`).join("") + "Z";

/* 标签位置：[方向, 垂直微调]，避免互相重叠 */
const LABEL = {
  auckland: ["r", 0], rotorua: ["r", -3], taupo: ["r", 9], napier: ["r", 2], wellington: ["r", 6], nelson: ["l", -4],
  christchurch: ["r", 0], tekapo: ["r", 7], aoraki: ["l", -7], queenstown: ["l", 5], wanaka: ["r", -3], dunedin: ["r", 0],
};

/* opts: {cities, spots, route, highlight, interactive, focusIsland} */
function mapSVG(opts = {}) {
  const o = { cities: true, spots: false, interactive: true, ...opts };
  const land = `<path d="${toPath(NZ_COAST.north)}" class="nz-land"/><path d="${toPath(NZ_COAST.south)}" class="nz-land"/><path d="${toPath(NZ_COAST.stewart)}" class="nz-land"/>`;

  let routeLine = "";
  if (o.route) {
    const pts = o.route.map((id) => CITY_MAP.get(id)).filter(Boolean).map((c) => project(c.lat, c.lon));
    if (pts.length > 1) routeLine = `<path d="${pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("")}" class="nz-route"/>`;
  }

  let dots = "";
  if (o.spots) {
    dots += SPOTS.map((s) => {
      const [x, y] = project(s.lat, s.lon);
      const inner = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" class="nz-spot ${o.highlight === s.id ? "hi" : ""}"/>`;
      return o.interactive ? `<a href="#spot/${s.id}" aria-label="${s.name}"><title>${s.name}</title>${inner}</a>` : inner;
    }).join("");
  }
  if (o.cities) {
    dots += CITIES.map((c) => {
      const [x, y] = project(c.lat, c.lon);
      const [side, dy] = LABEL[c.id] || ["r", 0];
      const lx = side === "l" ? x - 7 : x + 7;
      const anchor = side === "l" ? "end" : "start";
      const hi = o.highlight === c.id ? " hi" : "";
      const inner = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" class="nz-city${hi}"/>
        <text x="${lx.toFixed(1)}" y="${(y + 3 + dy).toFixed(1)}" text-anchor="${anchor}" class="nz-label${hi}">${c.name}</text>`;
      return o.interactive ? `<a href="#city/${c.id}" aria-label="${c.name}"><title>${c.name} · ${c.tag}</title>${inner}</a>` : inner;
    }).join("");
  }
  if (o.highlight && !o.cities && !o.spots) {
    const s = SPOT_MAP.get(o.highlight) || CITY_MAP.get(o.highlight);
    if (s) {
      const [x, y] = project(s.lat, s.lon);
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" class="nz-city hi"/>
        <text x="${(x + 8).toFixed(1)}" y="${(y + 3).toFixed(1)}" class="nz-label hi">${s.name}</text>`;
    }
  }

  return `<svg viewBox="0 0 ${MAP.w} ${MAP.h}" class="nzmap" role="img" aria-label="新西兰示意地图">
    ${land}${routeLine}${dots}
  </svg>`;
}

/* 单点小地图（城市 / 景点详情页用） */
function miniMapSVG(id) {
  return `<svg viewBox="0 0 ${MAP.w} ${MAP.h}" class="nzmap mini" role="img" aria-label="位置示意">
    <path d="${toPath(NZ_COAST.north)}" class="nz-land"/><path d="${toPath(NZ_COAST.south)}" class="nz-land"/><path d="${toPath(NZ_COAST.stewart)}" class="nz-land"/>
    ${(() => {
      const s = SPOT_MAP.get(id) || CITY_MAP.get(id);
      if (!s) return "";
      const [x, y] = project(s.lat, s.lon);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" class="nz-halo"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="nz-city hi"/>`;
    })()}
  </svg>`;
}
