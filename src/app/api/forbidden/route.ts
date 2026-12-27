import { refuse } from "@/lib/core/member";

/** Where getApiMember sends a call that a custom role does not allow. */
function forbidden(request: Request) {
  const readOnly = new URL(request.url).searchParams.get("why") === "readonly";
  return refuse(readOnly ? "Your role can only view, not change anything." : "Your role cannot open this section.", 403);
}

export { forbidden as GET, forbidden as POST, forbidden as PUT, forbidden as PATCH, forbidden as DELETE };
