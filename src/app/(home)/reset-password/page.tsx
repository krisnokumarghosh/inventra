import type { Metadata } from "next";
import AuthLayout from "@/components/authentication/AuthLayout";
import ResetPasswordForm from "@/components/authentication/ResetPasswordForm";

export const metadata: Metadata = { title: "Reset password — Inventra" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;

  return (
    <AuthLayout
      image="/images/lummi/slider-6.avif"
      imageAlt="A team checking boxes on warehouse shelves"
      headline="Pick a password you will *remember*."
      title="Choose a new password"
      description="You will log in with it from now on."
    >
      <ResetPasswordForm token={!error && typeof token === "string" ? token : undefined} />
    </AuthLayout>
  );
}