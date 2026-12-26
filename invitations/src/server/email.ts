import nodemailer from "nodemailer";
import { site } from "@/config/site";
import type { Lang } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { EmailKind } from "@/generated/prisma/client";
import { db } from "./db";
import { env } from "./env";
import { getSettings } from "./settings";
import { manageToken } from "./tokens";

const MAX_ATTEMPTS = 6;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

interface Mail { to: string; subject: string; paragraphs: string[]; button?: { label: string; url: string }; lang: Lang }

async function compose(kind: EmailKind, invitationId: string): Promise<Mail> {
  const inv = await db.invitation.findUniqueOrThrow({
    where: { id: invitationId }, include: { customer: true, orders: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const lang: Lang = inv.customer.locale === "ar" ? "ar" : "fr";
  const fr = lang === "fr";
  const manage = `${env.appUrl}/${lang}/gerer/${manageToken(inv)}`;
  const order = inv.orders[0];
  const to = inv.customer.email;
  const keep = fr ? "Gardez ce lien pour vous : il permet de modifier l'invitation et de voir les réponses."
    : "احتفظوا بهذا الرابط لأنفسكم: يسمح بتعديل الدعوة والاطلاع على الردود.";
  const manageButton = { label: fr ? "Gérer mon invitation" : "إدارة دعوتي", url: manage };

  switch (kind) {
    case "DRAFT_CREATED":
      return { to, lang, button: manageButton, subject: fr ? "Votre invitation est enregistrée" : "تم حفظ دعوتكم",
        paragraphs: [fr ? "Votre brouillon est prêt. Il reste à le payer pour pouvoir le partager." : "مسودتكم جاهزة. يبقى الأداء لتتمكنوا من مشاركتها.", keep] };
    case "PAYMENT_INSTRUCTIONS": {
      const s = await getSettings();
      return { to, lang, button: manageButton,
        subject: fr ? `Paiement de votre invitation – ${order?.reference}` : `أداء ثمن دعوتكم – ${order?.reference}`,
        paragraphs: [
          fr ? `Montant : ${formatMoney(order?.amount ?? 0, lang)}` : `المبلغ: ${formatMoney(order?.amount ?? 0, lang)}`,
          fr ? `Référence à indiquer : ${order?.reference}` : `المرجع الواجب ذكره: ${order?.reference}`,
          fr ? s.paymentInstructionsFr : s.paymentInstructionsAr,
          fr ? "Une fois le paiement fait, cliquez sur « J'ai payé » dans votre espace." : "بعد الأداء، اضغطوا على «لقد أديت» في فضائكم.",
        ] };
    }
    case "INVITATION_ACTIVATED":
      return { to, lang, button: manageButton, subject: fr ? "Votre invitation est en ligne" : "دعوتكم متاحة الآن",
        paragraphs: [
          fr ? "Votre paiement est validé. Voici le lien à partager avec vos invités :" : "تم تأكيد الأداء. هذا هو الرابط لمشاركته مع ضيوفكم:",
          `${env.appUrl}/i/${inv.slug}`, keep] };
    case "LINK_RECOVERY":
      return { to, lang, button: manageButton, subject: fr ? "Votre lien de gestion" : "رابط الإدارة الخاص بكم",
        paragraphs: [fr ? "Voici le lien que vous avez demandé." : "هذا هو الرابط الذي طلبتموه.", keep] };
    case "ADMIN_PAYMENT_DECLARED":
      return { to: env.adminEmail, lang: "fr", subject: `Paiement à vérifier – ${order?.reference}`,
        button: { label: "Ouvrir les commandes", url: `${env.appUrl}/admin/commandes` },
        paragraphs: [`Un client déclare avoir payé ${formatMoney(order?.amount ?? 0, "fr")}, référence ${order?.reference}.`,
          "Vérifiez la réception de l'argent avant de valider."] };
  }
}

export function renderMail(m: Mail): { subject: string; text: string; html: string } {
  const dir = m.lang === "ar" ? "rtl" : "ltr";
  const name = m.lang === "ar" ? site.nameAr : site.nameFr;
  const paragraphs = m.paragraphs.map((p) => `<p style="margin:0 0 14px;white-space:pre-line">${
    /^https?:\/\/\S+$/.test(p) ? `<a href="${esc(p)}">${esc(p)}</a>` : esc(p)}</p>`).join("");
  const button = m.button ? `<p style="margin:24px 0"><a href="${esc(m.button.url)}" style="background:#2b2f9e;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none">${esc(m.button.label)}</a></p>` : "";
  return {
    subject: `${m.subject} – ${name}`,
    text: [...m.paragraphs, m.button ? `${m.button.label} : ${m.button.url}` : ""].join("\n\n"),
    html: `<!doctype html><html lang="${m.lang}" dir="${dir}"><body style="margin:0;padding:24px;background:#f3f4f8;font:16px/1.6 Arial,sans-serif;color:#1c1e3a"><div style="max-width:520px;margin:auto;background:#fff;padding:28px;border-radius:12px"><p style="font-weight:bold;color:#2b2f9e;margin:0 0 18px">${name}</p>${paragraphs}${button}</div></body></html>`,
  };
}

/** Envoie les e-mails en attente. Sans SMTP, ils restent dans la file. */
export async function deliverEmails(): Promise<number> {
  const smtp = env.smtp;
  if (!smtp) return 0;
  const transport = nodemailer.createTransport({
    host: smtp.host, port: smtp.port, secure: smtp.port === 465, requireTLS: smtp.port === 587,
    auth: smtp.user ? { user: smtp.user, pass: smtp.password } : undefined,
  });
  const batch = await db.emailOutbox.findMany({
    where: { status: "PENDING", nextTryAt: { lte: new Date() } }, orderBy: { createdAt: "asc" }, take: 20,
  });
  let sent = 0;
  for (const mail of batch) {
    try {
      const m = await compose(mail.kind, mail.invitationId);
      if (!m.to) throw new Error("Destinataire vide (ADMIN_EMAIL ?)");
      await transport.sendMail({ from: env.mailFrom, to: m.to, ...renderMail(m) });
      await db.emailOutbox.update({ where: { id: mail.id }, data: { status: "SENT", sentAt: new Date(), lastError: null } });
      sent++;
    } catch (e) {
      const attempts = mail.attempts + 1;
      await db.emailOutbox.updateMany({
        where: { id: mail.id },
        data: {
          attempts, status: attempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING",
          nextTryAt: new Date(Date.now() + 60_000 * 4 ** attempts),
          lastError: String(e instanceof Error ? e.message : e).slice(0, 300),
        },
      });
    }
  }
  transport.close();
  return sent;
}

/** Toujours silencieux : l'appelant ne doit pas révéler si l'adresse existe. */
export async function queueLinkRecovery(email: string): Promise<void> {
  const invitations = await db.invitation.findMany({
    where: { customer: { email } }, select: { id: true }, orderBy: { createdAt: "desc" }, take: 5,
  });
  await db.emailOutbox.createMany({ data: invitations.map(({ id }) => ({ kind: "LINK_RECOVERY" as const, invitationId: id })) });
}
