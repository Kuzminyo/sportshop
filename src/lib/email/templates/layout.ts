/**
 * Shared dark-themed email layout — wraps content with header/footer.
 * Uses inline styles only (most email clients strip <style> tags or block external CSS).
 */
export function layout(opts: {
  preview: string;
  title: string;
  bodyHtml: string;
  ctaHref?: string;
  ctaLabel?: string;
}): string {
  const BG = "#0a0a0a";
  const SURFACE = "#121212";
  const BORDER = "#262626";
  const TEXT = "#f5f5f5";
  const MUTED = "#a1a1aa";
  const ACCENT = "#d7fc03";
  const ACCENT_FG = "#0a0a0a";
  const APP_URL =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000";

  return `<!doctype html>
<html lang="uk">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escape(opts.title)}</title>
  </head>
  <body style="margin:0;padding:0;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${TEXT};">
    <span style="display:none !important;visibility:hidden;color:transparent;height:0;width:0;overflow:hidden;mso-hide:all;">
      ${escape(opts.preview)}
    </span>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${BG};">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;background:${SURFACE};border:1px solid ${BORDER};border-radius:24px;overflow:hidden;">
            <!-- Header -->
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid ${BORDER};text-align:center;">
                <a href="${APP_URL}" style="display:inline-block;text-decoration:none;color:${TEXT};font-family:'Oswald',Impact,sans-serif;font-weight:700;font-size:24px;letter-spacing:1px;text-transform:uppercase;">
                  SPORT<span style="color:${ACCENT};">SHOP</span>
                </a>
              </td>
            </tr>
            <!-- Title -->
            <tr>
              <td style="padding:32px 32px 8px;">
                <h1 style="margin:0;font-family:'Oswald',Impact,sans-serif;font-weight:700;font-size:32px;line-height:1.1;letter-spacing:0.5px;text-transform:uppercase;color:${TEXT};">
                  ${opts.title}
                </h1>
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="padding:8px 32px 24px;font-size:15px;line-height:1.55;color:${TEXT};">
                ${opts.bodyHtml}
              </td>
            </tr>
            ${
              opts.ctaHref && opts.ctaLabel
                ? `<tr>
                    <td style="padding:8px 32px 32px;">
                      <a href="${opts.ctaHref}" style="display:inline-block;background:${ACCENT};color:${ACCENT_FG};padding:14px 28px;border-radius:9999px;text-decoration:none;font-weight:700;font-size:13px;letter-spacing:1.5px;text-transform:uppercase;">
                        ${opts.ctaLabel}
                      </a>
                    </td>
                  </tr>`
                : ""
            }
            <!-- Footer -->
            <tr>
              <td style="padding:24px 32px;border-top:1px solid ${BORDER};text-align:center;color:${MUTED};font-size:12px;">
                © ${new Date().getFullYear()} SPORTSHOP. Всі права захищені.<br/>
                Україна · Доставка по всій країні
              </td>
            </tr>
          </table>
          <p style="margin:16px auto 0;max-width:560px;text-align:center;color:${MUTED};font-size:11px;line-height:1.5;">
            Ви отримали цей лист тому, що зробили замовлення в SPORTSHOP.<br/>
            Питання? Напишіть нам — просто дайте відповідь на цей лист.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function escape(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
