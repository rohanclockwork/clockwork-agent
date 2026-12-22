// Strips personal details from a chat message before it is logged (18 Dec 2026).
// We keep what people ask about, never who they are: no names, phone numbers, emails, UPI IDs,
// addresses, pincodes, order numbers or long numbers. No IP, device or visitor ID is ever logged.

const RULES = [
  // emails and UPI IDs (name@bank)
  [/[\w.+-]+@[\w-]+(\.[\w-]+)*/g, '[email/upi]'],
  // phone numbers: +91 98765 43210, 098765-43210, 9876543210
  [/(\+?\d[\d\s().-]{8,}\d)/g, '[number]'],
  // order numbers: #1043, order 1043, order no. 1043
  [/#\s?\d{3,}/g, '[order]'],
  [/\b(order|awb|tracking|invoice)\s*(no\.?|number|id|#)?\s*[:\-]?\s*(?=[A-Z-]*\d)[A-Z0-9-]{4,}/gi, '$1 [order]'],  // 22 Dec: needs a digit, so 'order hasn't' is left alone
  // Indian pincodes and any other run of 5+ digits
  [/\b\d{5,}\b/g, '[number]'],
  // "my name is Priya", "I am Rahul Sharma", "this is Neha"
  [/\b([Mm]y name is|[Mm]y name's|[Ii] am|[Ii]'m|[Tt]his is|[Nn]ame:)\s+([A-Z][a-z]+)(\s+[A-Z][a-z]+)?/g, '$1 [name]'],
  // addresses: "flat 12", "house no 4B", "sector 21", "street", "road", "nagar", "colony"
  [/\b(flat|house|h\.? ?no\.?|plot|sector|apartment)\b[^,.;\n]{0,40}/gi, '[address]'],
  [/\b[\w-]+\s+(road|rd|street|st|marg|nagar|colony|layout|enclave|vihar|lane)\b/gi, '[address]'],
];

export function redact(text, max = 400) {
  let t = String(text || '').replace(/\s+/g, ' ').trim();
  for (const [re, to] of RULES) t = t.replace(re, to);
  return t.length > max ? t.slice(0, max) + '…' : t;
}
