import { define } from "@/utils.ts";
import { riddles, sessions } from "@/lib/repos.ts";
import type { VerificationResult } from "@/lib/types.ts";

export const handler = define.handlers({
  async POST(ctx) {
    const body = await ctx.req.json() as {
      riddleId: string;
      sessionId: string;
      answer: string;
    };

    const riddle = riddles().get(body.riddleId);
    if (!riddle) {
      return Response.json({ error: "Riddle not found" }, { status: 404 });
    }

    const result = await verifyAnswer(
      riddle.question,
      riddle.verificationCriteria,
      riddle.answerType,
      body.answer,
    );

    if (result.passed && body.sessionId) {
      const session = sessions().get(body.sessionId);
      if (session) {
        sessions().completeStation(session.id, riddle.stationId);
      }
    }

    return Response.json(result);
  },
});

async function verifyAnswer(
  question: string,
  criteria: string,
  answerType: string,
  answer: string,
): Promise<VerificationResult> {
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return verifyFallback(criteria, answer);
  }

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey });

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 256,
      system: `You are a riddle verification judge for a treasure hunt game.
Evaluate whether the player's answer satisfies the riddle criteria.
Respond with JSON: {"passed": boolean, "feedback": "short fun message"}
If wrong, add "hint": "gentle hint" to help them.`,
      messages: [{
        role: "user",
        content: `Riddle: ${question}
Criteria for correct answer: ${criteria}
Answer type: ${answerType}
Player's answer: ${answer}

Does this answer satisfy the criteria? Respond with JSON only.`,
      }],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    return JSON.parse(text) as VerificationResult;
  } catch {
    return verifyFallback(criteria, answer);
  }
}

function verifyFallback(criteria: string, answer: string): VerificationResult {
  const normalized = answer.trim().toLowerCase();
  const expected = criteria.trim().toLowerCase();
  const passed = normalized === expected || expected.includes(normalized);
  return {
    passed,
    feedback: passed ? "Correct! Well done!" : "Not quite — try again!",
    hint: passed ? undefined : "Look more carefully at your surroundings.",
  };
}
