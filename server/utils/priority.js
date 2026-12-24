const BASE = { Low: 10, Medium: 25, High: 40, Critical: 55 };
export function suggest(doc, confirmations = 0) {
  const open = !['Resolved', 'Rejected'].includes(doc.status);
  const hours = (Date.now() - doc.createdAt) / 36e5;
  const parts = [
    [BASE[doc.severity], `${doc.severity} reported severity`],
    [Math.min(confirmations * 5, 25), `${confirmations} community confirmation(s)`],
    [open ? Math.min(Math.floor(hours / 6), 15) : 0, `open for ${Math.floor(hours)} hour(s)`],
    [doc.category === 'Residential Area Flooding' ? 5 : 0, 'homes may be affected']
  ].filter(p => p[0] > 0);
  const score = parts.reduce((s, p) => s + p[0], 0);
  const level = score >= 65 ? 'Critical' : score >= 45 ? 'High' : score >= 25 ? 'Medium' : 'Low';
  return { score, level, reasons: parts.map(([n, text]) => `${text} (+${n})`), hours };
}
