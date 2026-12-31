// Saat build di Vercel: ubah URL preview link jadi URL lengkap (wajib untuk WhatsApp dll).
import { readFileSync, writeFileSync } from 'node:fs';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
if (host) {
  for (const file of ['tiktokenhancer/index.html', 'tiktokenhancer/analytics/index.html']) {
    const html = readFileSync(file, 'utf8').replace(
      /((?:property="og:(?:url|image)"|name="twitter:image") content=")\//g,
      `$1https://${host}/`
    );
    writeFileSync(file, html);
  }
}
