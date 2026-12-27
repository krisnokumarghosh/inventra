import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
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
      // The Super Admin's password is never reset by email: whoever holds that inbox would control every organization.
      if ((user as { isSuperAdmin?: boolean }).isSuperAdmin) return;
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
  hooks: {
    // Wrong passwords are kept for the Super Admin's security page.
    after: createAuthMiddleware(async (ctx) => {
      const result = ctx.context.returned;
      if (ctx.path !== "/sign-in/email" || !(result instanceof APIError) || result.status !== "UNAUTHORIZED") return;

      const email = String(ctx.body?.email ?? "").trim().toLowerCase().slice(0, 254);
      const ip = ctx.headers?.get("x-forwarded-for")?.split(",")[0].trim().slice(0, 45) || null;
      try {
        await prisma.failedLogin.create({ data: { email, ip } });
      } catch (error) {
        console.error("Could not record a failed sign-in", error);
      }
    }),
  },
  databaseHooks: {
    session: {
      create: {
        // Every way of signing in makes a session, so this is where a disabled account is stopped.
        before: async (session) => {
          const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { disabledAt: true } });
          if (user?.disabledAt) throw new APIError("FORBIDDEN", { code: "ACCOUNT_DISABLED", message: "This account has been disabled." });
        },
      },
    },
    user: {
      create: { before: async (user) => assertValidProfile(user) },
      update: { before: async (user) => assertValidProfile(user) },
    },
  },
});
