"use client";

import { useState, type FormEvent } from "react";
import { Button, Form, Input } from "@heroui/react";
import PlusIcon from "@/components/ui/PlusIcon";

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
    <div className="w-full">
      <h2 className="mt-0 mb-6 text-base font-medium text-white">Product notes, monthly</h2>
      <Form onSubmit={onSubmit} className="flex items-center gap-4 border-b border-white pb-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <Input
          id="newsletter-email"
          name="email"
          type="email"
          required
          fullWidth
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 py-1 text-base text-white shadow-none placeholder:text-white focus:bg-transparent"
        />
        <Button
          type="submit"
          variant="ghost"
          aria-label="Subscribe to the newsletter"
          className="h-auto min-w-0 gap-2 rounded-none border-0 bg-transparent p-0 text-base font-medium text-white uppercase hover:bg-transparent data-[hovered=true]:bg-transparent"
        >
          <PlusIcon />
          Subscribe
        </Button>
      </Form>
      {sent && (
        <p className="mt-3 mb-0 text-sm text-teal-100" role="status">
          You&rsquo;re on the list. Watch your inbox for the next issue.
        </p>
      )}
    </div>
  );
}
