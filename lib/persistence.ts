import { Creature, Food } from "./types"

const KEY = "vivarium-world"

interface SaveData {
  version: 1
  creatures: Creature[]
  food: Food[]
  tick: number
}

export function saveWorld(creatures: Creature[], food: Food[], tick: number) {
  try {
    const data: SaveData = { version: 1, creatures, food, tick }
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // storage full or unavailable
  }
}

export function loadWorld(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as SaveData
    if (data.version !== 1) return null
    return data
  } catch {
    return null
  }
}

export function clearWorld() {
  localStorage.removeItem(KEY)
}
