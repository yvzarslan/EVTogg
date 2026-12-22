"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, LoaderCircle, UserRound, Zap } from "lucide-react";

const SUGGESTIONS = [
  "Togg T10X menzili nedir?",
  "Togg T10X kaç beygir?",
  "En uzun menzilli araçları sırala",
  "Tesla Model Y ile Togg T10X'i karşılaştır",
];

export default function EVAssistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Merhaba! Bir marka ve model sorabilir ya da menzil, beygir gücü, batarya, verimlilik ve şarj bilgilerini karşılaştırabilirsin.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [loggingWarning, setLoggingWarning] = useState("");
  const formRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  async function sendMessage(value) {
    const message = value.trim();
    if (!message || isSending) return;

    setInput("");
    setMessages((current) => [...current, { role: "user", content: message }]);
    setIsSending(true);
    setLoggingWarning("");

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const result = await response.json();
      setLoggingWarning(
        result.questionSaved === false
          ? "Soru örneği kaydedilemedi."
          : ""
      );

      if (!response.ok) {
        throw new Error(result.error || "Yanıt alınamadı. Lütfen yeniden dene.");
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", content: result.answer },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: error instanceof Error ? error.message : "Bir hata oluştu. Lütfen yeniden dene.",
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(input);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_-45px_rgba(15,35,65,0.45)]">
      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100 text-lime-700">
          <Zap size={19} fill="currentColor" />
        </span>
        <div>
          <h2 className="text-sm font-extrabold text-[#142746]">EV Platform Asistanı</h2>
          <p className="mt-0.5 text-xs text-slate-500">Ücretsiz, kurallı araç yanıtları</p>
        </div>
      </div>

      <div
        className="max-h-[min(60vh,620px)] min-h-[360px] space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
        aria-live="polite"
        aria-relevant="additions text"
      >
        {messages.map((message, index) => {
          const isAssistant = message.role === "assistant";

          return (
            <div key={`${message.role}-${index}`} className={`flex gap-3 ${isAssistant ? "" : "flex-row-reverse"}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isAssistant ? "bg-[#142746] text-white" : "bg-lime-100 text-lime-800"}`}>
                {isAssistant ? <Bot size={16} /> : <UserRound size={16} />}
              </span>
              <div className={`max-w-[88%] rounded-2xl px-4 py-3 ${isAssistant ? "rounded-tl-sm bg-slate-100 text-slate-800" : "rounded-tr-sm bg-[#142746] text-white"}`}>
                <p className={`whitespace-pre-wrap text-sm leading-6 ${message.isError ? "text-rose-700" : ""}`}>
                  {message.content}
                </p>
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#142746] text-white">
              <Bot size={16} />
            </span>
            <span className="inline-flex items-center gap-2">
              Araç verileri aranıyor
              <LoaderCircle size={15} className="animate-spin" />
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {messages.length === 1 && (
        <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-6">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => sendMessage(suggestion)}
              disabled={isSending}
              className="rounded-full border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:border-lime-400 hover:bg-lime-50 hover:text-slate-900 disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <form ref={formRef} onSubmit={handleSubmit} className="border-t border-slate-100 bg-white p-3 sm:p-4">
        <p role="note" className="mb-3 text-xs leading-5 text-slate-500">
          Bu asistana gönderilen sorular, e-posta ve telefon benzeri numaralar ayıklanarak özel depoda 30 gün saklanır. Ad, adres veya hassas bilgi yazmayın.
        </p>
        <label htmlFor="assistant-message" className="sr-only">Araç sorunu yaz</label>
        <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-lime-400 focus-within:ring-2 focus-within:ring-lime-100">
          <textarea
            id="assistant-message"
            name="message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={500}
            rows={1}
            placeholder="Örn. Togg T10X'in menzili nedir?"
            className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            disabled={isSending}
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Soruyu gönder"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-400 text-[#142746] transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowUp size={19} strokeWidth={2.5} />
          </button>
        </div>
        <p className="mt-2 px-1 text-[11px] leading-4 text-slate-400">
          Yanıtlar doğrulanmış araç verileriyle sınırlıdır. Enter ile gönder, Shift+Enter ile yeni satır ekle.
        </p>
        {loggingWarning && (
          <p role="status" className="mt-2 px-1 text-xs text-amber-700">
            {loggingWarning}
          </p>
        )}
      </form>
    </section>
  );
}