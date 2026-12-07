export type AIProviderId = "gemini" | "groq" | "openrouter" | "ollama";

export interface AICompletionRequest {
  systemPrompt: string;
  userMessage: string;
  locale: "en" | "hi" | "mr";
}

export interface AICompletionResponse {
  provider: AIProviderId;
  content: string;
}

/**
 * Provider abstraction for free-tier AI inference adapters (Phase 3).
 * Concrete Gemini, Groq, OpenRouter, and Ollama adapters keep keys server-side.
 */
export interface AIProvider {
  readonly id: AIProviderId;
  complete(request: AICompletionRequest): Promise<AICompletionResponse>;
}
