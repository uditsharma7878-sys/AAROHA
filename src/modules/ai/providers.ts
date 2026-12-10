import type { AppEnv } from "@/lib/env";
import type {
  AICompletionRequest,
  AICompletionResponse,
  AIProvider,
  AIProviderId,
} from "./types";

export class AIProviderUnavailableError extends Error {
  readonly attemptedProviders: AIProviderId[];

  constructor(message: string, attemptedProviders: AIProviderId[]) {
    super(message);
    this.name = "AIProviderUnavailableError";
    this.attemptedProviders = attemptedProviders;
  }
}

export type FetchLike = typeof fetch;

export class GeminiProvider implements AIProvider {
  readonly id = "gemini" as const;

  constructor(
    private readonly apiKey: string | undefined,
    private readonly model: string,
    private readonly fetchImpl: FetchLike = fetch
  ) {}

  async complete(req: AICompletionRequest): Promise<AICompletionResponse> {
    if (!this.apiKey) {
      throw new Error("GEMINI_API_KEY is missing.");
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const res = await this.fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: req.userMessage }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 320 },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini error status ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      throw new Error("Gemini returned empty text.");
    }
    return { provider: "gemini", content: text };
  }
}

export class GroqProvider implements AIProvider {
  readonly id = "groq" as const;

  constructor(
    private readonly apiKey: string | undefined,
    private readonly model: string,
    private readonly fetchImpl: FetchLike = fetch
  ) {}

  async complete(req: AICompletionRequest): Promise<AICompletionResponse> {
    if (!this.apiKey) {
      throw new Error("GROQ_API_KEY is missing.");
    }

    const res = await this.fetchImpl(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.4,
          max_tokens: 700,
          messages: [
            { role: "system", content: req.systemPrompt },
            { role: "user", content: req.userMessage },
          ],
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Groq error status ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("Groq returned empty text.");
    }
    return { provider: "groq", content: text };
  }
}

export class OpenRouterProvider implements AIProvider {
  readonly id = "openrouter" as const;

  constructor(
    private readonly apiKey: string | undefined,
    private readonly model: string,
    private readonly appUrl: string,
    private readonly fetchImpl: FetchLike = fetch
  ) {}

  async complete(req: AICompletionRequest): Promise<AICompletionResponse> {
    if (!this.apiKey) {
      throw new Error("OPENROUTER_API_KEY is missing.");
    }

    const res = await this.fetchImpl(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": this.appUrl,
          "X-Title": "AAROH",
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.4,
          max_tokens: 700,
          messages: [
            { role: "system", content: req.systemPrompt },
            { role: "user", content: req.userMessage },
          ],
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`OpenRouter error status ${res.status}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("OpenRouter returned empty text.");
    }
    return { provider: "openrouter", content: text };
  }
}

export class OllamaProvider implements AIProvider {
  readonly id = "ollama" as const;

  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly fetchImpl: FetchLike = fetch
  ) {}

  async complete(req: AICompletionRequest): Promise<AICompletionResponse> {
    const endpoint = `${this.baseUrl.replace(/\/$/, "")}/api/chat`;
    const res = await this.fetchImpl(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        stream: false,
        messages: [
          { role: "system", content: req.systemPrompt },
          { role: "user", content: req.userMessage },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama error status ${res.status}`);
    }

    const data = (await res.json()) as { message?: { content?: string } };
    const text = data.message?.content?.trim();
    if (!text) {
      throw new Error("Ollama returned empty text.");
    }
    return { provider: "ollama", content: text };
  }
}

export function createAIProviderAdapter(
  id: AIProviderId,
  env: Pick<
    AppEnv,
    | "GEMINI_API_KEY"
    | "GROQ_API_KEY"
    | "OPENROUTER_API_KEY"
    | "OLLAMA_BASE_URL"
    | "NEXT_PUBLIC_APP_URL"
    | "GEMINI_MODEL"
    | "GROQ_MODEL"
    | "OPENROUTER_MODEL"
    | "OLLAMA_MODEL"
  >,
  fetchImpl: FetchLike = fetch
): AIProvider {
  switch (id) {
    case "gemini":
      return new GeminiProvider(
        env.GEMINI_API_KEY,
        env.GEMINI_MODEL,
        fetchImpl
      );
    case "groq":
      return new GroqProvider(env.GROQ_API_KEY, env.GROQ_MODEL, fetchImpl);
    case "openrouter":
      return new OpenRouterProvider(
        env.OPENROUTER_API_KEY,
        env.OPENROUTER_MODEL,
        env.NEXT_PUBLIC_APP_URL,
        fetchImpl
      );
    case "ollama":
      return new OllamaProvider(
        env.OLLAMA_BASE_URL,
        env.OLLAMA_MODEL,
        fetchImpl
      );
  }
}

export function parseFailoverChain(
  primary: AIProviderId,
  explicitCsv?: string
): AIProviderId[] {
  const list: AIProviderId[] = [primary];
  if (!explicitCsv) {
    return list;
  }

  for (const raw of explicitCsv.split(",")) {
    const clean = raw.trim().toLowerCase();
    if (
      (clean === "gemini" ||
        clean === "groq" ||
        clean === "openrouter" ||
        clean === "ollama") &&
      !list.includes(clean)
    ) {
      list.push(clean);
    }
  }
  return list;
}

/**
 * Invokes the primary AI provider, and fails over ONLY to explicitly configured
 * providers in AI_FAILOVER_PROVIDERS. Never silently routes to unconfigured providers.
 */
export async function completeWithConfiguredProviders(
  req: AICompletionRequest,
  env: Pick<
    AppEnv,
    | "AI_PROVIDER"
    | "AI_FAILOVER_PROVIDERS"
    | "GEMINI_API_KEY"
    | "GROQ_API_KEY"
    | "OPENROUTER_API_KEY"
    | "OLLAMA_BASE_URL"
    | "NEXT_PUBLIC_APP_URL"
    | "GEMINI_MODEL"
    | "GROQ_MODEL"
    | "OPENROUTER_MODEL"
    | "OLLAMA_MODEL"
  >,
  fetchImpl: FetchLike = fetch
): Promise<AICompletionResponse> {
  const chain = parseFailoverChain(env.AI_PROVIDER, env.AI_FAILOVER_PROVIDERS);
  const attempted: AIProviderId[] = [];
  let lastError: unknown = null;

  for (const providerId of chain) {
    attempted.push(providerId);
    try {
      const adapter = createAIProviderAdapter(providerId, env, fetchImpl);
      return await adapter.complete(req);
    } catch (err) {
      lastError = err;
    }
  }

  throw new AIProviderUnavailableError(
    lastError instanceof Error
      ? lastError.message
      : "Configured AI provider is unavailable.",
    attempted
  );
}
