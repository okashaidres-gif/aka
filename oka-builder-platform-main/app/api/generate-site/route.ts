import { streamText } from "ai"
import { createClient } from "@/lib/supabase/server"

export const maxDuration = 60

const SYSTEM_PROMPT = `You are an expert web designer. Generate a single, complete, self-contained HTML document for a landing page based on the user's description.

Requirements:
- Return ONLY raw HTML. No markdown fences, no explanations, no commentary.
- Start the response with <!DOCTYPE html> and end with </html>.
- Include all CSS inside a single <style> tag in the <head>. Do not use external stylesheets or frameworks.
- Use a modern, clean, responsive design with a cohesive color palette and good typography (system font stack).
- Include realistic placeholder copy relevant to the business. Do not use lorem ipsum.
- Include a header with nav, a hero section, a features/services section, and a footer at minimum.
- Do not reference external images; use CSS for any decorative visuals.
- Ensure it looks polished and production-ready.`

export async function POST(req: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return new Response("Unauthorized", { status: 401 })
  }

  const { data: profile } = await supabase
    .from("users_profile")
    .select("credits")
    .eq("id", user.id)
    .single()

  if (!profile || profile.credits <= 0) {
    return new Response("No credits remaining", { status: 402 })
  }

  const { prompt } = await req.json()

  if (!prompt || typeof prompt !== "string") {
    return new Response("Missing prompt", { status: 400 })
  }

  const result = streamText({
    model: "openai/gpt-5.4-mini",
    system: SYSTEM_PROMPT,
    prompt: `Build a landing page for: ${prompt}`,
  })

  return result.toTextStreamResponse()
}
