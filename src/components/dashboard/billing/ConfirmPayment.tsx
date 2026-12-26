"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { confirmPayment } from "@/lib/actions/billing";
import { errorToast, successToast } from "@/lib/toasts";

/** Shown when the owner comes back from Stripe. Asks the server to check the payment. */
export default function ConfirmPayment({ sessionId, back }: { sessionId: string; back: string }) {
  const [error, setError] = useState("");
  const asked = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;

    confirmPayment(sessionId)
      .then((result) => {
        if (!result.success) return setError(result.message);
        successToast(
          result.emailed
            ? `You are now on the ${result.planName} plan. We emailed you the details.`
            : `You are now on the ${result.planName} plan. The email could not be sent; reload this page to try again.`,
        );
        // Kept in the address when the email failed, so a reload tries again.
        if (result.emailed) router.replace(back);
      })
      .catch(() => setError("Could not reach the server. Reload this page to check your payment."));
  }, [sessionId, back, router]);

  useEffect(() => {
    if (error) errorToast(error);
  }, [error]);

  return (
    <p role={error ? "alert" : "status"} className={`mt-6 rounded-lg border p-4 text-sm font-bold ${error ? "border-danger text-danger" : "border-line"}`}>
      {error || "Checking your payment…"}
    </p>
  );
}
