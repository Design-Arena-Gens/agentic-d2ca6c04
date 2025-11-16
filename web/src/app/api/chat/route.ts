import { NextRequest } from "next/server";
import OpenAI from "openai";

function actionsFromText(text: string) {
  const lower = text.toLowerCase();
  const actions: any[] = [];

  // Incident
  if (/(incident|injur|accident|spill|near miss|pto|tractor|chemical)/.test(lower)) {
    const severity = /(severe|serious|high)/.test(lower)
      ? "high"
      : /(medium|moderate)/.test(lower)
      ? "medium"
      : "low";
    actions.push({
      type: "incident",
      payload: {
        title: "New incident",
        description: text,
        severity,
      },
    });
  }
  // Audit
  if (/(audit|inspection|checklist|review)/.test(lower)) {
    actions.push({
      type: "audit",
      payload: {
        auditor: "Self",
        findings: `Checklist requested based on: ${text.substring(0, 120)}`,
        status: "open",
      },
    });
  }
  // Hazard
  if (/(hazard|risk|control|unsafe)/.test(lower)) {
    actions.push({
      type: "hazard",
      payload: {
        name: "New hazard",
        category: "General",
        control: "Identify and apply control measures",
        risk: /(high|severe)/.test(lower) ? "high" : /(medium|moderate)/.test(lower) ? "medium" : "low",
      },
    });
  }
  return actions;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { messages } = body as {
    siteId: string;
    messages: { role: "user" | "assistant"; content: string }[];
  };

  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  const key = process.env.OPENAI_API_KEY;
  let reply: string | undefined;

  if (key) {
    try {
      const client = new OpenAI({ apiKey: key });
      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You are an EHS copilot for Iowa agriculture. Be concise, practical, and farmer-friendly. Use plain language and short steps.",
          },
          ...messages.map((m) => ({ role: m.role, content: m.content } as const)),
        ],
      });
      reply = completion.choices?.[0]?.message?.content ?? undefined;
    } catch (e) {
      // Fall back to heuristic
    }
  }

  if (!reply) {
    // Simple local helper
    if (/checklist|audit|inspection/i.test(lastUser)) {
      reply = "Here?s a lean checklist: 1) PPE ready 2) Lockout/tagout 3) Chemical labels 4) Machine guards 5) First-aid stocked 6) Fire extinguishers 7) Tractor/PTO shields 8) Confined spaces posted 9) Spill kit 10) Training records up to date.";
    } else if (/incident|injur|spill|near miss/i.test(lastUser)) {
      reply = "Logged draft incident. Add details: who, when, where, what, root cause, corrective action.";
    } else if (/hazard|risk|unsafe/i.test(lastUser)) {
      reply = "Hazard noted. Suggest: identify risk level, add control (engineer/admin/PPE), assign owner, review date.";
    } else {
      reply = "I can draft plans, audits, and logs. Try: ?Create a spring planting safety plan? or ?Record a chemical spill near the shop?.";
    }
  }

  const actions = actionsFromText(lastUser);

  return new Response(JSON.stringify({ reply, actions }), {
    headers: { "Content-Type": "application/json" },
  });
}
