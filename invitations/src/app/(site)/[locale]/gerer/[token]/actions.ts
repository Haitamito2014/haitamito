"use server";
import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { findByToken } from "@/server/invitations";
import { declarePayment, openOrder } from "@/server/orders";
import { manageToken } from "@/server/tokens";

async function load(token: string) {
  const inv = await findByToken(token);
  if (!inv) throw new Error("Lien invalide");
  return inv;
}

export async function orderAction(token: string, form: FormData) {
  const inv = await load(token);
  await openOrder(inv.id, form.getAll("option").map(String));
  revalidatePath(`/${await getLocale()}/gerer/${token}`);
}

export async function declareAction(token: string) {
  const inv = await load(token);
  await declarePayment(inv.id);
  revalidatePath(`/${await getLocale()}/gerer/${token}`);
}

export async function deleteRsvpAction(token: string, rsvpId: string) {
  const inv = await load(token);
  await db.rsvp.deleteMany({ where: { id: rsvpId, invitationId: inv.id } });
  revalidatePath(`/${await getLocale()}/gerer/${token}`);
}

export async function rotateLinkAction(token: string) {
  const inv = await load(token);
  const updated = await db.invitation.update({ where: { id: inv.id }, data: { linkVersion: { increment: 1 } } });
  redirect(`/${await getLocale()}/gerer/${manageToken(updated)}`);
}
