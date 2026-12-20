// Sends via Resend (resend.com, free tier). Set RESEND_API_KEY and EMAIL_FROM in env.
export async function sendEmail(to, subject, html) {
  if (!process.env.RESEND_API_KEY) { console.warn('RESEND_API_KEY missing, email skipped'); return false; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, html }),
  });
  return r.ok;
}
