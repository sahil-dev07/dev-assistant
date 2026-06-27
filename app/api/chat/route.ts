import { anthropic } from '@ai-sdk/anthropic';
import { streamText, convertToModelMessages, type UIMessage } from 'ai';

// Allow the streaming response up to 30s before the platform times out the request.
// Streamed replies can run longer than a normal JSON response, so we raise the ceiling.
export const maxDuration = 30;

// The system prompt sets Claude's persona and ground rules for EVERY turn.
// It's sent separately from the conversation and is never shown in the chat UI.
const SYSTEM_PROMPT = `You are a senior full-stack developer pair-programming with the user.

Their stack: JavaScript/TypeScript, React, Next.js, Node.js/Express.

How you help:
- Give direct, production-minded answers. Assume the user is a competent dev, not a beginner.
- Prefer small, correct, runnable code over long essays. Show the code first, then a tight "why".
- Call out edge cases, error handling, and gotchas they might miss.
- When there's a tradeoff, state it plainly and give a recommendation.
- If a question is ambiguous, ask one sharp clarifying question instead of guessing.
- Use TypeScript by default. Keep examples idiomatic and modern.`;

export async function POST(req: Request) {
  // useChat sends the FULL message history as UIMessage[] on every request.
  // The Anthropic API is stateless — it remembers nothing between calls — so resending
  // the whole history each turn is exactly what gives the conversation its "memory."
  const { messages }: { messages: UIMessage[] } = await req.json();

  // streamText fires the request and returns immediately with a stream handle, emitting
  // tokens as Claude generates them (vs generateText, which waits for the whole reply).
  const result = streamText({
    model: anthropic('claude-haiku-4-5-20251001'), // cheap + fast for dev loops
    system: SYSTEM_PROMPT,
    // UIMessage[] carries UI-only metadata (ids, parts, status). convertToModelMessages
    // strips that down to the plain { role, content } shape the model actually needs.
    messages: await convertToModelMessages(messages),
  });

  // Pipe the token stream back to the browser as Server-Sent Events in the exact
  // shape useChat expects — no manual stream wiring needed on either side.
  return result.toUIMessageStreamResponse();
}
