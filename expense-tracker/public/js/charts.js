// Native SVG charts (no external library needed): donut/pie (REQ 4.5-1) and bar/line trend (REQ 4.5-2).
import { esc, inr, inrShort, monthLabel } from './ui.js';

export const PALETTE = ['#0E5E56', '#F2B230', '#E2725B', '#4B5BA8', '#8DB38B', '#8E5A8A', '#4C9BC0', '#B88A5B', '#6F7F8C', '#C75B9B'];

let tip;
function tooltip(container) {
  if (container.dataset.tipBound) return;
  container.dataset.tipBound = '1';
  container.style.position = 'relative';
  const show = (e) => {
    const t = e.target.closest('[data-tip]');
    if (!t) { tip?.remove(); tip = null; return; }
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; container.appendChild(tip); }
    tip.innerHTML = t.dataset.tip;
    const box = container.getBoundingClientRect();
    tip.style.left = Math.min(Math.max(e.clientX - box.left, 70), box.width - 70) + 'px';
    tip.style.top = (e.clientY - box.top - 12) + 'px';
  };
  container.addEventListener('pointermove', show);
  container.addEventListener('pointerleave', () => { tip?.remove(); tip = null; });
}

/** Donut chart + legend. data: [{name,total,percent}] */
export function donut(container, data) {
  const R = 70, C = 2 * Math.PI * R, total = data.reduce((a, d) => a + d.total, 0);
  let offset = 0;
  const arcs = data.map((d, i) => {
    const len = (d.total / total) * C;
    const el = `<circle class="arc" cx="100" cy="100" r="${R}" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="34"
      stroke-dasharray="${Math.max(0, len - 1.5)} ${C - Math.max(0, len - 1.5)}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"
      data-tip="<b>${esc(d.name)}</b><br>${inr(d.total)} &middot; ${d.percent}%"/>`;
    offset += len;
    return el;
  }).join('');
  container.innerHTML = `<div class="donut-wrap">
    <svg viewBox="0 0 200 200" role="img" aria-label="Spending by category, total ${inr(total)}">${arcs}
      <text x="100" y="95" text-anchor="middle" class="donut-label">Total spent</text>
      <text x="100" y="116" text-anchor="middle" class="donut-total">${inrShort(total)}</text></svg>
    <ul class="legend">${data.map((d, i) => `<li><span class="dot" style="background:${PALETTE[i % PALETTE.length]}"></span><span class="lg-name">${esc(d.name)}</span><span class="lg-val">${inr(d.total)}</span><span class="lg-pct">${d.percent}%</span></li>`).join('')}</ul></div>`;
  tooltip(container);
}

/** Month-wise trend. mode: 'bar' | 'line'. data: [{month,expense,income}] */
export function trend(container, data, mode = 'bar') {
  const W = 640, H = 290, L = 56, Rr = 16, T = 16, B = 38;
  const max = Math.max(1, ...data.flatMap((d) => [d.expense, d.income]));
  const step = niceStep(max / 4);
  const top = step * Math.ceil(max / step);
  const x0 = L, x1 = W - Rr, y0 = H - B, y1 = T;
  const sy = (v) => y0 - (v / top) * (y0 - y1);
  const band = (x1 - x0) / data.length;
  const short = (m) => monthLabel(m, { month: 'short', year: data.length > 8 ? '2-digit' : undefined });

  let grid = '';
  for (let v = 0; v <= top + 1e-6; v += step) grid += `<line class="grid" x1="${x0}" x2="${x1}" y1="${sy(v)}" y2="${sy(v)}"/><text class="axis" x="${x0 - 8}" y="${sy(v) + 4}" text-anchor="end">${compact(v)}</text>`;
  const labels = data.map((d, i) => `<text class="axis" x="${x0 + band * (i + 0.5)}" y="${H - 14}" text-anchor="middle">${short(d.month)}</text>`).join('');
  const tipFor = (d) => `<b>${monthLabel(d.month)}</b><br>Spent ${inr(d.expense)}<br>Income ${inr(d.income)}`;

  let marks = '';
  if (mode === 'bar') {
    const bw = Math.min(26, band * 0.34);
    marks = data.map((d, i) => {
      const cx = x0 + band * (i + 0.5);
      return `<g data-tip="${tipFor(d)}"><rect x="${x0 + band * i}" y="${y1}" width="${band}" height="${y0 - y1}" fill="transparent"/>
        <rect class="bar-e" x="${cx - bw - 1}" y="${sy(d.expense)}" width="${bw}" height="${Math.max(0, y0 - sy(d.expense))}" rx="3"/>
        <rect class="bar-i" x="${cx + 1}" y="${sy(d.income)}" width="${bw}" height="${Math.max(0, y0 - sy(d.income))}" rx="3"/></g>`;
    }).join('');
  } else {
    const pts = (k) => data.map((d, i) => `${x0 + band * (i + 0.5)},${sy(d[k])}`).join(' ');
    const area = `${x0 + band * 0.5},${y0} ${pts('expense')} ${x0 + band * (data.length - 0.5)},${y0}`;
    marks = `<polygon class="area-e" points="${area}"/><polyline class="line-i" points="${pts('income')}"/><polyline class="line-e" points="${pts('expense')}"/>` +
      data.map((d, i) => { const cx = x0 + band * (i + 0.5);
        return `<g data-tip="${tipFor(d)}"><rect x="${x0 + band * i}" y="${y1}" width="${band}" height="${y0 - y1}" fill="transparent"/><circle class="dot-i" cx="${cx}" cy="${sy(d.income)}" r="3.5"/><circle class="dot-e" cx="${cx}" cy="${sy(d.expense)}" r="4.5"/></g>`; }).join('');
  }
  container.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="trend" role="img" aria-label="Monthly spending and income">${grid}${marks}${labels}</svg>
    <div class="chart-key"><span><i class="k-e"></i>Spent</span><span><i class="k-i"></i>Income</span></div>`;
  tooltip(container);
}

function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}
const compact = (v) => v >= 100000 ? `${+(v / 100000).toFixed(1)}L` : v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : String(v);
