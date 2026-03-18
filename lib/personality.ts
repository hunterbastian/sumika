import { Traits } from "./types"

export function generatePersonality(name: string, traits: Traits): string {
  const curiosity =
    traits.curiosity > 0.7 ? "endlessly curious, always drifting to new places"
    : traits.curiosity > 0.4 ? "moderately curious, occasionally exploring"
    : "a homebody who prefers familiar ground"

  const social =
    traits.sociability > 0.7 ? "deeply social, happiest in company"
    : traits.sociability > 0.4 ? "friendly but values alone time"
    : "a quiet loner who cherishes solitude"

  const bold =
    traits.boldness > 0.7 ? "fearless, approaching everything head-on"
    : traits.boldness > 0.4 ? "cautiously brave, testing waters first"
    : "timid and easily startled"

  return `${name} is ${curiosity}. ${social}. ${bold}.`
}
