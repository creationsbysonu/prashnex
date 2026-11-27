"use client";

import { useState } from "react";
import { Alert, Button, Input, Label } from "@prashnex/ui";
import { ApiError, apiFetch } from "@/lib/client";
import type { Dictionary } from "@/i18n";

export function ContactForm({ dict }: { dict: Dictionary }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("content");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await apiFetch("/support", {
        method: "POST",
        body: JSON.stringify({ name, email, category, message }),
      });
      setSent(true);
      setMessage("");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "We could not send your message. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <Alert tone="success" title="Message received">
        <p lang="en">
          Thank you. Our support team will reply to the email you provided. Please include any
          question ID if your message was about content.
        </p>
      </Alert>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert tone="danger" title={error} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">{dict.auth.devName}</Label>
          <Input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={120}
            required
            autoComplete="name"
          />
        </div>
        <div>
          <Label htmlFor="email">{dict.auth.devEmail}</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="category">Topic</Label>
        <select
          id="category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-11 w-full rounded-xl border border-line/80 bg-white/55 px-4 text-sm text-ink backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 dark:bg-white/5"
        >
          <option value="account">Account or sign-in</option>
          <option value="content">Question or explanation</option>
          <option value="technical">Technical issue</option>
          <option value="payment">Payments</option>
          <option value="other">Something else</option>
        </select>
      </div>

      <div>
        <Label htmlFor="message">How can we help?</Label>
        <textarea
          id="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          minLength={20}
          maxLength={5000}
          required
          rows={6}
          className="w-full rounded-2xl border border-line/80 bg-white/55 px-4 py-3 text-sm text-ink backdrop-blur-sm placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 dark:bg-white/5"
          placeholder="Include exam, topic, and question ID where relevant."
        />
      </div>

      <p className="text-xs leading-5 text-ink-muted" lang="en">
        Do not include passwords or full payment details. We only use this information to respond to
        your request.
      </p>

      <Button type="submit" disabled={pending}>
        {pending ? dict.common.loading : "Send message"}
      </Button>
    </form>
  );
}
