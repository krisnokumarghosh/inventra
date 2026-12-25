import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create an account — Inventra",
  description: "Create your Inventra account.",
};

export default function RegisterPage() {
  return (
    <AuthLayout
      image="/images/lummi/slider-3.avif"
      imageAlt="A worker checking boxes on a pallet in a brightly lit warehouse aisle"
      headline="Every unit, in every warehouse."
      title="Create your account"
      description="Enter your details to get started with Inventra."
    >
      <RegisterForm />
    </AuthLayout>
  );
}
