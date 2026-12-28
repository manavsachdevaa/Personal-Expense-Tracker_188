'use strict';
// Tiny dependency-free PDF writer (A4, Helvetica) - enough for the summary report (REQ 4.6-2).
const esc = (s) => String(s)
  .replace(/\u20B9/g, 'Rs.')
  .replace(/[^\x20-\x7E]/g, '?')
  .replace(/[\\()]/g, '\\$&');
const rgb = (c) => c.map((x) => (x / 255).toFixed(3)).join(' ');

class Pdf {
  constructor() { this.pages = []; this.newPage(); }
  newPage() { this.cur = []; this.pages.push(this.cur); this.y = 800; }
  text(x, y, s, { size = 10, bold = false, color = [30, 40, 50] } = {}) {
    this.cur.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${x} ${y} Td (${esc(s)}) Tj ET`);
  }
  textRight(xRight, y, s, o = {}) {
    const w = String(esc(s)).length * (o.size || 10) * 0.5;
    this.text(Math.max(0, xRight - w), y, s, o);
  }
  rect(x, y, w, h, color) { this.cur.push(`${rgb(color)} rg ${x} ${y} ${w} ${h} re f`); }
  build() {
    const total = this.pages.length;
    const objs = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    const kids = [];
    this.pages.forEach((ops, i) => {
      const pageId = 5 + i * 2, contentId = pageId + 1;
      const footer = `BT /F1 8 Tf 0.5 0.55 0.6 rg 40 24 Td (${esc(`Kharcha - Personal Expense Tracker    Page ${i + 1} of ${total}`)}) Tj ET`;
      const stream = [...ops, footer].join('\n');
      objs[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`;
      objs[contentId] = `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`;
      kids.push(`${pageId} 0 R`);
    });
    objs[2] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${total} >>`;
    let out = '%PDF-1.4\n';
    const offsets = [];
    for (let i = 1; i < objs.length; i++) {
      offsets[i] = Buffer.byteLength(out, 'latin1');
      out += `${i} 0 obj\n${objs[i]}\nendobj\n`;
    }
    const xref = Buffer.byteLength(out, 'latin1');
    out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
    for (let i = 1; i < objs.length; i++) out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(out, 'latin1');
  }
}
module.exports = { Pdf };
