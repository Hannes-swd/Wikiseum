// Öffentliche Einstellungen für die Seite (nur Werte, die ohnehin im Browser landen dürfen).
export default function handler(req, res) {
  const clerkPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || null;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ clerkPublishableKey }));
}
