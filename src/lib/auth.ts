import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { after } from "next/server";
import { sendEmail } from "./core/email";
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
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      // Sent after the reply, so the response time does not reveal whether the account exists.
      after(async () => {
        try {
          await sendEmail(user.email, "Reset your Inventra password", `Open this link to choose a new password. It works for one hour.\n\n${url}\n\nIf you did not ask for this, ignore this email. Your password stays the same.`);
        } catch (error) {
          console.error("Could not send the reset email", error);
        }
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    // Someone who lost the first email gets a new link by trying to log in.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      // The name is left out on purpose: anyone can sign up with someone else's address, and must not get to write to them.
      try {
        await sendEmail(user.email, "Verify your email for Inventra", `Open this link to verify your email address. It works for one hour.\n\n${url}\n\nIf you did not create an Inventra account, ignore this email.`);
      } catch (error) {
        console.error("Could not send the verification email", error);
      }
    },
  },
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
