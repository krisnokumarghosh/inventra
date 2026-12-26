import type { Metadata } from "next";
import AuthLayout from "@/components/authentication/AuthLayout";
import ForgotPasswordForm from "@/components/authentication/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password — Inventra" };

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      image="/images/lummi/slider-6.avif"
      imageAlt="A team checking boxes on warehouse shelves"
      headline="Back to your *stock* in a minute."
      title="Forgot your password?"
      description="Enter your email and we will send a reset link."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}