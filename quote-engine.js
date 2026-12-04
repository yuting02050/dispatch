/* 小傑報價推算引擎 — 解析行程、依規則推算 8 小時價格、從派價表找參考資料
   瀏覽器與 Node 都可用（Node 測試用 module.exports） */
(function (root) {
'use strict';

/* ---------- 地名字典 ---------- */
const COUNTIES = ['台北','新北','桃園','新竹','苗栗','台中','彰化','南投','雲林','嘉義','台南','高雄','屏東','宜蘭','花蓮','台東','基隆'];
const NBT = ['台北','新北','桃園'];              // 北北桃
const NBT_NEAR = ['台北','新北','桃園','基隆','新竹','宜蘭'];
const EAST = ['花蓮','台東'];

// 機場 → 縣市
const AIRPORTS = { '桃園機場':'桃園','桃機':'桃園','松山機場':'台北','台中機場':'台中','清泉崗':'台中','小港機場':'高雄','高雄機場':'高雄' };

// 常見鄉鎮區 → 縣市（地名 → [縣市, 北北桃小加價, 北北桃大加價]，加價只在北北桃當地包車時用）
const DISTRICTS = {
  '淡水':'新北','板橋':'新北','新店':'新北','中和':'新北','永和':'新北','三重':'新北','蘆洲':'新北','汐止':'新北','林口':'新北','三峽':'新北','鶯歌':'新北','土城':'新北','樹林':'新北','深坑':'新北','石碇':'新北','坪林':'新北','烏來':'新北','九份':'新北','瑞芳':'新北','平溪':'新北','十分':'新北','金山':'新北','萬里':'新北','野柳':'新北','石門':'新北','三芝':'新北','貢寮':'新北','福隆':'新北','八里':'新北','金瓜石':'新北',
  '陽明山':'台北','東湖':'台北','松山':'台北','萬華':'台北','中山':'台北','大同':'台北','天母':'台北','北投':'台北','士林':'台北','內湖':'台北','南港':'台北','信義':'台北','大安':'台北','文山':'台北','北車':'台北','台北車站':'台北',
  '中壢':'桃園','龜山':'桃園','八德':'桃園','大溪':'桃園','龍潭':'桃園','楊梅':'桃園','新屋':'桃園','觀音':'桃園','蘆竹':'桃園','大園':'桃園','平鎮':'桃園','南崁':'桃園','復興':'桃園','角板山':'桃園','小烏來':'桃園','六福村':'新竹',
  '竹北':'新竹','湖口':'新竹','新豐':'新竹','竹東':'新竹','關西':'新竹','新埔':'新竹','北埔':'新竹','峨眉':'新竹','寶山':'新竹','香山':'新竹','內灣':'新竹','綠世界':'新竹',
  '竹南':'苗栗','頭份':'苗栗','苑裡':'苗栗','通霄':'苗栗','後龍':'苗栗','三義':'苗栗','銅鑼':'苗栗','卓蘭':'苗栗','大湖':'苗栗','南庄':'苗栗','南庒':'苗栗','造橋':'苗栗','獅潭':'苗栗',
  '豐原':'台中','大甲':'台中','清水':'台中','沙鹿':'台中','梧棲':'台中','龍井':'台中','烏日':'台中','霧峰':'台中','太平':'台中','大里':'台中','東勢':'台中','新社':'台中','后里':'台中','高美濕地':'台中','逢甲':'台中',
  '鹿港':'彰化','員林':'彰化','和美':'彰化','溪湖':'彰化','北斗':'彰化','田中':'彰化','二林':'彰化','社頭':'彰化','永靖':'彰化','秀水':'彰化','埔心':'彰化','芬園':'彰化',
  '埔里':'南投','草屯':'南投','竹山':'南投','集集':'南投','水里':'南投','魚池':'南投','鹿谷':'南投','國姓':'南投','名間':'南投','中寮':'南投',
  '斗六':'雲林','虎尾':'雲林','北港':'雲林','西螺':'雲林','斗南':'雲林','麥寮':'雲林','古坑':'雲林','林內':'雲林','二崙':'雲林','四湖':'雲林','口湖':'雲林','土庫':'雲林','崙背':'雲林',
  '民雄':'嘉義','朴子':'嘉義','布袋':'嘉義','太保':'嘉義','大林':'嘉義','新港':'嘉義','竹崎':'嘉義','梅山':'嘉義','鹿草':'嘉義','東石':'嘉義','番路':'嘉義','太平雲梯':'嘉義','奮起湖':'嘉義',
  '安平':'台南','新營':'台南','永康':'台南','新市':'台南','麻豆':'台南','善化':'台南','佳里':'台南','關廟':'台南','七股':'台南','白河':'台南','歸仁':'台南',
  '左營':'高雄','鳳山':'高雄','岡山':'高雄','楠梓':'高雄','旗山':'高雄','美濃':'高雄','大寮':'高雄','前鎮':'高雄','湖內':'高雄','路竹':'高雄','田寮':'高雄','駁二':'高雄',
  '東港':'屏東','恆春':'屏東','墾丁':'屏東','車城':'屏東','枋寮':'屏東','潮州':'屏東','內埔':'屏東','佳冬':'屏東','新園':'屏東','九如':'屏東','小琉球':'屏東','後壁湖':'屏東','牡丹':'屏東',
  '羅東':'宜蘭','礁溪':'宜蘭','頭城':'宜蘭','蘇澳':'宜蘭','冬山':'宜蘭','五結':'宜蘭','三星':'宜蘭','員山':'宜蘭','壯圍':'宜蘭','南方澳':'宜蘭','南澳':'宜蘭',
  '吉安':'花蓮','壽豐':'花蓮','鳳林':'花蓮','光復':'花蓮','瑞穗':'花蓮','玉里':'花蓮','新城':'花蓮','七星潭':'花蓮','秀林':'花蓮',
  '池上':'台東','關山':'台東','鹿野':'台東','知本':'台東','太麻里':'台東','成功':'台東','綠島':'台東','蘭嶼':'台東',
  '七堵':'基隆','八斗子':'基隆','和平島':'基隆'
};

// 山區／景點預設值（試算表「加價規則」的【地點】會覆蓋）：[縣市, 離市區車程(小時), 小車加價, 大車加價]
const DEFAULT_PLACES = {
  '日月潭':['南投',0.5,0,0],'清境':['南投',1,500,500],'合歡山':['南投',2,1000,1000],'武嶺':['南投',2,1000,1000],'溪頭':['南投',0.5,300,300],'杉林溪':['南投',1,500,500],'信義鄉':['南投',1.5,500,500],'塔塔加':['南投',3,1000,1000],'玉山':['南投',3,1000,1000],'武界':['南投',1,500,500],
  '阿里山':['嘉義',2.5,1000,1000],
  '谷關':['台中',1,300,300],'武陵農場':['台中',3,1000,1000],'福壽山':['台中',3,1000,1000],'梨山':['台中',3,1000,1000],'東勢林場':['台中',0.5,300,300],
  '拉拉山':['桃園',1.5,1500,1500],'塔曼山':['桃園',2,1500,1500],
  '司馬庫斯':['新竹',2.5,1500,1500],'鎮西堡':['新竹',2.5,1500,1500],'尖石':['新竹',1,500,500],'五峰':['新竹',1,500,500],'觀霧':['新竹',2,1000,1000],
  '泰安':['苗栗',1,500,500],'雪見':['苗栗',1.5,1000,1000],'雪霸':['新竹',1.5,1000,1000],
  '太平山':['宜蘭',1.5,1000,1000],'明池':['宜蘭',1.5,1000,1000],'松羅湖':['宜蘭',1.5,1000,1000],
  '滿月圓':['新北',1,500,500],'內洞':['新北',0.5,300,300],
  '太魯閣':['花蓮',0.5,300,300],'三地門':['屏東',0.5,500,500],
  '墾丁':['屏東',1.5,1000,1000],'恆春':['屏東',1.5,1000,1000],'後壁湖':['屏東',1.5,1000,1000]
};

// 起訖加價（包車出發或結束在這些地點，每一端加；頭尾都在就加兩次）：[小車, 大車]
const DEFAULT_END_ADDS = { '汐止':[200,200], '龜山':[200,200], '林口':[200,200], '鶯歌':[200,200], '淡水':[400,400], '阿里山':[800,800] };
// 算正市區的鄉鎮區（出發或結束在其他鄉鎮時，會提示可能要加 200～300）
const URBAN = new Set(['板橋','中和','永和','三重','新莊','蘆洲','新店','土城','樹林','北投','士林','內湖','南港','信義','大安','文山','北車','台北車站','東湖','松山','萬華','中山','大同','天母',
  '中壢','平鎮','八德','南崁','蘆竹','竹北','豐原','太平','大里','烏日','逢甲','永康','安平','鳳山','左營','前鎮','楠梓','員林','羅東','吉安','七堵']);

// 縣市車程（小時，單程、走高速公路的大概值）
const EDGES = [
  ['基隆','台北',0.5],['台北','新北',0],['台北','桃園',0.6],['桃園','新竹',0.5],['新竹','苗栗',0.4],['苗栗','台中',0.5],
  ['台中','彰化',0.4],['彰化','雲林',0.5],['雲林','嘉義',0.4],['嘉義','台南',0.6],['台南','高雄',0.5],['高雄','屏東',0.4],
  ['台中','南投',0.6],['彰化','南投',0.6],['雲林','南投',0.8],['嘉義','南投',1.0],
  ['台北','宜蘭',1.5],['宜蘭','花蓮',2.0],['花蓮','台東',2.5],['屏東','台東',2.0]
];
const GRAPH = {};
EDGES.forEach(([a,b,h]) => { (GRAPH[a] = GRAPH[a] || {})[b] = h; (GRAPH[b] = GRAPH[b] || {})[a] = h; });
const DIST = {};
COUNTIES.forEach(src => {
  const d = {}; COUNTIES.forEach(c => d[c] = Infinity); d[src] = 0;
  const left = new Set(COUNTIES);
  while (left.size) {
    let u = null; left.forEach(c => { if (u === null || d[c] < d[u]) u = c; });
    left.delete(u);
    Object.entries(GRAPH[u] || {}).forEach(([v, h]) => { if (d[u] + h < d[v]) d[v] = d[u] + h; });
  }
  DIST[src] = d;
});

/* ---------- 參數（試算表可覆蓋） ---------- */
const DEFAULT_PARAMS = {
  '北北桃當地8小時':[3500,4500,3000,4000], '北北桃當地6小時':[3000,3700,2400,3000],
  '北北桃當地4小時':[2500,2600,1800,2100], '北北桃當地3小時':[2100,2200,1500,1800],
  '其他縣市當地8小時':[4000,5000,3000,4000], '花東當地9小時':[4500,5500,null,null],
  '每小時加價':[400,500], '少2小時減價':[500,500], '單數少1小時減價':[200,200], '跨一個縣市':[500,500],
  '台北出發到新竹或宜蘭':[500,500], '台北出發到龍潭楊梅新屋':[300,500], '台北出發到貢寮':[300,300],
  '桃園出發到九份':[300,500], '桃園出發到基隆':[500,500], '桃園出發到宜蘭':[800,800],
  '台北桃園異地出結':[500,500], '北宜或桃宜異地出結':[700,700], '多日大車每天起價':[6500]
};

function makeConfig(sheet) {
  const params = Object.assign({}, DEFAULT_PARAMS);
  const places = Object.assign({}, DEFAULT_PLACES);
  const endAdds = Object.assign({}, DEFAULT_END_ADDS);
  if (sheet && sheet.endAdds) sheet.endAdds.forEach(p => {
    const name = String(p[0]||'').trim(); if (!name) return;
    const n = x => { const v = parseFloat(String(x||'').replace(/,/g,'')); return isNaN(v) ? 0 : v; };
    endAdds[name] = [n(p[1]), n(p[2])];
  });
  if (sheet && sheet.params) sheet.params.forEach(p => {
    const v = [p[1],p[2],p[3],p[4]].map(x => { const n = parseFloat(String(x||'').replace(/,/g,'')); return isNaN(n) ? null : n; });
    if (p[0]) params[String(p[0]).trim()] = v;
  });
  if (sheet && sheet.places) sheet.places.forEach(p => {
    const name = String(p[0]||'').trim(); if (!name) return;
    const n = x => { const v = parseFloat(String(x||'').replace(/,/g,'')); return isNaN(v) ? 0 : v; };
    places[name] = [String(p[1]||'').trim().replace(/臺/g,'台'), n(p[2]), n(p[3]), n(p[4])];
  });
  // 字典：最長的名字先比對
  const dict = [];
  Object.keys(places).forEach(k => dict.push([k, 'place']));
  Object.keys(AIRPORTS).forEach(k => dict.push([k, 'airport']));
  Object.keys(DISTRICTS).forEach(k => dict.push([k, 'district']));
  COUNTIES.forEach(k => dict.push([k, 'county']));
  dict.sort((a, b) => b[0].length - a[0].length);
  return { params, places, endAdds, dict, rulesText: (sheet && sheet.rules) || [] };
}

/* ---------- 地名辨識 ---------- */
function norm(s) {
  return String(s || '').replace(/臺/g,'台').replace(/衫林溪/g,'杉林溪').replace(/九分/g,'九份')
    .replace(/台北市|台北縣/g,'台北').replace(/新北市/g,'新北').replace(/(桃園|台中|台南|高雄|新竹|嘉義|基隆)市/g,'$1')
    .replace(/(苗栗|彰化|南投|雲林|屏東|宜蘭|花蓮|台東)縣/g,'$1');
}
function resolve(cfg, name, kind) {
  if (kind === 'place') { const p = cfg.places[name]; return { name, county: p[0], extraH: p[1], addS: p[2], addB: p[3], kind }; }
  if (kind === 'airport') return { name, county: AIRPORTS[name], extraH: 0, addS: 0, addB: 0, kind };
  if (kind === 'district') return { name, county: DISTRICTS[name], extraH: 0, addS: 0, addB: 0, kind };
  return { name, county: name, extraH: 0, addS: 0, addB: 0, kind: 'county' };
}
function extractPlaces(cfg, text) {
  const s = norm(text); const found = []; const used = new Array(s.length).fill(false);
  cfg.dict.forEach(([name, kind]) => {
    let i = s.indexOf(name);
    while (i >= 0) {
      let free = true; for (let k = i; k < i + name.length; k++) if (used[k]) { free = false; break; }
      if (free) { for (let k = i; k < i + name.length; k++) used[k] = true; found.push({ pos: i, ...resolve(cfg, name, kind) }); }
      i = s.indexOf(name, i + 1);
    }
  });
  found.sort((a, b) => a.pos - b.pos);
  // 「台北」緊接在山區/鄉鎮前面時（例如 新竹尖石），把縣市和地點合併成地點
  const out = [];
  found.forEach((f, i) => {
    const last = out[out.length - 1];
    if (last && last.kind === 'county' && f.kind !== 'county' && f.county === last.county && f.pos === last.pos + last.name.length) {
      const isFirst = out.length === 1;
      const comesBack = found.slice(i + 1).some(x => x.kind === 'county' && x.county === last.county);
      if (!(isFirst && comesBack)) { out[out.length - 1] = f; return; }
    }
    out.push(f);
  });
  return out;
}

/* 「X出發」「X結束」決定起點和終點，其他地點當成經過 */
function orderByMarkers(t, ps) {
  if (ps.length < 2) return ps;
  const at = (word) => { const out = []; let i = t.indexOf(word); while (i >= 0) { out.push(i); i = t.indexOf(word, i + 1); } return out; };
  const pick = (idxs, first) => { const c = ps.filter(p => idxs.some(i => p.pos + p.name.length === i || p.pos + p.name.length === i - 1)); return c.length ? (first ? c[0] : c[c.length - 1]) : null; };
  const o = pick(at('出發'), true) || pick(at('開始'), true);
  const e = pick(at('結束'), false);
  if (!o && !e) return ps;
  const O = o || ps[0], E = e || ps[ps.length - 1];
  const mid = ps.filter(p => p !== O && p !== E);
  return [O, ...mid, E];
}

/* ---------- 解析貼上的行程 ---------- */
const LNY_EVE = { 2026:'2026-02-16', 2027:'2027-02-05', 2028:'2028-01-25', 2029:'2029-02-12', 2030:'2030-02-02' };
function parseDate(text, today) {
  today = today || new Date();
  let m = text.match(/(20\d{2})[\/.\-年](\d{1,2})[\/.\-月](\d{1,2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = text.match(/(?:^|[^\d])(\d{1,2})\s*(?:\/|月)\s*(\d{1,2})(?![\d:])/);
  if (!m) return null;
  let d = new Date(today.getFullYear(), +m[1] - 1, +m[2]);
  if ((d - today) / 864e5 < -60) d = new Date(today.getFullYear() + 1, +m[1] - 1, +m[2]);
  return d;
}
function lunarNewYear(date) {
  if (!date) return null;
  const eve = LNY_EVE[date.getFullYear()]; if (!eve) return null;
  const e = new Date(eve + 'T00:00:00'); const start = new Date(e - 864e5), end = new Date(+e + 6 * 864e5); // 除夕前一天～初五
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return d >= start && d <= end ? { start, end } : null;
}
function parseTrip(cfg, text, today) {
  const t = norm(text);
  const res = { type: '包車', places: [], hours: null, date: parseDate(t, today), multiDay: false, days: [], text: t };
  if (/第[一二三四五六七八九十\d]+天|D\d|多日|兩天|三天|二天/.test(t)) res.multiDay = true;
  const hm = t.match(/(\d+(?:\.\d)?)\s*(?:小時|H|h)(?!\s*=?\s*\d+元\/)/); if (hm) res.hours = parseFloat(hm[1]);
  res.places = orderByMarkers(t, extractPlaces(cfg, t));
  const hasAirport = res.places.some(p => p.kind === 'airport') || /接機|送機/.test(t);
  if (res.multiDay) res.type = '多日';
  else if (/包車|出發|結束|一日遊|小時|\dH/.test(t)) res.type = '包車';
  else if (hasAirport) res.type = '接送機';
  else if (/基隆港/.test(t)) res.type = '點對點';
  else if (res.places.length >= 2) res.type = '點對點';
  if (res.multiDay) {
    t.split(/\n/).forEach(line => { if (/第[一二三四五六七八九十\d]+天|^\s*D\d/.test(line)) { const ps = extractPlaces(cfg, line); if (ps.length) res.days.push({ line: line.trim(), places: ps }); } });
  }
  return res;
}

/* ---------- 規則推算 ---------- */
const r100 = v => Math.round(v / 100) * 100;
const up05 = h => Math.ceil(h * 2 - 1e-9) / 2;
function hoursBetween(a, b) {
  const base = DIST[a.county] && DIST[a.county][b.county] !== undefined ? DIST[a.county][b.county] : 2;
  return base + (a.county === b.county ? Math.abs((a.extraH || 0) - (b.extraH || 0)) : (a.extraH || 0) + (b.extraH || 0));
}
function P(cfg, key) { return cfg.params[key] || DEFAULT_PARAMS[key] || [0,0,0,0]; }
function paiFrom(kS, kB, local) {
  if (local) return [kS - 500, kB - 500];
  return [r100(kS - 1000 - 0.5 * Math.max(0, kS - 6000)), r100(kB - 1000 - 0.5 * Math.max(0, kB - 7000))];
}

function endAddSteps(cfg, O, E) {
  const out = { s: 0, b: 0, steps: [], hints: [] };
  [['出發', O], ['結束', E]].forEach(([w, p]) => {
    const v = cfg.endAdds[p.name];
    if (v) { out.s += v[0]; out.b += v[1]; out.steps.push(`${p.name}${w}：+${v[0]}／+${v[1]}`); }
    else if (p.kind === 'district' && !URBAN.has(p.name)) out.hints.push(`${p.name}${w}`);
  });
  return out;
}

function estimateCharter(cfg, pts) {
  const steps = [], notes = [];
  if (!pts.length) return null;
  const O = pts[0], E = pts[pts.length - 1];
  const hr = P(cfg, '每小時加價');
  const all = pts;
  let kS, kB, pS, pB;
  const isEnd = p => p === O || p === E;
  const mountain = all.filter(p => p.kind === 'place' && (p.addS || p.addB));
  const mt = mountain.reduce((m, p) => (p.addS > m.addS ? p : m), { addS: 0, addB: 0 });

  const nbtLocal = NBT.includes(O.county) && all.every(p => NBT_NEAR.includes(p.county)) && all.every(p => !(p.kind === 'place' && p.extraH >= 1.5));
  if (nbtLocal) {
    const b = P(cfg, '北北桃當地8小時'); [kS, kB, pS, pB] = b;
    steps.push(`北北桃當地 8 小時：小車 ${b[0]}／大車 ${b[1]}（派 ${b[2]}／${b[3]}）`);
    let add = [0, 0], why = '';
    const names = all.map(p => p.name).join(' ');
    const fromTp = ['台北','新北'].includes(O.county);
    const cand = [];
    if (fromTp) {
      if (all.some(p => p.county === '新竹' || p.county === '宜蘭')) cand.push(['台北出發到新竹或宜蘭', P(cfg,'台北出發到新竹或宜蘭')]);
      if (/龍潭|楊梅|新屋/.test(names)) cand.push(['到龍潭／楊梅／新屋', P(cfg,'台北出發到龍潭楊梅新屋')]);
      if (/貢寮|福隆/.test(names)) cand.push(['到貢寮', P(cfg,'台北出發到貢寮')]);
    } else {
      if (all.some(p => p.county === '宜蘭')) cand.push(['桃園出發到宜蘭', P(cfg,'桃園出發到宜蘭')]);
      else if (all.some(p => p.county === '基隆')) cand.push(['桃園出發到基隆', P(cfg,'桃園出發到基隆')]);
      else if (/九份|瑞芳|平溪|十分|金瓜石|野柳|金山|萬里|貢寮/.test(names)) cand.push(['桃園出發到九份一帶', P(cfg,'桃園出發到九份')]);
    }
    cand.forEach(([n, v]) => { if (v[0] > add[0]) { add = [v[0], v[1]]; why = n; } });
    if (add[0] || add[1]) { kS += add[0]; kB += add[1]; pS += add[0]; pB += add[1]; steps.push(`${why}：小車 +${add[0]}／大車 +${add[1]}（時間不變）`); }
    if (E.county !== O.county && !(['台北','新北'].includes(E.county) && ['台北','新北'].includes(O.county))) {
      const pair = [O.county, E.county];
      let k = null;
      if (pair.includes('宜蘭')) k = '北宜或桃宜異地出結';
      else if (pair.includes('桃園')) k = '台北桃園異地出結';
      else k = '台北桃園異地出結';
      const v = P(cfg, k); kS += v[0]; kB += v[1]; pS += v[0]; pB += v[1];
      steps.push(`異地出結（${O.name}出發、${E.name}結束）：+${v[0]}／+${v[1]}，或改成時間少 ${k.includes('宜') ? 2 : 1} 小時、價格不變`);
    }
    if (mt.addS || mt.addB) { kS += mt.addS; kB += mt.addB; pS += mt.addS; pB += mt.addB; steps.push(`${mt.name} 山區：+${mt.addS}／+${mt.addB}`); }
    const ea = endAddSteps(cfg, O, E);
    if (ea.s || ea.b) { kS += ea.s; kB += ea.b; pS += ea.s; pB += ea.b; steps.push(`起訖加價（不在正市區）：${ea.steps.join('、')}`); }
    if (ea.hints.length) notes.push(`${ea.hints.join('、')} 不在正市區，可能要再加 200～300（沒有算進去，請人工確認或用 Claude 估價）`);
    return { kS, kB, pS, pB, steps, notes, local: true };
  }

  // 一般縣市
  let base, region;
  if (NBT.includes(O.county)) { base = P(cfg,'北北桃當地8小時'); region = '北北桃'; }
  else if (EAST.includes(O.county)) { const e = P(cfg,'花東當地9小時'); const d = P(cfg,'單數少1小時減價'); base = [e[0]-d[0], e[1]-d[1]]; region = '花東'; notes.push(`花東當地起跳是 9 小時 ${e[0]}／${e[1]}，這裡換成 8 小時（少 1 小時 -${d[0]}）`); }
  else { base = P(cfg,'其他縣市當地8小時'); region = O.county; }
  kS = base[0]; kB = base[1];
  steps.push(`${region}當地 8 小時起跳：小車 ${base[0]}／大車 ${base[1]}`);

  // 最遠點
  let far = O, farH = 0;
  // 山區的車程已經算在山區加價裡，這裡只看縣市之間的車程
  const cityH = (a, b) => (DIST[a.county] && DIST[a.county][b.county] !== undefined ? DIST[a.county][b.county] : 2);
  all.forEach(p => { const h = cityH(O, p); if (h > farH) { farH = h; far = p; } });
  const T = up05(farH);
  if (farH > 0.65) {
    let target = null, inc = 0;
    if (farH <= 1.25) inc = P(cfg,'跨一個縣市')[0];
    if (T >= 1.5) target = T < 2 ? 4800 : 5000 + (T - 2) * 1000;
    const byInc = kS + inc;
    const newS = Math.max(byInc, target || 0);
    if (newS > kS) {
      steps.push(target && target >= byInc
        ? `最遠到 ${far.name}，單程約 ${T} 小時 → 長途對照價：8 小時小車約 ${target}（台北台中台北 5000、台北苗栗台北 4800 這種距離為準，每多 1 小時單程 +1000）`
        : `最遠到 ${far.name}（單程約 ${T} 小時），跨一個縣市 +${inc}`);
      kB = kB + (newS - kS); kS = newS;
    }
  }
  // 其他經過的縣市
  const seen = new Set([O.county, E.county, far.county]);
  const extra = [];
  all.forEach(p => { if (!seen.has(p.county)) { seen.add(p.county); extra.push(p.county); } });
  if (extra.length) { const v = P(cfg,'跨一個縣市'); kS += v[0] * extra.length; kB += v[1] * extra.length; steps.push(`中途多跨 ${extra.join('、')}：每個縣市 +${v[0]}`); }
  // 異地出結
  if (E.county !== O.county) {
    const hOE = Math.min(2, up05(cityH(O, E)));
    if (hOE > 0) { kS += hOE * hr[0]; kB += hOE * hr[1]; steps.push(`異地出結（${O.name}出發、${E.name}結束）：以時數價最多算 2 小時，小車 +${hOE * hr[0]}／大車 +${hOE * hr[1]}；也可以說成「時間少 ${Math.ceil(hOE)} 小時、價格不變」`); }
  }
  // 山區
  if (mt.addS || mt.addB) { kS += mt.addS; kB += mt.addB; steps.push(`${mt.name} 山區／偏遠加價：+${mt.addS}／+${mt.addB}（沒有固定價，看車程再調）`); }
  const ea = endAddSteps(cfg, O, E);
  if (ea.s || ea.b) { kS += ea.s; kB += ea.b; steps.push(`起訖加價（不在正市區）：${ea.steps.join('、')}`); }
  if (ea.hints.length) notes.push(`${ea.hints.join('、')} 不在正市區，可能要再加 200～300（沒有算進去，請人工確認或用 Claude 估價）`);
  kS = r100(kS); kB = r100(kB);
  if (kB - kS < 1000) kB = kS + 1000;
  if (T >= 3.5 || all.length >= 5) notes.push('長途或景點多的行程，規則推算比較不準，建議按「複製給 Claude 估價」再確認。');
  [pS, pB] = paiFrom(kS, kB, false);
  return { kS, kB, pS, pB, steps, notes, local: false, T };
}

function estimatePoint(cfg, pts) {
  if (pts.length < 2) return null;
  const O = pts[0], E = pts[pts.length - 1];
  const steps = [];
  // 多點接送：照順序把每一段車程加起來
  let h = 0; for (let i = 1; i < pts.length; i++) h += hoursBetween(pts[i - 1], pts[i]);
  const T = Math.max(0.5, Math.round(h * 4) / 4);
  let kS = r100(700 + 1150 * T); let kB = r100(kS * 1.25);
  steps.push(`${pts.map(p => p.name).join(' → ')} 車程約 ${T} 小時：小車 ≈ 700 + 1150×${T} ＝ ${kS}，大車約小車 ×1.25 ＝ ${kB}`);
  const stops = pts.length - 2;
  if (stops > 0) steps.push(`中途停靠 ${stops} 個點（${pts.slice(1, -1).map(p => p.name).join('、')}），還沒另外加停靠費，請依公司習慣自行加`);
  const mt = pts.filter(p => p.kind === 'place' && p.extraH).map(p => p.name);
  if (mt.length) steps.push(`已含 ${mt.join('、')} 上山的車程`);
  const km = Math.round(T * 85);
  const pS = r100(kS * 0.72), pB = r100(kB * 0.68);
  steps.push(`公里參考：約 ${km} 公里，小車 14 元/公里 ≈ ${r100(km * 14)}、大車 19 元/公里 ≈ ${r100(km * 19)}`);
  return { kS, kB, pS, pB, steps, notes: [], T };
}

function hoursTable(cfg, est, nbt) {
  const hr = P(cfg,'每小時加價'), dn = P(cfg,'少2小時減價');
  const rows = [];
  if (nbt) {
    [['8小時','北北桃當地8小時'],['6小時','北北桃當地6小時'],['4小時','北北桃當地4小時']].forEach(([h,k]) => {
      const b = P(cfg,k), b8 = P(cfg,'北北桃當地8小時');
      rows.push([h, est.kS + (b[0]-b8[0]), est.kB + (b[1]-b8[1]), est.pS + (b[2]-b8[2]), est.pB + (b[3]-b8[3])]);
    });
    rows.splice(0, 0, ['10小時', est.kS + 2*hr[0], est.kB + 2*hr[1], est.pS + 2*hr[0], est.pB + 2*hr[1]]);
    return rows;
  }
  rows.push(['10小時', est.kS + 2*hr[0], est.kB + 2*hr[1], est.pS + 2*hr[0], est.pB + 2*hr[1]]);
  rows.push(['8小時', est.kS, est.kB, est.pS, est.pB]);
  rows.push(['6小時', est.kS - dn[0], est.kB - dn[1], est.pS - dn[0], est.pB - dn[1]]);
  rows.push(['4小時', est.kS - 2*dn[0], est.kB - 2*dn[1], est.pS - 2*dn[0], est.pB - 2*dn[1]]);
  return rows;
}

/* ---------- 派價表參考資料 ---------- */
function buildIndex(cfg, rows) {
  // rows: [機場,類型,地點,車型,時數,客報,派價]
  const groups = new Map();
  rows.forEach(r => {
    const key = [r[0], r[1], r[2], r[4]].join('|');
    let g = groups.get(key);
    if (!g) { g = { air: r[0], type: r[1], place: r[2], hours: r[4], cars: {} }; groups.set(key, g); }
    g.cars[r[3]] = { kb: r[5], pai: r[6] };
  });
  const list = [...groups.values()];
  list.forEach(g => { g.pts = extractPlaces(cfg, (g.air ? g.air + ' ' : '') + g.place); g.counties = g.pts.map(p => p.county); });
  return list;
}
function findRefs(cfg, index, trip, pts, limit) {
  limit = limit || 8;
  if (!pts.length) return [];
  const qNames = new Set(pts.map(p => p.name)), qCounties = new Set(pts.map(p => p.county));
  const O = pts[0], E = pts[pts.length - 1];
  const wantType = { '包車':'計時包車','點對點':'點對點','接送機':'接送機','多日':'多日包車' }[trip.type];
  const scored = index.map(g => {
    if (!g.pts.length) return null;
    let s = 0;
    if (g.type === wantType) s += 4; else if (wantType === '點對點' && (g.type === '基隆港' || g.type === '接送機')) s += 2; else if (wantType === '接送機' && g.type === '點對點') s += 1; else s -= 3;
    const gNames = new Set(g.pts.map(p => p.name)), gC = new Set(g.counties);
    let nameHit = 0; qNames.forEach(n => { if (gNames.has(n)) nameHit++; });
    let cHit = 0; qCounties.forEach(c => { if (gC.has(c)) cHit++; });
    s += nameHit * 3 + cHit * 1.5;
    s -= Math.max(0, gC.size - qCounties.size) * 1.5;
    const gO = g.pts[0], gE = g.pts[g.pts.length - 1];
    if (gO.county === O.county) s += 2;
    if (gE.county === E.county) s += 2;
    if (gO.name === O.name && gE.name === E.name) s += 2;
    if (wantType === '計時包車' && /^8小時$/.test(g.hours)) s += 1;
    return s > 5 ? { g, s } : null;
  }).filter(Boolean);
  scored.sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map(x => x.g);
}


/* 派價表有「一模一樣」的行程（同起訖、同經過、8 小時）就直接用表上價格 */
function useExactRef(cfg, index, pts, out) {
  const O = pts[0], E = pts[pts.length - 1];
  // 中途是順路經過的縣市（例如 台中→苗栗→台北 的苗栗）視為同一條路線
  const core = pts.filter((p, i) => i === 0 || i === pts.length - 1 ||
    !(p.kind === 'county' && O.county !== E.county && hoursBetween(O, p) + hoursBetween(p, E) - hoursBetween(O, E) <= 0.25));
  const keys = [pts.map(p => p.name).join('>'), core.map(p => p.name).join('>')];
  const num = v => { const m = String(v || '').replace(/\s/g, '').match(/\d{3,5}/); return m ? +m[0] : null; };
  const cands = index.filter(g => g.type === '計時包車' && String(g.hours).replace(/\s/g, '') === '8小時' &&
    !/[（(]/.test(g.place) && keys.includes(g.pts.map(p => p.name).join('>')) &&
    ((g.cars['大車'] && num(g.cars['大車'].kb)) || (g.cars['小車'] && num(g.cars['小車'].kb))));
  if (!cands.length) return;
  const g = cands[0];
  const B = g.cars['大車'] || {}, S = g.cars['小車'] || {};
  let kB = num(B.kb), kS = num(S.kb), pB = num(B.pai), pS = num(S.pai);
  if (kB && !kS) kS = kB - 1000; if (kS && !kB) kB = kS + 1000;
  if (pB && !pS) pS = pB - 1000; if (pS && !pB) pB = pS + 1000;
  const e = out.est, old = `小車 ${e.kS}／大車 ${e.kB}`;
  e.kS = kS; e.kB = kB;
  if (pS && pB) { e.pS = pS; e.pB = pB; }
  else { const pf = paiFrom(kS, kB, e.local); e.pS = pf[0]; e.pB = pf[1]; }
  e.steps.unshift(`✅ 派價表有一模一樣的行程「${g.place}」8 小時：直接用表上價格 小車 ${kS}／大車 ${kB}` + (pS && pB ? `（派 ${pS}／${pB}）` : '') + `。規則推算是 ${old}，僅供參考`);
  e.exact = g.place;
  out.table = hoursTable(cfg, e, e.local);
}

/* ---------- 對外：一次跑完 ---------- */
function run(cfg, index, trip, override) {
  override = override || {};
  let pts = trip.places;
  if (override.origin || override.end || override.via) {
    const toPts = s => extractPlaces(cfg, s || '');
    const o = toPts(override.origin)[0] || pts[0];
    const e = toPts(override.end)[0] || pts[pts.length - 1];
    const v = override.via !== undefined ? toPts(override.via) : pts.slice(1, -1);
    pts = [o, ...v, e].filter(Boolean);
  }
  const type = override.type || trip.type;
  const out = { type, pts, est: null, table: null, refs: [], notes: [], days: [] };
  if (type === '多日') {
    const days = trip.days.length ? trip.days : [{ line: '整趟', places: pts }];
    // 多日：司機不用空車回，價格比單日平；從每天 6500（大車）起，長途、深山再加
    const mb = P(cfg, '多日大車每天起價')[0] || 6500;
    days.forEach(d => {
      const ps = d.places; if (!ps.length) return;
      const O = ps[0];
      let farH = 0; ps.forEach(p => { const h = DIST[O.county] ? DIST[O.county][p.county] : 0; if (h > farH) farH = h; });
      const deep = ps.some(p => p.kind === 'place' && p.addB >= 1000);
      let kB = mb, why = [`多日大車每天 10 小時起價 ${mb}`];
      if (farH >= 2) { kB += 500; why.push(`當天跑超過 2 小時車程 +500`); }
      if (farH >= 3.5) { kB += 500; why.push(`當天長途（約 ${up05(farH)} 小時）再 +500，⚠ 這種長途建議按「複製給 Claude 估價」再確認`); }
      if (deep) { kB += 500; why.push('深山 +500'); }
      const kS = kB - 1000;
      out.days.push({ line: d.line, kS, kB, pS: kS - 1200, pB: kB - 1200, steps: why });
    });
    out.notes.push('多日包車每天 10 小時；公司多日參考價：九人車每天 6500～7500（五人車約少 1000），超時每小時 500，用時可前後天挪用（每天不超過 +2 小時），報價全含、司機食宿自理、停車費與車輛門票實付實銷。派價參考：每天約客報 −1200。');
  } else if (type === '包車') {
    out.est = estimateCharter(cfg, pts);
    if (out.est) out.table = hoursTable(cfg, out.est, out.est.local);
  } else {
    out.est = estimatePoint(cfg, pts);
    if (type === '接送機') out.notes.push('接送機以派價表的機場價格為準，下面推算只是沒有資料時的大概值；桃園=桃園機場、台北=松山、台中=台中機場、高雄=小港可以互相參考。');
  }
  if (out.est) out.notes.push(...out.est.notes);
  // 折返跑：路線比直接走多繞，或行程寫了「折返」
  if (pts.length >= 3 && type !== '多日') {
    const O = pts[0], E = pts[pts.length - 1];
    let path = 0; for (let i = 1; i < pts.length; i++) path += hoursBetween(pts[i - 1], pts[i]);
    let direct;
    if (O.county === E.county) { let far = 0; pts.forEach(p => { far = Math.max(far, hoursBetween(O, p)); }); direct = far * 2; }
    else direct = hoursBetween(O, E);
    const extra = path - direct;
    if (extra >= 0.5 || /折返/.test(trip.text || '')) {
      const n = Math.max(1, Math.round(extra / 1.2));
      out.notes.push(`⚠ 可能是折返跑（路線多繞約 ${Math.max(0, Math.round(extra * 10) / 10)} 小時）：折返跑 +500 起，跨一個縣市約 +500、跨兩個縣市約 +1000，這裡建議 +${Math.min(n, 3) * 500}，沒有算進價格，請人工核算或用 Claude 估價。`);
    }
  } else if (/折返/.test(trip.text || '')) out.notes.push('⚠ 行程有寫折返跑：+500 起（跨一個縣市約 +500、跨兩個縣市約 +1000），沒有算進價格，請人工核算。');
  const lny = lunarNewYear(trip.date);
  if (lny) out.notes.push(`⚠ 日期在過年加價期間（${lny.start.getMonth()+1}/${lny.start.getDate()}～${lny.end.getMonth()+1}/${lny.end.getDate()}），請參考網站過年價格與派價表的「過年」派價。`);
  out.refs = findRefs(cfg, index, { type }, pts);
  if (type === '包車' && out.est) useExactRef(cfg, index, pts, out);
  return out;
}

const API = { DEFAULT_END_ADDS, makeConfig, parseTrip, run, buildIndex, extractPlaces, hoursBetween, lunarNewYear, DEFAULT_PARAMS, DEFAULT_PLACES };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.QuoteEngine = API;
})(this);
