import type { BusinessType } from "@/generated/prisma/enums";
import { Prisma } from "@/generated/prisma/client";
import { getMembership, getUserSession } from "@/lib/core/session";
import { organizationErrors, type CreateOrganizationResult, type OrganizationInput } from "@/lib/organization";
import { prisma } from "@/lib/prisma";

const reply = (body: CreateOrganizationResult, status: number) => Response.json(body, { status });

/** The signed-in user's membership, or null when they have no organization yet. */
export async function GET() {
  const user = await getUserSession();
  if (!user) return Response.json({ message: "Log in first." }, { status: 401 });

  return Response.json(await getMembership(user.id));
}

/** Creates an organization and makes the signed-in user its owner. */
export async function POST(request: Request) {
  const user = await getUserSession();
  if (!user) return reply({ success: false, message: "Your session has ended. Log in and try again." }, 401);

  const body: Record<string, unknown> | null = await request.json().catch(() => null);
  const text = (field: keyof OrganizationInput) => (typeof body?.[field] === "string" ? body[field].trim() : "");
  const input: OrganizationInput = {
    name: text("name"),
    businessType: text("businessType"),
    email: text("email").toLowerCase(),
    currency: text("currency"),
    timezone: text("timezone"),
    brandColor: text("brandColor").toLowerCase(),
  };

  const errors = organizationErrors(input);
  if (Object.keys(errors).length > 0) {
    return reply({ success: false, message: "Check the highlighted fields.", errors }, 400);
  }

  try {
    // One nested write is one transaction: the organization never exists without its owner.
    await prisma.organization.create({
      data: {
        ...input,
        businessType: input.businessType as BusinessType,
        members: { create: { userId: user.id, role: "OWNER" } },
      },
    });
    return reply({ success: true }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const message = "An organization with this email already exists.";
      return reply({ success: false, message, errors: { email: message } }, 409);
    }
    console.error("Could not create organization", error);
    return reply({ success: false, message: "We could not create your organization. Please try again." }, 500);
  }
}
