"use client";

import * as React from "react";
import { z } from "zod";
import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Reveal } from "@/components/motion";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const FAQ_KEYS = ["q1", "q2", "q3", "q4"] as const;
const TOPICS = [
  "general",
  "internship",
  "professional",
  "privacy",
  "feedback",
] as const;

const clientContactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  topic: z.enum(TOPICS),
  message: z.string().trim().min(10).max(2000),
});

export function FaqAndContactSection() {
  const tFaq = useTranslations("public.faq");
  const tContact = useTranslations("public.contact");
  const locale = useLocale();
  const { pushToast } = useToast();

  const [openFaq, setOpenFaq] = React.useState<string>("q1");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [topic, setTopic] = React.useState<(typeof TOPICS)[number]>("general");
  const [message, setMessage] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [resultNote, setResultNote] = React.useState<{
    tone: "success" | "warning" | "crisis";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResultNote(null);

    const parsed = clientContactSchema.safeParse({
      name,
      email,
      topic,
      message,
    });
    if (!parsed.success) {
      setResultNote({ tone: "crisis", text: tContact("validationError") });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          locale,
          website,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
      };

      if (res.ok && json.ok) {
        setResultNote({ tone: "success", text: tContact("successMessage") });
        pushToast({ title: tContact("successMessage"), tone: "success" });
        setName("");
        setEmail("");
        setMessage("");
      } else if (json.code === "SUPABASE_NOT_CONFIGURED") {
        setResultNote({
          tone: "warning",
          text: tContact("awaitingConfigMessage"),
        });
      } else {
        setResultNote({
          tone: "crisis",
          text: json.message ?? tContact("genericError"),
        });
      }
    } catch {
      setResultNote({ tone: "crisis", text: tContact("genericError") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-[#faf8f5] py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
        {/* FAQ */}
        <Reveal className="lg:col-span-6">
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#3b667d] uppercase">
            {tFaq("eyebrow")}
          </p>
          <h2 className="mt-2 text-3xl font-light tracking-tight text-[#16232b]">
            {tFaq("heading")}
          </h2>

          <div className="mt-6 space-y-3">
            {FAQ_KEYS.map((key) => {
              const expanded = openFaq === key;
              return (
                <div
                  key={key}
                  className="rounded-2xl border border-stone-200/90 bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpenFaq(expanded ? "" : key)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left text-sm font-medium text-[#16232b] focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
                  >
                    <span>{tFaq(`items.${key}.q`)}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#4d5e68] transition-transform duration-200 ${
                        expanded ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {expanded && (
                    <div className="border-t border-stone-100 px-5 py-4 text-sm leading-relaxed text-[#4d5e68]">
                      {tFaq(`items.${key}.a`)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* Contact Form */}
        <Reveal delay={0.08} className="lg:col-span-6">
          <Card className="border-stone-200/90 bg-white">
            <CardHeader>
              <p className="text-[11px] font-medium tracking-[0.16em] text-[#2e6f64] uppercase">
                {tContact("eyebrow")}
              </p>
              <CardTitle className="pt-1 text-2xl font-light">
                {tContact("heading")}
              </CardTitle>
              <p className="text-sm text-[#4d5e68]">{tContact("subheading")}</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <FormField id="contact-name" label={tContact("nameLabel")}>
                  <Input
                    id="contact-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </FormField>

                <FormField id="contact-email" label={tContact("emailLabel")}>
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </FormField>

                <FormField id="contact-topic" label={tContact("topicLabel")}>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) =>
                      setTopic(e.target.value as (typeof TOPICS)[number])
                    }
                    className="flex h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-[#16232b] focus-visible:ring-2 focus-visible:ring-[#1c3847] focus-visible:outline-none"
                  >
                    {TOPICS.map((item) => (
                      <option key={item} value={item}>
                        {tContact(`topics.${item}`)}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField
                  id="contact-message"
                  label={tContact("messageLabel")}
                >
                  <Textarea
                    id="contact-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                  />
                </FormField>

                {resultNote && (
                  <Alert variant={resultNote.tone}>
                    <AlertDescription>{resultNote.text}</AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  variant="magnetic"
                  className="w-full"
                  disabled={submitting}
                >
                  {submitting ? tContact("sending") : tContact("submit")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </section>
  );
}
