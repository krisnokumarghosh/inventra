import type { Metadata } from "next";
import AuthLayout from "@/components/authentication/AuthLayout";
import RegisterForm from "@/components/authentication/RegisterForm";

export const metadata: Metadata = {
  title: "Create an account — Inventra",
  description: "Create your Inventra account.",
};

export default function RegisterPage() {
  return (
    <AuthLayout
      image="/images/lummi/slider-7.avif"
      imageAlt="Colleagues checking boxes on warehouse shelves"
      headline="*Every unit,* in every warehouse."
      title="Create your account"
      description="Enter your details to get started with Inventra."
    >
      <RegisterForm />
    </AuthLayout>
  );
}
