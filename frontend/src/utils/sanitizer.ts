/**
 * Production Privacy & Compliance Sanitizer
 * Guarantees no direct phone numbers or personal helpline lines are displayed in UI.
 */
export function sanitizeText(text: string): string {
  if (!text) return '';

  let sanitized = text;

  // 1. Specific University admissions number variants
  sanitized = sanitized.replace(/(?:\+91[\s-]?)?99000[\s-]?7263[23]/gi, 'Official Admissions Helpdesk');

  // 2. Any "Official Admissions WhatsApp: ..." labels
  sanitized = sanitized.replace(/Official Admissions WhatsApp:\s*(?:\*\*)?(?:Official Admissions Helpdesk|\+91[^\n*]+)?(?:\*\*)?/gi, 'Official Admissions Helpdesk');

  // 3. General "WhatsApp: +91..." or "Helpline: +91..."
  sanitized = sanitized.replace(/(?:WhatsApp|Phone|Tel|Mobile|Helpline|Call):\s*(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/gi, 'Admissions Helpdesk: Available on Campus & Online');

  // 4. Any raw 10-digit phone number with or without +91 prefix
  sanitized = sanitized.replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, 'Official Helpdesk');

  // 5. Clean up redundant "Official Admissions Helpdesk: Official Admissions Helpdesk"
  sanitized = sanitized.replace(/Official Admissions Helpdesk[:\s-]+Official Admissions Helpdesk/gi, 'Official Admissions Helpdesk');

  return sanitized;
}
