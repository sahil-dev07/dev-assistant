'use client';

import { useChat } from '@ai-sdk/react';
import { useEffect, useRef, useState } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

// Tailwind's reset strips default margins, list bullets, and heading sizes, so we
// re-style the elements Claude's markdown produces. Defined at module scope so the
// object isn't recreated on every render. We destructure only the props we use —
// avoiding react-markdown's `node` prop, which isn't a valid DOM attribute.
const markdownComponents: Components = {
  p: ({ children }) => <p className="mb-3 leading-relaxed last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  h1: ({ children }) => <h1 className="mb-2 mt-1 text-lg font-bold">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-2 mt-3 text-base font-bold">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-1 mt-2 text-sm font-semibold">{children}</h3>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  a: ({ children, href }) => (
    <a className="text-blue-600 underline" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-2 border-gray-300 pl-3 italic text-gray-600">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-gray-200" />,
  // <pre> wraps fenced code blocks; the github-dark theme paints the inner
  // <code class="hljs language-*"> with its background, padding, and scroll.
  pre: ({ children }) => (
    <pre className="my-3 overflow-hidden rounded-lg text-xs last:mb-0">{children}</pre>
  ),
  // Fenced blocks carry a `language-*`/`hljs` class (and usually a newline);
  // everything else is inline `code`, which we render as a small gray pill.
  code: ({ className, children }) => {
    const isBlock = /language-|hljs/.test(className ?? '') || String(children).includes('\n');
    return isBlock ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded bg-gray-200 px-1.5 py-0.5 font-mono text-[0.85em] text-gray-800">
        {children}
      </code>
    );
  },
};

export default function Chat() {
  // We own the input box; useChat owns the conversation + streaming state.
  const [input, setInput] = useState('');
  const { messages, sendMessage, status } = useChat();

  // status flows: 'ready' → 'submitted' (request sent) → 'streaming' (tokens arriving) → 'ready'.
  // We use it to lock the form while a reply is in flight.
  const isLoading = status === 'submitted' || status === 'streaming';

  // Auto-scroll: keep this sentinel div at the bottom in view. Because useChat hands us
  // a new `messages` array on every streamed token, this effect re-fires as text arrives,
  // pinning the view to the latest output.
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="mx-auto flex h-screen w-full max-w-2xl flex-col bg-white text-gray-900">
      {/* Message list */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="mt-12 text-center text-sm text-gray-400">
            Ask your senior dev assistant anything — e.g. &ldquo;Show me a typed Express
            error-handling middleware.&rdquo;
          </p>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={message.role === 'user' ? 'text-right' : 'text-left'}
          >
            <span className="mb-1 block text-xs font-medium text-gray-500">
              {message.role === 'user' ? 'You' : 'Assistant'}
            </span>
            <div
              className={`inline-block max-w-[85%] rounded-lg px-3 py-2 text-left text-sm ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              {message.parts.map((part, i) => {
                if (part.type !== 'text') return null;
                const key = `${message.id}-${i}`;
                // Assistant replies are markdown — render them richly.
                // User text is plain (and may contain characters markdown would mangle).
                return message.role === 'assistant' ? (
                  <Markdown
                    key={key}
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight]}
                    components={markdownComponents}
                  >
                    {part.text}
                  </Markdown>
                ) : (
                  <span key={key} className="whitespace-pre-wrap">
                    {part.text}
                  </span>
                );
              })}
            </div>
          </div>
        ))}

        {/* Scroll anchor — always the last child. */}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || isLoading) return; // ignore empty / mid-stream submits
          sendMessage({ text: input }); // appends a user message + POSTs the full history to /api/chat
          setInput('');
        }}
        className="flex gap-2 border-t border-gray-200 p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a coding question…"
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {isLoading ? '…' : 'Send'}
        </button>
      </form>
    </div>
  );
}
