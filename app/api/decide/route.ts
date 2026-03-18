import { anthropic } from "@ai-sdk/anthropic"
import { generateText, Output } from "ai"
import { z } from "zod"

const decisionSchema = z.object({
  action: z.enum(["wander", "seek-food", "approach", "sleep"]),
  target: z.string().nullable().describe("Name of creature to approach, or null"),
  thought: z.string().describe("Brief inner monologue, under 12 words"),
})

interface CreatureContext {
  name: string
  personality: string
  energy: number
  social: number
  rest: number
  memories: string[]
  nearby: { name: string; distance: number; relationship: number }[]
  foodNearby: number
}

function needsLabel(v: number): string {
  return v > 70 ? "good" : v > 40 ? "moderate" : v > 20 ? "low" : "critical"
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "No API key configured" }, { status: 503 })
  }

  const ctx: CreatureContext = await req.json()

  const nearbyText =
    ctx.nearby.length > 0
      ? ctx.nearby
          .map((n) => {
            const rel = n.relationship > 0.3 ? "friend" : n.relationship < -0.2 ? "wary of" : ""
            return `${n.name} (${n.distance} away${rel ? `, ${rel}` : ""})`
          })
          .join(", ")
      : "nobody"

  const memoriesText =
    ctx.memories.length > 0 ? ctx.memories.slice(-8).join("\n") : "nothing notable yet"

  const prompt = `You are ${ctx.name}, a small creature in a vivarium.

${ctx.personality}

Current feelings:
- Energy: ${needsLabel(ctx.energy)} (${Math.round(ctx.energy)}/100)
- Social: ${needsLabel(ctx.social)} (${Math.round(ctx.social)}/100)
- Rest: ${needsLabel(ctx.rest)} (${Math.round(ctx.rest)}/100)

Nearby: ${nearbyText}
Food nearby: ${ctx.foodNearby > 0 ? `${ctx.foodNearby} source${ctx.foodNearby > 1 ? "s" : ""}` : "none"}

Recent memories:
${memoriesText}

What do you do? Pick an action and express a brief thought that reflects your unique personality.`

  try {
    const result = await generateText({
      model: anthropic("claude-haiku-4-5-20251001"),
      output: Output.object({ schema: decisionSchema }),
      system:
        "You simulate the mind of a small creature. Keep thoughts under 12 words. Be authentic to the personality — quirky, contemplative, anxious, bold, whatever fits. Never break character. Respond only with valid JSON.",
      prompt,
    })

    return Response.json(result.output)
  } catch (e) {
    console.error("AI decision error:", e)
    return Response.json({ error: "AI decision failed" }, { status: 500 })
  }
}
