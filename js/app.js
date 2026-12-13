/* ============================================================
   长白云 · 界面与交互
   ============================================================ */
const APP_VERSION = "1.0.1";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const main = $("#main");
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const nf = (n) => n.toLocaleString("zh-CN", { maximumFractionDigits: 0 });
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z"/></svg>',
};

/* ============ 本地数据 ============ */
const KEY = "changbaiyun.v1";
const DEFAULTS = () => ({
  settings: { theme: "system", rate: 4.3 },
  read: [], fav: [], checks: {}, visited: {},
  plan: { days: 12, people: 2, style: "mid", acts: ["milford", "hobbiton", "stars"], flight: 9000 },
});
const store = (() => {
  const d = DEFAULTS();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === "object")
      Object.keys(d).forEach((k) => {
        if (s[k] !== undefined && s[k] !== null) d[k] = k === "settings" || k === "plan" ? { ...d[k], ...s[k] } : s[k];
      });
  } catch {}
  return d;
})();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {}
};
const checkCount = (id) => Object.values(store.checks[id] || {}).filter(Boolean).length;
const allChecks = () => CHECKLISTS.reduce((a, l) => a + checkCount(l.id), 0);
const allItems = () => CHECKLISTS.reduce((a, l) => a + l.items.length, 0);
const visitedCities = () => CITIES.filter((c) => store.visited[c.id]).length;
const visitedSpots = () => SPOTS.filter((s) => store.visited[s.id]).length;

/* ============ 主题 ============ */
const mq = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const t = store.settings.theme === "system" ? (mq.matches ? "dark" : "light") : store.settings.theme;
  document.documentElement.dataset.theme = t;
  $('meta[name="theme-color"]').content = t === "dark" ? "#0b1413" : "#f1f7f5";
}
mq.addEventListener?.("change", () => store.settings.theme === "system" && applyTheme());
$("#themeBtn").addEventListener("click", () => {
  store.settings.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  save();
  applyTheme();
  if (route.name === "me") renderMe();
});
applyTheme();

let toastTimer;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

/* ============ 路由 ============ */
const route = { name: "home", arg: "", arg2: "" };
let cleanup = null;
const go = (hash) => (location.hash = hash);
function onRoute() {
  cleanup?.();
  cleanup = null;
  const [name, arg = "", arg2 = ""] = location.hash.slice(1).split("/");
  const prev = { ...route };
  route.name = name || "home";
  route.arg = decodeURIComponent(arg);
  route.arg2 = decodeURIComponent(arg2);
  const tabOf = { home: "home", guide: "guide", topic: "guide", card: "guide", places: "places", city: "places", spot: "places", route: "places", tools: "tools", tool: "tools", me: "me" };
  $$(".tab").forEach((t) => (t.dataset.view === (tabOf[route.name] || "home") ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current")));
  const R = { home: renderHome, guide: renderGuide, topic: renderTopic, card: renderCard, places: renderPlaces, city: renderCity, spot: renderSpot, route: renderRoute, tools: renderTools, tool: renderTool, me: renderMe };
  (R[route.name] || renderHome)(prev);
  if (!(route.name === "card" && prev.name === "card")) window.scrollTo({ top: 0 });
}
$$(".tab").forEach((t) => t.addEventListener("click", () => go(t.dataset.view)));
addEventListener("hashchange", onRoute);
const backBtn = (hash, text) => `<a class="back" href="#${hash}">${ICON.back}${h(text)}</a>`;

/* ============ 首页 ============ */
function renderHome() {
  const d = new Date();
  const nzOffset = isDST(d) ? 13 : 12;
  const nz = new Date(d.getTime() + (nzOffset * 60 + d.getTimezoneOffset()) * 60000);
  const card = CARDS[(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) * 7919 % CARDS.length];
  const tp = TOPIC_MAP.get(card.g);
  const mth = SEASON[d.getMonth()];
  const musts = SPOTS.filter((s) => s.must);
  main.innerHTML = `
  <section class="view">
    <div class="hello"><div class="date">${d.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long" })}</div><h1>Kia ora，去新西兰之前</h1></div>

    <div class="hero">
      <div class="hero-bg"></div>
      <div class="hero-top"><span class="lbl">新西兰速查</span><a href="#tool/facts" class="go">更多 →</a></div>
      <div class="hero-grid">
        <div><small>当地时间</small><b>${String(nz.getHours()).padStart(2, "0")}:${String(nz.getMinutes()).padStart(2, "0")}</b><i>比北京快 ${nzOffset - 8} 小时</i></div>
        <div><small>1 纽币 ≈</small><b>${store.settings.rate} 元</b><i>可在工具里改</i></div>
        <div><small>紧急电话</small><b>111</b><i>警/火/救护</i></div>
        <div><small>插座电压</small><b>I 型 230V</b><i>中国电器可用</i></div>
      </div>
    </div>

    <div class="stat3">
      <div class="st"><b>${store.read.length}/${CARDS.length}</b><span>读过的攻略</span></div>
      <div class="st"><b>${allChecks()}/${allItems()}</b><span>清单完成</span></div>
      <div class="st"><b>${visitedCities() + visitedSpots()}</b><span>去过的地方</span></div>
    </div>

    <h2 class="sec-title">从这里开始</h2>
    <div class="quick">
      ${[
        ["guide", "📖", "攻略", `${CARDS.length} 篇 · 8 个专题`],
        ["places", "🗺️", "地图", "点一下看城市"],
        ["places/route", "🧭", "经典路线", `${ROUTES.length} 条逐日行程`],
        ["tool/list", "✅", "出行清单", "签证到落地"],
        ["tool/budget", "🧮", "预算估算", "按天数和风格"],
        ["tool/fx", "💱", "汇率换算", "离线也能用"],
      ]
        .map(([hash, e, n, s]) => `<a class="qtile" href="#${hash}"><span class="e">${e}</span><b>${n}</b><span>${s}</span></a>`)
        .join("")}
    </div>

    <h2 class="sec-title">本月情况 <small>${h(mth.m)} · ${h(mth.s)}季</small></h2>
    <a class="panel monthbox" href="#tool/season">
      <div class="mrow"><span>北岛 ${h(mth.nt)}</span><span>南岛 ${h(mth.st)}</span><span class="crowd">人流 ${"●".repeat(mth.crowd)}${"○".repeat(5 - mth.crowd)}</span></div>
      <p>${h(mth.note)}</p>
    </a>

    <h2 class="sec-title">公认必去 <small>${musts.length} 个</small></h2>
    <div class="hscroll">
      ${musts.map((s) => `<a class="mustile" href="#spot/${s.id}"><span class="emo">${SPOT_TYPES.find((t) => t.id === s.type).emoji}</span><b>${h(s.name)}</b><span>${h(s.area)}</span></a>`).join("")}
    </div>

    <h2 class="sec-title">今日一课 <small>${h(tp.name)}</small></h2>
    <a class="panel daily" href="#card/${card.id}" style="--c:${tp.color}">
      <span class="emo">${tp.emoji}</span>
      <div class="info"><b>${h(card.t)}</b><span>${h(card.s)}</span><em>${h(card.key)}</em></div>
    </a>
    <p class="foot-note">内容仅供参考，签证规则与价格以官方网站为准。所有记录只存在这台设备的浏览器里。</p>
  </section>`;
}
/* 新西兰夏令时：9 月最后一个周日 – 次年 4 月第一个周日 */
function isDST(d) {
  const y = d.getUTCFullYear();
  const lastSunSep = new Date(Date.UTC(y, 8, 30));
  while (lastSunSep.getUTCDay() !== 0) lastSunSep.setUTCDate(lastSunSep.getUTCDate() - 1);
  const firstSunApr = new Date(Date.UTC(y, 3, 1));
  while (firstSunApr.getUTCDay() !== 0) firstSunApr.setUTCDate(firstSunApr.getUTCDate() + 1);
  return d >= lastSunSep || d < firstSunApr;
}

/* ============ 攻略 ============ */
function renderGuide() {
  main.innerHTML = `
  <section class="view">
    <div class="page-head"><h1>攻略</h1><p>${CARDS.length} 篇，${TOPICS.length} 个专题。第一次去的话，先看「签证与入境」和「行前与季节」。</p></div>
    <div class="topics">
      ${TOPICS.map((t) => {
        const cs = CARDS.filter((c) => c.g === t.id);
        const done = cs.filter((c) => store.read.includes(c.id)).length;
        return `<a class="topic" href="#topic/${t.id}" style="--c:${t.color}">
          <span class="emo">${t.emoji}</span><b>${h(t.name)}</b><span>${h(t.desc)}</span>
          <div class="prog"><i style="width:${(done / cs.length) * 100}%"></i></div><small>${done}/${cs.length}</small></a>`;
      }).join("")}
    </div>
    ${store.fav.filter((id) => CARDS.some((c) => c.id === id)).length ? `<h2 class="sec-title">收藏</h2><div class="clist">${store.fav.map((id) => CARDS.find((c) => c.id === id)).filter(Boolean).map(cardItem).join("")}</div>` : ""}
  </section>`;
}
function cardItem(c) {
  const tp = TOPIC_MAP.get(c.g);
  return `<a class="citem" href="#card/${c.id}" style="--c:${tp.color}"><span class="emo">${tp.emoji}</span>
    <div class="tx"><b>${h(c.t)}</b><span>${h(c.s)}</span>${store.read.includes(c.id) ? '<i class="read">已读</i>' : ""}</div></a>`;
}
function renderTopic() {
  const tp = TOPIC_MAP.get(route.arg);
  if (!tp) return go("guide");
  const cs = CARDS.filter((c) => c.g === tp.id);
  main.innerHTML = `
  <section class="view" style="--c:${tp.color}">
    ${backBtn("guide", "攻略")}
    <div class="topic-head"><span class="emo">${tp.emoji}</span><div><h1>${h(tp.name)}</h1><p>${h(tp.desc)} · ${cs.length} 篇</p></div></div>
    <div class="clist">${cs.map(cardItem).join("")}</div>
  </section>`;
}
function bodyHtml(items) {
  return items
    .map((it) => {
      if (typeof it === "string") return `<p>${h(it)}</p>`;
      if (it.h) return `<h3>${h(it.h)}</h3>`;
      if (it.ul) return `<ul>${it.ul.map((x) => `<li>${h(x)}</li>`).join("")}</ul>`;
      if (it.ol) return `<ol>${it.ol.map((x) => `<li>${h(x)}</li>`).join("")}</ol>`;
      if (it.tb)
        return `<div class="tbwrap"><table class="tb"><thead><tr>${it.tb.head.map((x) => `<th>${h(x)}</th>`).join("")}</tr></thead>
          <tbody>${it.tb.rows.map((r) => `<tr>${r.map((x) => `<td>${h(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      return "";
    })
    .join("");
}
function renderCard(prev) {
  const i = CARDS.findIndex((c) => c.id === route.arg);
  if (i < 0) return go("guide");
  const c = CARDS[i],
    tp = TOPIC_MAP.get(c.g);
  if (!store.read.includes(c.id)) {
    store.read.push(c.id);
    save();
  }
  const fav = store.fav.includes(c.id);
  const dir = prev.name === "card" ? (CARDS.findIndex((x) => x.id === prev.arg) < i ? "slide-l" : "slide-r") : "";
  main.innerHTML = `
  <section class="view card-view ${dir}" style="--c:${tp.color}">
    ${backBtn("topic/" + tp.id, tp.name)}
    <article class="panel card">
      <div class="chead"><span class="tag">${tp.emoji} ${h(tp.name)}</span>
        <button class="fav" id="favBtn" aria-pressed="${fav}" aria-label="收藏">${ICON.heart}</button></div>
      <h1>${h(c.t)}</h1><p class="sub">${h(c.s)}</p>
      <div class="body">${bodyHtml(c.body)}</div>
      ${c.try ? `<div class="try"><b>动手做</b><p>${h(c.try)}</p></div>` : ""}
      ${c.key ? `<p class="key">${h(c.key)}</p>` : ""}
    </article>
    <div class="pager">
      <a class="btn ghost sm ${i === 0 ? "off" : ""}" href="#card/${CARDS[Math.max(0, i - 1)].id}">上一篇</a>
      <span class="n">${i + 1} / ${CARDS.length}</span>
      <a class="btn ghost sm ${i === CARDS.length - 1 ? "off" : ""}" href="#card/${CARDS[Math.min(CARDS.length - 1, i + 1)].id}">下一篇</a>
    </div>
    <p class="swipe-hint">左右滑动可以翻页</p>
  </section>`;
  $("#favBtn").addEventListener("click", (e) => {
    const on = !store.fav.includes(c.id);
    if (on) store.fav.unshift(c.id);
    else store.fav = store.fav.filter((x) => x !== c.id);
    save();
    e.currentTarget.setAttribute("aria-pressed", on);
    toast(on ? "已收藏" : "已取消收藏");
  });
  const v = $(".card-view");
  let sx = 0,
    sy = 0;
  v.addEventListener("touchstart", (e) => ((sx = e.touches[0].clientX), (sy = e.touches[0].clientY)), { passive: true });
  v.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - sx,
      dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      if (dx < 0 && i < CARDS.length - 1) go("card/" + CARDS[i + 1].id);
      if (dx > 0 && i > 0) go("card/" + CARDS[i - 1].id);
    }
  });
  const onKey = (e) => {
    if (e.key === "ArrowRight" && i < CARDS.length - 1) go("card/" + CARDS[i + 1].id);
    if (e.key === "ArrowLeft" && i > 0) go("card/" + CARDS[i - 1].id);
  };
  addEventListener("keydown", onKey);
  cleanup = () => removeEventListener("keydown", onKey);
}

/* ============ 地图 / 城市 / 景点 / 路线 ============ */
let spotFilter = "all";
function renderPlaces() {
  const sub = route.arg || "map";
  const tabs = [["map", "地图"], ["city", "城市"], ["spot", "景点"], ["route", "路线"]];
  let inner = "";
  if (sub === "map") {
    inner = `<div class="panel mapbox">${mapSVG({ cities: true, spots: true })}<p class="mapcap">示意图，海岸线已简化</p></div>
      <div class="maplegend"><i class="lg-city"></i>城市（点一下进入）<i class="lg-spot"></i>景点</div>
      <div class="panel tipbox"><b>怎么看这张图</b>
        <p>圆点是城市，小点是景点，位置按真实经纬度画的，所以相对距离是准的——能直观看出「地图上很近，开车要很久」。</p>
        <p>海岸线做了大幅简化，只作示意，别拿它导航。</p></div>`;
  } else if (sub === "city") {
    inner = `<div class="cgrid">${CITIES.map(cityTile).join("")}</div>`;
  } else if (sub === "spot") {
    const list = spotFilter === "all" ? SPOTS : SPOTS.filter((s) => s.type === spotFilter);
    inner = `<div class="chips" id="spotChips">
        <button data-v="all" aria-pressed="${spotFilter === "all"}">全部 ${SPOTS.length}</button>
        ${SPOT_TYPES.map((t) => `<button data-v="${t.id}" aria-pressed="${spotFilter === t.id}">${t.emoji} ${t.name}</button>`).join("")}
      </div>
      <div class="cgrid">${list.map(spotTile).join("")}</div>`;
  } else {
    inner = `<div class="plist">${ROUTES.map((r) => `<a class="ptile" href="#route/${r.id}">
        <span class="emo">${r.emoji}</span>
        <div class="tx"><b>${h(r.name)}</b><span>${h(r.desc)}</span>
        <div class="tags"><i class="tg">${r.days} 天</i><i class="tg">${h(r.km)}</i></div></div></a>`).join("")}</div>
      <h2 class="sec-title">常用路段车程</h2>
      <div class="panel"><div class="tbwrap"><table class="tb"><thead><tr><th>路段</th><th>距离</th><th>车程</th></tr></thead><tbody>
        ${LEGS.map((l) => `<tr><td>${h(l[0])} → ${h(l[1])}</td><td>${l[2] ? l[2] + " km" : "渡轮"}</td><td>${l[3]} 小时</td></tr>`).join("")}
      </tbody></table></div>
      <p class="muted" style="font-size:13px;margin:10px 0 0">山路和停车拍照会让实际时间更长，排行程时按这个数字再加 30%。</p></div>`;
  }
  main.innerHTML = `
  <section class="view">
    <div class="subtabs">${tabs.map(([k, n]) => `<a class="${sub === k ? "st-on" : ""}" href="#places/${k}">${n}</a>`).join("")}</div>
    ${inner}
  </section>`;
  $$("#spotChips button").forEach((b) =>
    b.addEventListener("click", () => {
      spotFilter = b.dataset.v;
      renderPlaces();
    })
  );
}
function cityTile(c) {
  return `<a class="ctile ${store.visited[c.id] ? "went" : ""}" href="#city/${c.id}">
    <div class="ct-top"><span class="emo">${c.emoji}</span><div><b>${h(c.name)}</b><small>${h(c.en)}</small></div>
      ${store.visited[c.id] ? `<i class="went-badge">${ICON.check}</i>` : ""}</div>
    <p>${h(c.desc.slice(0, 48))}…</p>
    <div class="tags"><i class="tg">${c.island === "north" ? "北岛" : "南岛"}</i><i class="tg">${h(c.tag)}</i><i class="tg">${h(c.days)}</i></div></a>`;
}
function spotTile(s) {
  const t = SPOT_TYPES.find((x) => x.id === s.type);
  return `<a class="ctile ${store.visited[s.id] ? "went" : ""}" href="#spot/${s.id}">
    <div class="ct-top"><span class="emo">${t.emoji}</span><div><b>${h(s.name)}</b><small>${h(s.area)}</small></div>
      ${store.visited[s.id] ? `<i class="went-badge">${ICON.check}</i>` : ""}</div>
    <p>${h(s.desc.slice(0, 48))}…</p>
    <div class="tags">${s.must ? '<i class="tg hot">必去</i>' : ""}<i class="tg">${h(t.name)}</i><i class="tg">${h(s.price)}</i></div></a>`;
}
function visitBtn(id) {
  const on = !!store.visited[id];
  return `<button class="btn ${on ? "primary" : "ghost"} sm" id="visitBtn">${ICON.check}<span>${on ? "去过了" : "标记去过"}</span></button>`;
}
function bindVisit(id, rerender) {
  $("#visitBtn")?.addEventListener("click", () => {
    if (store.visited[id]) delete store.visited[id];
    else store.visited[id] = true;
    save();
    toast(store.visited[id] ? "已标记去过" : "已取消");
    rerender();
  });
}
function renderCity() {
  const c = CITY_MAP.get(route.arg);
  if (!c) return go("places/city");
  main.innerHTML = `
  <section class="view">
    ${backBtn("places/city", "城市")}
    <div class="mv-head"><div><h1>${c.emoji} ${h(c.name)}</h1><p>${h(c.en)}${c.mi ? ` · ${h(c.mi)}` : ""} · ${c.island === "north" ? "北岛" : "南岛"} · 建议 ${h(c.days)}</p></div></div>
    <div class="twocol">
      <div class="panel"><p class="lead">${h(c.desc)}</p>
        <h3>为什么来</h3><ul class="tips">${c.why.map((x) => `<li>${h(x)}</li>`).join("")}</ul>
      </div>
      <div class="panel mapmini">${miniMapSVG(c.id)}<small>${Math.abs(c.lat).toFixed(2)}°S, ${c.lon.toFixed(2)}°E</small></div>
    </div>
    <h2 class="sec-title">必做</h2>
    <div class="panel"><ol class="tips num">${c.todo.map((x) => `<li>${h(x)}</li>`).join("")}</ol></div>
    <h2 class="sec-title">周边与车程</h2>
    <div class="panel"><ul class="tips">${c.near.map((x) => `<li>${h(x)}</li>`).join("")}</ul></div>
    <h2 class="sec-title">实用提醒</h2>
    <div class="panel"><ul class="tips warn">${c.tips.map((x) => `<li>${h(x)}</li>`).join("")}</ul></div>
    <div class="ctrl">${visitBtn(c.id)}</div>
    ${(() => {
      const near = SPOTS.filter((s) => (s.base || "").includes(c.name) || s.area.includes(c.name));
      return near.length ? `<h2 class="sec-title">附近景点</h2><div class="cgrid">${near.map(spotTile).join("")}</div>` : "";
    })()}
  </section>`;
  bindVisit(c.id, renderCity);
}
function renderSpot() {
  const s = SPOT_MAP.get(route.arg);
  if (!s) return go("places/spot");
  const t = SPOT_TYPES.find((x) => x.id === s.type);
  main.innerHTML = `
  <section class="view">
    ${backBtn("places/spot", "景点")}
    <div class="mv-head"><div><h1>${t.emoji} ${h(s.name)}</h1><p>${h(s.en)} · ${h(s.area)}${s.must ? " · 公认必去" : ""}</p></div></div>
    <div class="twocol">
      <div class="panel"><p class="lead">${h(s.desc)}</p>
        <div class="kv2">
          <div><small>类型</small><b>${h(t.name)}</b></div>
          <div><small>基地城镇</small><b>${h(s.base || "—")}</b></div>
          <div><small>最佳季节</small><b>${h(s.season)}</b></div>
          <div><small>花费</small><b>${h(s.price)}</b></div>
          <div><small>需要时间</small><b>${h(s.time)}</b></div>
        </div>
      </div>
      <div class="panel mapmini">${miniMapSVG(s.id)}<small>${Math.abs(s.lat).toFixed(2)}°S, ${s.lon.toFixed(2)}°E</small></div>
    </div>
    <h2 class="sec-title">实用提醒</h2>
    <div class="panel"><ul class="tips warn">${s.tips.map((x) => `<li>${h(x)}</li>`).join("")}</ul></div>
    <div class="ctrl">${visitBtn(s.id)}</div>
  </section>`;
  bindVisit(s.id, renderSpot);
}
function renderRoute() {
  const r = ROUTES.find((x) => x.id === route.arg);
  if (!r) return go("places/route");
  const cityIds = { classic14: ["auckland", "rotorua", "taupo", "wellington", "christchurch", "tekapo", "aoraki", "wanaka", "queenstown"], south8: ["christchurch", "tekapo", "aoraki", "wanaka", "queenstown"], north5: ["auckland", "rotorua", "taupo"] }[r.id];
  main.innerHTML = `
  <section class="view">
    ${backBtn("places/route", "路线")}
    <div class="mv-head"><div><h1>${r.emoji} ${h(r.name)}</h1><p>${r.days} 天 · ${h(r.km)}</p></div></div>
    <div class="twocol">
      <div class="panel"><p class="lead">${h(r.desc)}</p><p class="muted" style="font-size:14px;margin:8px 0 0">${h(r.best)}</p></div>
      <div class="panel mapmini">${mapSVG({ cities: false, spots: false, route: cityIds, interactive: false })}<small>示意路线</small></div>
    </div>
    <h2 class="sec-title">逐日安排</h2>
    <ol class="daylist">
      ${r.steps.map((s) => `<li><span class="dn">D${s.d}</span>
        <div class="tx"><b>${h(s.t)}</b><span>车程 ${h(s.drive)}${s.stay !== "—" ? ` · 住 ${h(s.stay)}` : ""}</span><em>${h(s.note)}</em></div></li>`).join("")}
    </ol>
    <div class="panel tipbox"><b>用之前改两件事</b>
      <p>一是按你的进出机票调整首尾；二是把「必订项目」（渡轮、霍比屯、米尔福德游船、库克山住宿）先订掉，再微调中间的天数。</p>
      <p>每天开车别超过 4 小时，这条比景点数量重要。</p>
    </div>
  </section>`;
}

/* ============ 工具 ============ */
const TOOLS = [
  { id: "fx", name: "汇率换算", emoji: "💱", desc: "自己设汇率，离线可用，附带现金取整和刷卡附加费说明" },
  { id: "budget", name: "预算估算", emoji: "🧮", desc: "按天数、人数、旅行风格和想做的项目估算总花费" },
  { id: "list", name: "出行清单", emoji: "✅", desc: "出发前、行李、落地头三天，可勾选并保存进度" },
  { id: "phrases", name: "本地用语", emoji: "🗣️", desc: "毛利语问候、Kiwi 俚语、点单和日常词，可搜索" },
  { id: "season", name: "什么时候去", emoji: "🌤️", desc: "逐月气温、人流和当月特色" },
  { id: "sos", name: "紧急联系", emoji: "🆘", desc: "报警、医疗咨询、使领馆，可直接拨号" },
  { id: "facts", name: "速查卡", emoji: "📌", desc: "货币、时区、插座、驾驶方向等一页看完" },
];
function renderTools() {
  main.innerHTML = `
  <section class="view">
    <div class="page-head"><h1>工具</h1><p>都在本机运行，不联网也能用。汇率需要自己设一个，省得被过期数据误导。</p></div>
    <div class="exlist">
      ${TOOLS.map((t) => `<a class="extile" href="#tool/${t.id}"><span class="emo">${t.emoji}</span><div class="tx"><b>${h(t.name)}</b><span>${h(t.desc)}</span></div></a>`).join("")}
    </div>
  </section>`;
}
function renderTool() {
  const t = TOOLS.find((x) => x.id === route.arg);
  if (!t) return go("tools");
  ({ fx: toolFx, budget: toolBudget, list: toolList, phrases: toolPhrases, season: toolSeason, sos: toolSos, facts: toolFacts }[t.id])(t);
}
const toolShell = (t, inner) => `
  <section class="view">
    ${backBtn("tools", "工具")}
    <div class="mv-head"><div><h1>${t.emoji} ${h(t.name)}</h1><p>${h(t.desc)}</p></div></div>
    ${inner}
  </section>`;

function toolFx(t) {
  const rate = store.settings.rate;
  const common = [1, 5, 10, 20, 50, 100, 200, 500];
  main.innerHTML = toolShell(
    t,
    `<div class="panel">
      <div class="field"><span>汇率：1 纽币 = ? 人民币 <small>出发前查一次，手动填进来</small></span>
        <input class="input" id="rate" type="number" min="1" max="20" step="0.01" value="${rate}" /></div>
      <div class="fxrow">
        <label>纽币 NZD<input class="input" id="nzd" type="number" min="0" step="1" value="100" /></label>
        <span class="eq">=</span>
        <label>人民币 CNY<input class="input" id="cny" type="number" min="0" step="1" value="${Math.round(100 * rate)}" /></label>
      </div>
      <div class="tbwrap"><table class="tb"><thead><tr><th>纽币</th><th>人民币</th><th>大致是什么</th></tr></thead><tbody>
        ${common.map((n) => `<tr><td>$${n}</td><td>¥${nf(n * rate)}</td><td>${{ 1: "一个苹果", 5: "一杯咖啡", 10: "一个肉派加饮料", 20: "一份简餐", 50: "青旅床位一晚", 100: "一箱油 / IVL 旅游税", 200: "中档汽车旅馆一晚", 500: "跳伞一次" }[n]}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
    <div class="panel tipbox"><b>花钱时记住三件事</b>
      <p>标价含 15% GST，不用额外加税，也不用给小费。</p>
      <p>现金支付时总额按四舍五入到 10 分（没有 1 分 2 分 5 分硬币），刷卡按原价。</p>
      <p>部分商家对信用卡 / 非接触支付加收 1%–2.5% 附加费，必须明示；看到就可以改用 EFTPOS 或现金。</p>
      <p>刷卡时如果机器问你用纽币还是人民币结算，选纽币（本地货币），汇率通常更划算。</p>
    </div>`
  );
  const rateEl = $("#rate"),
    nzd = $("#nzd"),
    cny = $("#cny");
  rateEl.addEventListener("input", () => {
    const v = parseFloat(rateEl.value);
    if (v > 0) {
      store.settings.rate = Math.round(v * 100) / 100;
      save();
      cny.value = Math.round((parseFloat(nzd.value) || 0) * store.settings.rate);
    }
  });
  rateEl.addEventListener("change", () => toolFx(t));
  nzd.addEventListener("input", () => (cny.value = Math.round((parseFloat(nzd.value) || 0) * store.settings.rate)));
  cny.addEventListener("input", () => (nzd.value = Math.round(((parseFloat(cny.value) || 0) / store.settings.rate) * 10) / 10));
}

function toolBudget(t) {
  const p = store.plan;
  const render = () => {
    const st = STYLES.find((x) => x.id === p.style) || STYLES[2];
    const perDay = st.stay + st.food + st.car + st.misc;
    const ground = perDay * p.days * p.people;
    const acts = ACTIVITIES.filter((a) => p.acts.includes(a.id));
    const actSum = acts.reduce((a, b) => a + b.p, 0) * p.people;
    const total = ground + actSum;
    const cny = total * store.settings.rate + (p.flight || 0) * p.people;
    main.innerHTML = toolShell(
      t,
      `<div class="panel">
        <div class="bgrid">
          <label>天数<div class="stepper"><button data-a="d-">−</button><b>${p.days}</b><button data-a="d+">+</button></div></label>
          <label>人数<div class="stepper"><button data-a="p-">−</button><b>${p.people}</b><button data-a="p+">+</button></div></label>
        </div>
        <div class="field" style="margin-top:14px"><span>旅行风格</span>
          <div class="styles" id="styles">${STYLES.map((s) => `<button data-s="${s.id}" aria-pressed="${p.style === s.id}"><b>${s.emoji} ${s.name}</b><span>${s.desc}</span><i>约 $${s.stay + s.food + s.car + s.misc}/人/天</i></button>`).join("")}</div>
        </div>
      </div>
      <h2 class="sec-title">想做的项目 <small>点选，按人数算</small></h2>
      <div class="panel"><div class="chips wrap" id="acts">
        ${ACTIVITIES.map((a) => `<button data-act="${a.id}" aria-pressed="${p.acts.includes(a.id)}">${h(a.name)} $${a.p}</button>`).join("")}
      </div></div>
      <h2 class="sec-title">结果</h2>
      <div class="panel result">
        <div class="rtot"><small>地面花费（${p.days} 天 × ${p.people} 人）</small><b>NZ$ ${nf(ground)}</b></div>
        <div class="rtot"><small>项目门票（${acts.length} 项 × ${p.people} 人）</small><b>NZ$ ${nf(actSum)}</b></div>
        <div class="rtot big"><small>合计（不含国际机票）</small><b>NZ$ ${nf(total)}</b></div>
        <div class="field" style="margin-top:12px"><span>国际机票（每人人民币，可改）</span><input class="input" id="flight" type="number" min="0" step="500" value="${p.flight}" /></div>
        <div class="rtot big cny"><small>折合人民币（汇率 ${store.settings.rate}，含机票）</small><b>¥ ${nf(cny)}</b></div>
      </div>
      <div class="panel tipbox"><b>怎么看这个数</b>
        <p>按「${h(st.name)}」每人每天约 $${perDay}：住 $${st.stay}、吃 $${st.food}、车和油 $${st.car}、杂项 $${st.misc}。租车按两人分摊估的，单人出行要把车的部分乘以 2。</p>
        <p>这是中位数估算，淡旺季能差 30% 以上。圣诞到 1 月中旬住宿会明显更贵。</p>
        <p>所有项目价格每年都在涨，下单前以官网为准。</p>
      </div>`
    );
    $$("[data-a]").forEach((b) =>
      b.addEventListener("click", () => {
        const a = b.dataset.a;
        if (a === "d-") p.days = clamp(p.days - 1, 1, 60);
        if (a === "d+") p.days = clamp(p.days + 1, 1, 60);
        if (a === "p-") p.people = clamp(p.people - 1, 1, 10);
        if (a === "p+") p.people = clamp(p.people + 1, 1, 10);
        save();
        render();
      })
    );
    $$("#styles button").forEach((b) =>
      b.addEventListener("click", () => {
        p.style = b.dataset.s;
        save();
        render();
      })
    );
    $$("#acts button").forEach((b) =>
      b.addEventListener("click", () => {
        const id = b.dataset.act;
        p.acts = p.acts.includes(id) ? p.acts.filter((x) => x !== id) : [...p.acts, id];
        save();
        render();
      })
    );
    $("#flight").addEventListener("input", (e) => {
      p.flight = parseInt(e.target.value, 10) || 0;
      save();
      $(".cny b").textContent = "¥ " + nf(total * store.settings.rate + p.flight * p.people);
    });
  };
  render();
}

function toolList(t) {
  const render = () => {
    main.innerHTML = toolShell(
      t,
      CHECKLISTS.map((l) => {
        const done = checkCount(l.id);
        return `<h2 class="sec-title">${l.emoji} ${h(l.name)} <small>${done}/${l.items.length}</small></h2>
        <div class="panel">
          <p class="muted" style="font-size:13.5px;margin:0 0 10px">${h(l.desc)}</p>
          <div class="progbar"><i style="width:${(done / l.items.length) * 100}%"></i></div>
          <ul class="checks">${l.items
            .map((it, i) => {
              const on = !!(store.checks[l.id] || {})[i];
              return `<li><button class="ck ${on ? "on" : ""}" data-l="${l.id}" data-i="${i}" role="checkbox" aria-checked="${on}">
                <i>${ICON.check}</i><div><b>${h(it.t)}</b>${it.n ? `<span>${h(it.n)}</span>` : ""}</div></button></li>`;
            })
            .join("")}</ul>
        </div>`;
      }).join("") +
        `<div class="ctrl"><button class="btn ghost" id="resetChecks">清空所有勾选</button></div>`
    );
    $$(".ck").forEach((b) =>
      b.addEventListener("click", () => {
        const l = b.dataset.l,
          i = b.dataset.i;
        store.checks[l] = store.checks[l] || {};
        store.checks[l][i] = !store.checks[l][i];
        save();
        const on = store.checks[l][i];
        b.classList.toggle("on", on);
        b.setAttribute("aria-checked", on);
        const list = CHECKLISTS.find((x) => x.id === l);
        const done = checkCount(l);
        const panel = b.closest(".panel");
        panel.querySelector(".progbar i").style.width = (done / list.items.length) * 100 + "%";
        panel.previousElementSibling.querySelector("small").textContent = `${done}/${list.items.length}`;
      })
    );
    $("#resetChecks").addEventListener("click", () => {
      if (!confirm("清空所有清单的勾选？")) return;
      store.checks = {};
      save();
      render();
    });
  };
  render();
}

function toolPhrases(t) {
  let cat = "all",
    q = "";
  const render = () => {
    const list = PHRASES.filter((p) => (cat === "all" || p.c === cat) && (!q || (p.w + p.m + (p.n || "") + (p.p || "")).toLowerCase().includes(q.toLowerCase())));
    main.innerHTML = toolShell(
      t,
      `<div class="panel">
        <input class="input" id="q" placeholder="搜索中文或英文，例如：谢谢 / coffee / 停车" value="${h(q)}" />
        <div class="chips wrap" id="pcats" style="margin-top:10px">
          <button data-c="all" aria-pressed="${cat === "all"}">全部 ${PHRASES.length}</button>
          ${PHRASE_CATS.map((c) => `<button data-c="${c.id}" aria-pressed="${cat === c.id}">${c.emoji} ${c.name}</button>`).join("")}
        </div>
      </div>
      ${list.length ? `<ul class="phlist">${list.map((p) => `<li><div class="pw"><b>${h(p.w)}</b>${p.p ? `<small>/${h(p.p)}/</small>` : ""}</div>
        <div class="pm"><span>${h(p.m)}</span>${p.n ? `<em>${h(p.n)}</em>` : ""}</div></li>`).join("")}</ul>` : `<p class="empty-s">没找到，换个词试试。</p>`}
      <div class="panel tipbox"><b>发音提示</b>
        <p>毛利语元音读作「啊 诶 咦 哦 呜」，wh 发 f 音（Whakatāne ≈ 发卡塔内），ng 像「唱」的尾音，r 轻弹舌。</p>
        <p>Kiwi 口音里 e 偏向 i：ten 听起来像 tin，fish and chips 像 fush and chups。</p>
      </div>`
    );
    $("#q").addEventListener("input", (e) => {
      q = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = $("#q");
      el.focus();
      el.setSelectionRange(pos, pos);
    });
    $$("#pcats button").forEach((b) =>
      b.addEventListener("click", () => {
        cat = b.dataset.c;
        render();
      })
    );
  };
  render();
}

function toolSeason(t) {
  const now = new Date().getMonth();
  main.innerHTML = toolShell(
    t,
    `<div class="panel">
      <div class="tbwrap"><table class="tb"><thead><tr><th>月份</th><th>北岛</th><th>南岛</th><th>人流</th></tr></thead><tbody>
        ${SEASON.map((s, i) => `<tr class="${i === now ? "nowrow" : ""}"><td><b>${h(s.m)}</b><small>${h(s.s)}</small></td><td>${h(s.nt)}</td><td>${h(s.st)}</td><td><span class="cbar c${s.crowd}"></span></td></tr>`).join("")}
      </tbody></table></div>
    </div>
    <h2 class="sec-title">逐月说明</h2>
    <div class="panel"><ul class="mlist">${SEASON.map((s, i) => `<li class="${i === now ? "on" : ""}"><b>${h(s.m)}</b><span>${h(s.note)}</span></li>`).join("")}</ul></div>
    <div class="panel tipbox"><b>一句话结论</b>
      <p>要天气和人流的平衡：3–4 月或 10–11 月。要海边和长白天：1–2 月但贵。要滑雪和星空：6–8 月。</p>
      <p>圣诞到 1 月中旬是本地人的长假，住宿价格翻倍且一房难求，尽量避开或者提前半年订。</p>
    </div>`
  );
}

function toolSos(t) {
  main.innerHTML = toolShell(
    t,
    `<div class="panel warnbox"><b>先记住一个号码：111</b>
      <p>警察、火警、救护车都是 111，免费，手机没有 SIM 卡也能打。接通后说清：在哪里（地名或道路编号）、发生了什么、有没有人受伤。</p></div>
    <ul class="soslist">
      ${SOS.map((s) => `<li><a href="tel:${s.n.replace(/[^+\d*]/g, "")}"><span class="ic">${ICON.phone}</span>
        <div class="tx"><b>${h(s.n)}</b><span>${h(s.t)}</span><em>${h(s.d)}</em></div></a></li>`).join("")}
    </ul>
    <div class="panel tipbox"><b>两条保命口诀</b>
      <p>地震：Drop, Cover, Hold —— 蹲下、钻到桌下、抓牢，别往外跑。</p>
      <p>海啸：Long or Strong, Get Gone —— 地震持续超过一分钟或者强到站不稳，不要等警报，立刻步行往高处或内陆走。</p>
      <p>意外受伤的治疗费用由 ACC 覆盖（包括游客），但疾病、医疗转运和行程损失要靠旅行保险。</p>
    </div>`
  );
}

function toolFacts(t) {
  main.innerHTML = toolShell(
    t,
    `<div class="panel"><div class="factgrid">${FACTS.map((f) => `<div><small>${h(f.k)}</small><b>${h(f.v)}</b></div>`).join("")}</div></div>
    <h2 class="sec-title">最容易踩的五个坑</h2>
    <div class="panel"><ol class="tips num">
      <li>带了肉类、水果或蜂蜜不申报 —— 当场罚 400 纽币起，有疑问就申报</li>
      <li>用国内车程估算时间 —— 山路多，地图时间要再加 30%，每天开车别超过 4 小时</li>
      <li>低估紫外线 —— 夏天十几分钟就能晒伤，SPF50+ 加帽子墨镜</li>
      <li>没订跨岛渡轮和热门项目 —— 旺季最先卖完的就是这些</li>
      <li>以为商店晚上开门 —— 很多店 17:00 关门，圣诞和复活节当天连超市都关</li>
    </ol></div>
    <h2 class="sec-title">实用网站</h2>
    <div class="panel"><ul class="tips">
      <li>immigration.govt.nz —— 签证与入境要求（唯一权威）</li>
      <li>doc.govt.nz —— 步道状况、小屋预订、国家公园</li>
      <li>metservice.com —— 天气；geonet.org.nz —— 地震火山</li>
      <li>journeys.nzta.govt.nz —— 路况与封路</li>
      <li>interislander.co.nz / bluebridge.co.nz —— 跨岛渡轮</li>
      <li>newzealand.com —— 官方旅游局，行程灵感</li>
    </ul></div>`
  );
}

/* ============ 我的 ============ */
function renderMe() {
  const readPct = Math.round((store.read.length / CARDS.length) * 100);
  main.innerHTML = `
  <section class="view">
    <div class="page-head"><h1>我的</h1><p>阅读进度、去过的地方、清单和设置，全部存在本机。</p></div>
    <div class="stat3">
      <div class="st"><b>${readPct}%</b><span>攻略读完</span></div>
      <div class="st"><b>${visitedCities()}/${CITIES.length}</b><span>城市去过</span></div>
      <div class="st"><b>${visitedSpots()}/${SPOTS.length}</b><span>景点去过</span></div>
    </div>

    <h2 class="sec-title">去过的地方</h2>
    <div class="panel">
      <div class="mapbox sm">${mapSVG({ cities: true, spots: true, interactive: true })}</div>
      ${visitedCities() + visitedSpots() ? `<div class="wentlist">${[...CITIES, ...SPOTS].filter((x) => store.visited[x.id]).map((x) => `<a class="wtag" href="#${CITY_MAP.has(x.id) ? "city" : "spot"}/${x.id}">${ICON.check}${h(x.name)}</a>`).join("")}</div>`
        : `<p class="muted" style="font-size:14px;margin:12px 0 0">在城市或景点页点「标记去过」，这里会记下来。</p>`}
    </div>

    <h2 class="sec-title">清单进度</h2>
    <div class="panel">
      ${CHECKLISTS.map((l) => {
        const done = checkCount(l.id);
        return `<div class="lrow"><b>${l.emoji} ${h(l.name)}</b><div class="progbar"><i style="width:${(done / l.items.length) * 100}%"></i></div><small>${done}/${l.items.length}</small></div>`;
      }).join("")}
      <div class="ctrl" style="margin-top:14px"><a class="btn primary sm" href="#tool/list">去勾清单</a></div>
    </div>

    ${store.fav.length ? `<h2 class="sec-title">收藏的攻略</h2><div class="clist">${store.fav.map((id) => CARDS.find((c) => c.id === id)).filter(Boolean).map(cardItem).join("")}</div>` : ""}

    <h2 class="sec-title">设置</h2>
    <div class="panel stack">
      <div class="set-row"><div class="lbl"><b>外观</b><span>跟随系统，或者固定</span></div>
        <div class="seg" id="themeSeg">${[["system", "跟随系统"], ["light", "浅色"], ["dark", "深色"]].map(([v, n]) => `<button data-t="${v}" aria-pressed="${store.settings.theme === v}">${n}</button>`).join("")}</div></div>
      <div class="set-row"><div class="lbl"><b>汇率</b><span>1 纽币 = ? 人民币</span></div>
        <input class="input small" id="rate2" type="number" min="1" max="20" step="0.01" value="${store.settings.rate}" /></div>
      <div class="set-row"><div class="lbl"><b>备份</b><span>导出成 JSON，换设备时导入</span></div>
        <div style="display:flex;gap:8px"><button class="btn ghost sm" id="expBtn">导出</button><button class="btn ghost sm" id="impBtn">导入</button><input type="file" id="impFile" accept="application/json" hidden /></div></div>
      <div class="set-row"><div class="lbl"><b>清空数据</b><span>阅读记录、收藏、清单、去过的地方都会删除</span></div>
        <button class="btn danger sm" id="clrBtn">清空</button></div>
    </div>

    <h2 class="sec-title">关于</h2>
    <div class="panel about">
      <p>长白云是一个纯前端的新西兰新人攻略：${CARDS.length} 篇攻略（签证、货币、交通、饮食、生活、安全、文化、季节）、${CITIES.length} 个城市、${SPOTS.length} 个景点、${ROUTES.length} 条逐日路线，外加汇率换算、预算估算、出行清单、本地用语、紧急联系等 ${TOOLS.length} 个工具。</p>
      <p>地图是用真实经纬度实时投影画出来的矢量图（海岸线做了简化，只作示意），所以整个项目只有几百 KB，装到手机上能完全离线查。</p>
      <p class="warn-note">签证规则、费用、门票价格和营业时间都会变动，出行前请以新西兰移民局（immigration.govt.nz）、保护部（doc.govt.nz）和各项目官网的信息为准。本攻略不构成签证或法律建议。</p>
      <p class="muted">版本 ${APP_VERSION} · 数据只保存在本机浏览器</p>
    </div>
  </section>`;
  $$("#themeSeg button").forEach((b) =>
    b.addEventListener("click", () => {
      store.settings.theme = b.dataset.t;
      save();
      applyTheme();
      renderMe();
    })
  );
  $("#rate2").addEventListener("change", (e) => {
    const v = parseFloat(e.target.value);
    if (v > 0) {
      store.settings.rate = Math.round(v * 100) / 100;
      save();
      toast("汇率已更新");
    }
  });
  $("#expBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    const d = new Date();
    a.download = `changbaiyun-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#impBtn").addEventListener("click", () => $("#impFile").click());
  $("#impFile").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      Object.keys(DEFAULTS()).forEach((k) => {
        if (d[k] !== undefined) store[k] = k === "settings" || k === "plan" ? { ...store[k], ...d[k] } : d[k];
      });
      save();
      applyTheme();
      renderMe();
      toast("导入完成");
    } catch {
      toast("文件读不出来，可能不是导出的 JSON");
    }
  });
  $("#clrBtn").addEventListener("click", () => {
    if (!confirm("确定清空所有记录吗？这个操作不能撤销。")) return;
    const d = DEFAULTS();
    Object.keys(d).forEach((k) => (store[k] = d[k]));
    save();
    applyTheme();
    renderMe();
    toast("已清空");
  });
}

/* ============ 启动 ============ */
onRoute();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
