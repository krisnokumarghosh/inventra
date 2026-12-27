import { prisma } from "@/lib/prisma";

/** Puts organizations whose free trial has ended back on Starter. */
export const endExpiredTrials = (organizationId?: string) =>
  prisma.organization.updateMany({
    where: { id: organizationId, trialEndsAt: { lt: new Date() } },
    data: { plan: "STARTER", trialEndsAt: null },
  });
