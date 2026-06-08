import { Resend } from "resend";

/**
 * Lazy Resend client.
 * If RESEND_API_KEY isn't set, sendEmail no-ops with a console warning —
 * the rest of the app keeps working in local dev without email.
 */
let resend: Resend | null = null;
function getClient(): Resend | null {
  if (resend) return resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  resend = new Resend(key);
  return resend;
}

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
};

export async function sendEmail(input: SendEmailInput): Promise<
  { ok: true; id: string } | { ok: false; reason: string }
> {
  const client = getClient();
  if (!client) {
    console.warn(
      "[email] RESEND_API_KEY missing — skipping send to",
      input.to,
    );
    return { ok: false, reason: "NO_API_KEY" };
  }

  const from = process.env.EMAIL_FROM ?? "SPORTSHOP <onboarding@resend.dev>";
  const replyTo =
    input.replyTo ?? process.env.EMAIL_REPLY_TO ?? undefined;

  try {
    const { data, error } = await client.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo,
    });
    if (error) {
      console.error("[email] send failed:", error);
      return { ok: false, reason: error.message ?? "RESEND_ERROR" };
    }
    return { ok: true, id: data?.id ?? "" };
  } catch (e) {
    console.error("[email] threw:", e);
    return {
      ok: false,
      reason: e instanceof Error ? e.message : "UNKNOWN",
    };
  }
}
