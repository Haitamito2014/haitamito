import "dotenv/config";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { hashPassword } from "@/server/password";
import { templateList } from "@/templates/configs";
import { demoInput } from "@/templates/demo";

/** Rejouable : n'écrase ni les réglages, ni l'état des modèles, ni l'invitation de démo modifiée. */
for (const [sortOrder, { id }] of templateList.entries()) {
  await db.template.upsert({ where: { id }, create: { id, sortOrder }, update: {} });
}
console.log(`${templateList.length} modèles prêts`);

const email = env.adminEmail.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "";
if (!email || password.length < 12) {
  console.error("ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum) sont requis.");
  process.exitCode = 1;
} else {
  // Relancer avec un autre ADMIN_PASSWORD change le mot de passe et ferme les sessions.
  const passwordHash = await hashPassword(password);
  const user = await db.adminUser.upsert({ where: { email }, create: { email, passwordHash }, update: { passwordHash } });
  await db.adminSession.deleteMany({ where: { userId: user.id } });
  console.log("Compte admin prêt");
}

const slug = "yasmine-adam-demo";
if (!(await db.invitation.findUnique({ where: { slug } }))) {
  const { events, ...input } = demoInput("zellige");
  const now = new Date();
  const inv = await db.invitation.create({
    data: {
      ...input, slug, status: "ACTIVE", activatedAt: now, lastEventDate: events.at(-1)!.date,
      events: { create: events.map((e, sortOrder) => ({ ...e, id: undefined, sortOrder })) },
      customer: { create: { email: "demo@example.invalid", locale: "fr", consentAt: now } },
    },
    include: { events: true },
  });
  const guests: [string, boolean, number, number][] = [["Khadija B.", true, 2, 1], ["عمر الفاسي", true, 1, 0], ["Sofia M.", false, 0, 0]];
  for (const [name, attending, adults, children] of guests) {
    await db.rsvp.create({ data: { name, attending, adults, children, consentAt: now, invitationId: inv.id, events: { create: attending ? inv.events.map((e) => ({ eventId: e.id })) : [] } } });
  }
  console.log(`Invitation de démo : ${env.appUrl}/i/${slug}`);
}
await db.$disconnect();
