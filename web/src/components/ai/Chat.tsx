"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type ChatAction =
  | { type: "incident"; payload: any }
  | { type: "audit"; payload: any }
  | { type: "hazard"; payload: any };

export function Chat({ siteId, onApply }: { siteId: string; onApply: (a: ChatAction) => void }) {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content:
        "Howdy. I'm your EHS copilot. Try: ?Log a tractor PTO incident from this morning? or ?Draft a spring manure handling checklist?.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [actions, setActions] = useState<ChatAction[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, actions]);

  async function send(text: string) {
    if (!text.trim()) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, messages: next }),
      });
      const data = await res.json();
      const reply = data.reply as string;
      const acts = (data.actions || []) as ChatAction[];
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      setActions(acts);
      try {
        if (typeof window !== "undefined" && reply) {
          const utter = new SpeechSynthesisUtterance(reply);
          utter.rate = 1;
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(utter);
        }
      } catch {}
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "I hit a snag. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  }

  // Speech-to-text using Web Speech API
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  useEffect(() => {
    const w = typeof window !== "undefined" ? (window as any) : undefined;
    if (!w) return;
    const rec =
      w.SpeechRecognition ? new w.SpeechRecognition() : w.webkitSpeechRecognition ? new w.webkitSpeechRecognition() : null;
    if (!rec) return;
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(transcript);
        void send(transcript);
      }
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
  }, []);

  function toggleMic() {
    const rec = recognitionRef.current;
    if (!rec) return alert("Voice recognition not supported in this browser");
    if (listening) {
      try {
        rec.stop();
      } catch {}
      setListening(false);
    } else {
      setListening(true);
      try {
        rec.start();
      } catch {
        setListening(false);
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="max-h-[50vh] min-h-[220px] overflow-auto rounded-lg border border-[--color-border] p-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("mb-3 text-sm", m.role === "user" ? "text-right" : "text-left")}> 
            <div className={cn("inline-block rounded-lg px-3 py-2", m.role === "user" ? "bg-[--color-primary] text-[--color-primary-foreground]" : "bg-[--color-muted]")}>{m.content}</div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {actions.length > 0 && (
        <div className="rounded-lg border border-[--color-border] p-3">
          <div className="mb-2 text-sm font-medium">Suggested actions</div>
          <div className="flex flex-wrap gap-2">
            {actions.map((a, idx) => (
              <Button key={idx} variant="secondary" size="sm" onClick={() => onApply(a)}>
                Apply {a.type}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Input
          placeholder="Ask for an audit checklist, log an incident, etc."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button onClick={() => void send(input)} disabled={loading}>
          {loading ? "Thinking?" : "Send"}
        </Button>
        <Button variant={listening ? "destructive" : "outline"} onClick={toggleMic}>
          {listening ? "Stop" : "Voice"}
        </Button>
      </div>
      <div className="text-xs text-[--color-muted-foreground]">
        Voice uses your browser. AI calls OpenAI if configured; otherwise uses an onboard helper.
      </div>
    </div>
  );
}
