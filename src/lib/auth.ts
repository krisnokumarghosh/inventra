import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { prisma } from "./prisma";
import { nameError, phoneError } from "./validation";

/** Rejects bad values even when a request skips the form. */
function assertValidProfile(data: Record<string, unknown>) {
  const message =
    (typeof data.name === "string" ? nameError(data.name) : undefined) ??
    (typeof data.phone === "string" ? phoneError(data.phone) : undefined);

  if (message) throw new APIError("BAD_REQUEST", { message });
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
      // input: false stops users from granting themselves this at sign-up or update.
      isSuperAdmin: { type: "boolean", defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: { before: async (user) => assertValidProfile(user) },
      update: { before: async (user) => assertValidProfile(user) },
    },
  },
});
