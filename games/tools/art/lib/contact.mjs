// Contact sheets for the owner: every asset of a game and category at true relative scale on
// mid-grey and on night blue, numbered so a reply such as "ok all except 3 7" can be parsed,
// failing assets first with their check codes, image-made and code-made candidates of one id side
// by side. Tiles are shown 3x3, strips as 4 copies. A second sheet shows edges enlarged 2x on
// near-black and near-white. Optional canaries (a known-bad copy, about 1 in 20) measure whether
// review is catching defects; their answer key goes to tmp/, never into the committed sheet.
import { canvas, fillRect, over, label, scaleTo, zoom } from './draw.mjs';
import { hexToRgb, crop, alphaBounds, clone } from './raster.mjs';
import { rng } from './fixtures.mjs';

const PAD = 16, CAPTION = 34, TITLE = 44;

function tiled(e) {
  if (e.kind === 'tile') {
    const t = { w: e.img.w * 3, h: e.img.h * 3, data: new Uint8Array(e.img.w * 3 * e.img.h * 3 * 4) };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (let y = 0; y < e.img.h; y++) t.data.set(e.img.data.subarray(y * e.img.w * 4, (y + 1) * e.img.w * 4), ((j * e.img.h + y) * t.w + i * e.img.w) * 4);
    return t;
  }
  if (e.kind === 'strip') {
    const t = { w: e.img.w * 4, h: e.img.h, data: new Uint8Array(e.img.w * 4 * e.img.h * 4) };
    for (let i = 0; i < 4; i++) for (let y = 0; y < e.img.h; y++) t.data.set(e.img.data.subarray(y * e.img.w * 4, (y + 1) * e.img.w * 4), (y * t.w + i * e.img.w) * 4);
    return t;
  }
  return e.img;
}

// A scripted defect for a canary: a painted soft shadow under the object.
function corrupt(img) {
  const out = clone(img), b = alphaBounds(img, 128);
  const cx = b.x + b.w / 2, cy = b.y + b.h - 1, rx = b.w * 0.55, ry = Math.max(3, b.h * 0.08);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (q >= 1) continue;
    const p = (y * out.w + x) * 4, sa = 0.45 * (1 - q), a = out.data[p + 3] / 255;
    const na = sa + a * (1 - sa);
    for (let c = 0; c < 3; c++) out.data[p + c] = Math.round((out.data[p + c] * a * (1 - sa) + 20 * sa) / (na || 1));
    out.data[p + 3] = Math.round(na * 255);
  }
  return out;
}

// entries: { id, source: 'image'|'code', version, img, kind, view, failures: [check], warnings: [] }
export async function contactSheet(entries, { game, category, date, cfg, canaries = true }) {
  const list = entries.map((e) => ({ ...e }));
  // Failing first, then by id, image before code so the two candidates of one id sit together.
  list.sort((a, b) => (b.failures.length > 0) - (a.failures.length > 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) || (a.source < b.source ? 1 : -1));
  const key = [];
  if (canaries && list.length >= 10) {
    const R = rng([...`${game}${category}${date}`].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) >>> 0);
    const count = Math.max(1, Math.round(list.length / 20));
    for (let k = 0; k < count; k++) {
      const pool = list.filter((e) => e.kind === 'sprite' && !e.failures.length && !e.canary);
      if (!pool.length) break;
      const src = pool[Math.floor(R() * pool.length)];
      const at = 1 + Math.floor(R() * list.length);
      list.splice(at, 0, { ...src, img: corrupt(src.img), canary: true, failures: [], warnings: [] });
    }
  }
  list.forEach((e, i) => { e.n = i + 1; if (e.canary) key.push({ n: e.n, copyOf: e.id, defect: 'painted soft shadow' }); });

  const maxW = cfg.contact.maxWidth;
  // True relative size: every entry is shown at the sheet's highest texel density.
  const refTpm = Math.max(...list.map((e) => e.texelsPerMetre || 1));
  const shown = await Promise.all(list.map(async (e) => {
    const t = tiled(e), k = refTpm / (e.texelsPerMetre || refTpm);
    return { e, img: k === 1 ? t : await scaleTo(t, Math.round(t.w * k), Math.round(t.h * k)) };
  }));
  const widest = Math.max(...shown.map((s) => s.img.w));
  const s = Math.min(1, (maxW - 2 * PAD) / widest);
  const scaled = await Promise.all(shown.map(async (x) => ({ ...x, img: await scaleTo(x.img, Math.max(1, Math.round(x.img.w * s)), Math.max(1, Math.round(x.img.h * s))) })));
  // Rows: objects stand on one baseline per row (true relative size, common ground line).
  const rows = [];
  let cur = [], x = PAD;
  for (const it of scaled) {
    const cw = Math.max(it.img.w, 150) + PAD;
    if (cur.length && x + cw > maxW) { rows.push(cur); cur = []; x = PAD; }
    cur.push({ ...it, x, cw }); x += cw;
  }
  if (cur.length) rows.push(cur);
  const rowH = rows.map((r) => Math.max(...r.map((it) => it.img.h)) + CAPTION + PAD);
  const panelH = rowH.reduce((a, b) => a + b, 0) + PAD;
  const W = Math.min(maxW, Math.max(900, ...rows.map((r) => r[r.length - 1].x + r[r.length - 1].cw + PAD))), H = TITLE + panelH * 2 + 30;
  const sheet = canvas(W, H, [24, 26, 32]);
  await label(sheet, `${game} / ${category} / ${date}   texel scale ${s < 1 ? s.toFixed(3) : '1'}   ${list.length} cells`, PAD, 12, { size: 15, bold: true });
  for (const [pi, bgHex] of [[0, cfg.contact.grey], [1, cfg.contact.night]]) {
    const bg = hexToRgb(bgHex), top = TITLE + pi * panelH;
    fillRect(sheet, 0, top, W, panelH, bg);
    const ink = pi === 0 ? [20, 20, 24] : [214, 218, 228];
    let y = top + PAD;
    for (let r = 0; r < rows.length; r++) {
      const base = y + rowH[r] - CAPTION - PAD;
      fillRect(sheet, PAD, base, W - 2 * PAD, 1, ink, 0.25); // the shared ground line
      for (const it of rows[r]) {
        const ox = it.x + Math.round((Math.max(it.img.w, 150) - it.img.w) / 2);
        over(sheet, it.img, ox, base - it.img.h);
        const e = it.e;
        const ok = !e.failures.length;
        const tag = `${e.n}  ${e.id}`;
        await label(sheet, tag, it.x, base + 6, { size: 12, rgb: ink, bold: true });
        const sub = `${e.source === 'code' ? 'code' : `image v${e.version ?? '?'}`}  ${ok ? (e.warnings.length ? 'PASS, warnings' : 'PASS') : 'FAIL ' + e.failures.map((f) => f.split(':')[0]).filter((v, i, a) => a.indexOf(v) === i).join(',')}`;
        await label(sheet, sub, it.x, base + 21, { size: 11, rgb: ok ? ink : [214, 64, 52] });
      }
      y += rowH[r];
    }
  }
  await label(sheet, 'Reply with: ok all except <numbers>, then reasons such as "7: feet float". Numbers refer to this sheet only.', PAD, H - 24, { size: 12 });
  return { sheet, key, order: list.map((e) => ({ n: e.n, id: e.id, source: e.source, canary: !!e.canary })) };
}

// Edge close-ups: a 2x nearest-neighbour crop of each sprite's upper silhouette on near-black and
// near-white, where halos, dark fringes and key residue show.
export async function edgeSheet(entries, { game, category, date }) {
  const cells = [];
  for (const e of entries.filter((x) => x.kind !== 'tile')) {
    const b = alphaBounds(e.img, 1);
    if (!b) continue;
    const cw = Math.min(110, e.img.w), ch = Math.min(80, e.img.h);
    const cx = Math.max(0, Math.min(e.img.w - cw, b.x + Math.round(b.w / 2) - (cw >> 1)));
    cells.push({ e, img: zoom(crop(e.img, cx, Math.max(0, b.y - 4), cw, ch), 2) });
  }
  const cellW = 220 * 2 + PAD * 3, cellH = 160 + CAPTION;
  const perRow = 3, rowsN = Math.ceil(cells.length / perRow) || 1;
  const sheet = canvas(cellW * perRow + PAD, TITLE + rowsN * (cellH + PAD), [24, 26, 32]);
  await label(sheet, `${game} / ${category} / ${date}   edges at 2x on near-black and near-white`, PAD, 12, { size: 15, bold: true });
  for (let i = 0; i < cells.length; i++) {
    const x0 = PAD + (i % perRow) * cellW, y0 = TITLE + Math.floor(i / perRow) * (cellH + PAD);
    fillRect(sheet, x0, y0, 220, 160, [10, 10, 12]);
    fillRect(sheet, x0 + 220 + PAD, y0, 220, 160, [245, 245, 245]);
    over(sheet, cells[i].img, x0, y0);
    over(sheet, cells[i].img, x0 + 220 + PAD, y0);
    await label(sheet, `${cells[i].e.id}  ${cells[i].e.source === 'code' ? 'code' : 'image'}`, x0, y0 + 166, { size: 12, bold: true });
  }
  return sheet;
}

// The check command's proof image: the cut-out over mid-grey, night blue and white, plus alpha.
export async function checkProof(cut, title, lines, cfg) {
  const s = Math.min(1, 360 / Math.max(cut.w, cut.h));
  const img = await scaleTo(cut, Math.max(1, Math.round(cut.w * s)), Math.max(1, Math.round(cut.h * s)));
  const cellW = img.w + 2 * PAD, W = cellW * 4 + PAD, H = TITLE + img.h + 2 * PAD + 20 + lines.length * 16 + PAD;
  const sheet = canvas(W, H, [24, 26, 32]);
  await label(sheet, title, PAD, 12, { size: 15, bold: true });
  const grounds = [['mid-grey', hexToRgb(cfg.contact.grey)], ['night blue', hexToRgb(cfg.contact.night)], ['white', [255, 255, 255]], ['alpha', [0, 0, 0]]];
  for (let i = 0; i < 4; i++) {
    const x0 = PAD + i * cellW, y0 = TITLE;
    fillRect(sheet, x0, y0, cellW - PAD, img.h + 2 * PAD, grounds[i][1]);
    if (i < 3) over(sheet, img, x0 + PAD / 2, y0 + PAD);
    else {
      const a = { w: img.w, h: img.h, data: new Uint8Array(img.data.length) };
      for (let p = 0; p < img.w * img.h; p++) { const v = img.data[p * 4 + 3]; a.data[p * 4] = a.data[p * 4 + 1] = a.data[p * 4 + 2] = v; a.data[p * 4 + 3] = 255; }
      over(sheet, a, x0 + PAD / 2, y0 + PAD);
    }
    await label(sheet, grounds[i][0], x0, y0 + img.h + 2 * PAD + 2, { size: 11 });
  }
  let y = TITLE + img.h + 2 * PAD + 22;
  for (const l of lines) { await label(sheet, l.text, PAD, y, { size: 11, rgb: l.bad ? [235, 96, 80] : [205, 208, 216] }); y += 16; }
  return sheet;
}
