const NAMES = [
  "Willow", "Fern", "Moss", "Sage", "Reed", "Coral",
  "Ember", "Flint", "Brook", "Wren", "Clover", "Hazel",
  "Birch", "Ivy", "Luna", "Pebble", "Thistle", "Ash",
  "Dusk", "Cedar", "Lark", "Mica", "Opal", "Rue",
  "Vale", "Briar", "Cove", "Drift", "Elm", "Gale",
]

const usedNames = new Set<string>()
let overflow = 0

export function randomName(): string {
  const available = NAMES.filter((n) => !usedNames.has(n))
  if (available.length > 0) {
    const name = available[Math.floor(Math.random() * available.length)]
    usedNames.add(name)
    return name
  }
  overflow++
  return `${NAMES[overflow % NAMES.length]} ${Math.ceil(overflow / NAMES.length) + 1}`
}

export function resetNames() {
  usedNames.clear()
  overflow = 0
}
