"use client";

import { useState, type FormEvent } from "react";
import { Button, Form, Input } from "@heroui/react";
import { ArrowRight } from "lucide-react";
import { controlClass } from "@/lib/styles";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
    setEmail("");
  };

  return (
    <div className="w-full max-w-sm">
      <h2 className="mb-3 text-base font-bold">Product notes, monthly</h2>
      <Form onSubmit={onSubmit} className="relative">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <Input
          id="newsletter-email"
          name="email"
          type="email"
          maxLength={254}
          required
          fullWidth
          placeholder="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${controlClass} pr-18 shadow-none`}
        />
        <Button
          type="submit"
          variant="ghost"
          aria-label="Subscribe to the newsletter"
          className="absolute top-1.5 right-1.5 grid h-10 w-12 min-w-0 cursor-pointer place-items-center shape-pill border-0 bg-green p-0 text-white transition-colors duration-300 hover:bg-forest hover:text-white data-[hovered=true]:bg-forest data-[hovered=true]:text-white"
        >
          <ArrowRight aria-hidden="true" className="size-5" />
        </Button>
      </Form>
      {sent && (
        <p className="mt-3 text-base" role="status">
          You&rsquo;re on the list. Watch your inbox for the next issue.
        </p>
      )}
    </div>
  );
}
