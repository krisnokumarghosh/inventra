import type { Metadata } from "next";
import AuthLayout from "@/components/authentication/AuthLayout";
import LoginForm from "@/components/authentication/LoginForm";

export const metadata: Metadata = {
  title: "Log in — Inventra",
  description: "Log in to your Inventra account.",
};

export default function LoginPage() {
  return (
    <AuthLayout
      image="/images/lummi/slider-6.avif"
      imageAlt="A team checking boxes on warehouse shelves"
      headline="Pick up where your *team* left off."
      title="Welcome back"
      description="Log in to your Inventra account."
    >
      <LoginForm />
    </AuthLayout>
  );
}
