import { Creature, Food, WorldEvent, Position } from "./types"
import { randomName, resetNames } from "./names"
import { generatePersonality } from "./personality"
import { distance, lerp, randomInRange, clamp, randomPosition } from "./utils"

const COLORS = [
  "#D14D41", "#879A39", "#8B7EC8", "#DA702C",
  "#4385BE", "#CE5D97", "#3AA99F", "#B89E74",
]

export class World {
  creatures: Creature[] = []
  food: Food[] = []
  events: WorldEvent[] = []
  tick = 0
  width: number
  height: number
  private nextId = 0

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
  }

  private genId(): string {
    return String(++this.nextId)
  }

  init(count = 8) {
    resetNames()
    this.creatures = []
    this.food = []
    this.events = []
    this.tick = 0
    this.nextId = 0
    for (let i = 0; i < count; i++) this.spawnCreature()
    for (let i = 0; i < 5; i++) this.spawnFood()
  }

  restore(creatures: Creature[], food: Food[], tick: number) {
    this.creatures = creatures
    this.food = food
    this.tick = tick
    this.nextId = Math.max(
      ...creatures.map((c) => parseInt(c.id)),
      ...food.map((f) => parseInt(f.id)),
      0,
    )
  }

  spawnCreature(pos?: Position): Creature {
    const position = pos ?? randomPosition(this.width, this.height, 60)
    const name = randomName()
    const traits = {
      curiosity: randomInRange(0.2, 0.9),
      sociability: randomInRange(0.2, 0.9),
      boldness: randomInRange(0.2, 0.9),
      metabolism: randomInRange(0.3, 0.7),
    }
    const c: Creature = {
      id: this.genId(),
      name,
      position: { ...position },
      velocity: { x: 0, y: 0 },
      traits,
      needs: {
        energy: randomInRange(60, 100),
        social: randomInRange(40, 80),
        rest: randomInRange(70, 100),
      },
      state: "wandering",
      color: COLORS[this.creatures.length % COLORS.length],
      size: randomInRange(8, 14),
      relationships: {},
      stateTimer: 0,
      target: null,
      interactingWith: null,
      personality: generatePersonality(name, traits),
      thought: "",
      thoughtTick: 0,
      memories: [],
      lastDecisionTick: 0,
    }
    this.creatures.push(c)
    this.log(`${c.name} appeared`, [c.id], "spawn")
    this.addMemory(c.id, "arrived in the vivarium")
    return c
  }

  spawnFood(pos?: Position): Food {
    const f: Food = {
      id: this.genId(),
      position: pos ?? randomPosition(this.width, this.height, 30),
      amount: randomInRange(20, 40),
    }
    this.food.push(f)
    return f
  }

  private log(message: string, creatureIds: string[], type: WorldEvent["type"]) {
    this.events.unshift({ tick: this.tick, message, creatureIds, type })
    if (this.events.length > 200) this.events.length = 200
  }

  private addMemory(creatureId: string, memory: string) {
    const c = this.creatures.find((cr) => cr.id === creatureId)
    if (c) {
      c.memories.push(memory)
      if (c.memories.length > 20) c.memories.shift()
    }
  }

  resize(w: number, h: number) {
    this.width = w
    this.height = h
  }

  update() {
    this.tick++
    if (this.tick % 180 === 0 && this.food.length < 8) {
      this.spawnFood()
    }
    for (const c of this.creatures) {
      this.updateNeeds(c)
      this.decide(c)
      this.move(c)
      this.interact(c)
    }
  }

  /** Apply an AI-generated decision to a creature */
  applyDecision(creatureId: string, decision: { action: string; target: string | null; thought: string }) {
    const c = this.creatures.find((cr) => cr.id === creatureId)
    if (!c) return

    c.thought = decision.thought
    c.thoughtTick = this.tick
    c.lastDecisionTick = this.tick

    switch (decision.action) {
      case "wander": {
        c.state = "wandering"
        const range = 120 + c.traits.curiosity * 160
        c.target = {
          x: clamp(c.position.x + randomInRange(-range, range), 40, this.width - 40),
          y: clamp(c.position.y + randomInRange(-range, range), 40, this.height - 40),
        }
        c.interactingWith = null
        c.stateTimer = 0
        break
      }
      case "seek-food": {
        const sorted = [...this.food].sort(
          (a, b) => distance(c.position, a.position) - distance(c.position, b.position),
        )
        if (sorted.length > 0) {
          c.state = "seeking-food"
          c.target = { ...sorted[0].position }
        }
        c.interactingWith = null
        c.stateTimer = 0
        break
      }
      case "approach": {
        if (decision.target) {
          const other = this.creatures.find((cr) => cr.name === decision.target)
          if (other && other.id !== c.id) {
            c.state = "approaching"
            c.target = { ...other.position }
            c.interactingWith = other.id
            c.stateTimer = 0
          }
        }
        break
      }
      case "sleep": {
        c.state = "sleeping"
        c.target = null
        c.interactingWith = null
        c.stateTimer = 0
        this.log(`${c.name} decided to rest`, [c.id], "state")
        this.addMemory(c.id, "decided to take a nap")
        break
      }
    }
  }

  /** Get context for an AI decision about a creature */
  getCreatureContext(creatureId: string) {
    const c = this.creatures.find((cr) => cr.id === creatureId)
    if (!c) return null

    const nearby = this.creatures
      .filter((o) => o.id !== c.id && distance(c.position, o.position) < 200)
      .map((o) => ({
        name: o.name,
        distance: Math.round(distance(c.position, o.position)),
        relationship: c.relationships[o.id] ?? 0,
      }))

    const foodNearby = this.food.filter((f) => distance(c.position, f.position) < 250).length

    return {
      name: c.name,
      personality: c.personality,
      energy: c.needs.energy,
      social: c.needs.social,
      rest: c.needs.rest,
      memories: c.memories,
      nearby,
      foodNearby,
    }
  }

  private updateNeeds(c: Creature) {
    if (c.state === "sleeping") {
      c.needs.rest = clamp(c.needs.rest + 0.3, 0, 100)
      c.needs.energy = clamp(c.needs.energy - 0.005, 0, 100)
    } else {
      c.needs.energy = clamp(c.needs.energy - 0.03 * c.traits.metabolism, 0, 100)
      c.needs.rest = clamp(c.needs.rest - 0.015, 0, 100)
    }
    c.needs.social = clamp(c.needs.social - 0.02 * c.traits.sociability, 0, 100)
    c.stateTimer++
  }

  private decide(c: Creature) {
    // don't interrupt timed states
    if (c.state === "eating" && c.stateTimer < 60) return
    if (c.state === "socializing" && c.stateTimer < 90) return
    if (c.state === "fleeing" && c.stateTimer < 45) return
    if (c.state === "sleeping" && c.needs.rest < 80) return

    // end timed states
    if (c.state === "eating" && c.stateTimer >= 60) {
      c.state = "wandering"
      c.stateTimer = 0
      c.interactingWith = null
    }
    if (c.state === "socializing" && c.stateTimer >= 90) {
      c.state = "wandering"
      c.stateTimer = 0
      c.interactingWith = null
    }
    if (c.state === "fleeing" && c.stateTimer >= 45) {
      c.state = "wandering"
      c.stateTimer = 0
    }
    if (c.state === "sleeping" && c.needs.rest >= 80) {
      c.state = "wandering"
      c.stateTimer = 0
      this.log(`${c.name} woke up`, [c.id], "state")
      this.addMemory(c.id, "woke up feeling rested")
    }

    if (c.state !== "wandering") return

    // if AI recently decided, let it play out
    if (c.lastDecisionTick > 0 && this.tick - c.lastDecisionTick < 180) return

    const nearby = this.creatures.filter(
      (o) => o.id !== c.id && distance(c.position, o.position) < 160,
    )
    const nearFood = this.food.filter(
      (f) => distance(c.position, f.position) < 220,
    )

    // hungry → seek food
    if (c.needs.energy < 35 && nearFood.length > 0) {
      const closest = nearFood.sort(
        (a, b) => distance(c.position, a.position) - distance(c.position, b.position),
      )[0]
      c.state = "seeking-food"
      c.target = { ...closest.position }
      c.stateTimer = 0
      return
    }

    // lonely → approach someone
    if (c.needs.social < 40 && nearby.length > 0) {
      const best = nearby.sort(
        (a, b) => (c.relationships[b.id] ?? 0) - (c.relationships[a.id] ?? 0),
      )[0]
      c.state = "approaching"
      c.target = { ...best.position }
      c.interactingWith = best.id
      c.stateTimer = 0
      return
    }

    // tired → sleep
    if (c.needs.rest < 25) {
      c.state = "sleeping"
      c.target = null
      c.stateTimer = 0
      this.log(`${c.name} fell asleep`, [c.id], "state")
      this.addMemory(c.id, "fell asleep from exhaustion")
      return
    }

    // wander
    if (!c.target || distance(c.position, c.target) < 15 || c.stateTimer > 180) {
      const range = 120 + c.traits.curiosity * 160
      c.target = {
        x: clamp(c.position.x + randomInRange(-range, range), 40, this.width - 40),
        y: clamp(c.position.y + randomInRange(-range, range), 40, this.height - 40),
      }
      c.stateTimer = 0
    }
  }

  private move(c: Creature) {
    if (c.state === "sleeping" || c.state === "eating") {
      c.velocity.x *= 0.85
      c.velocity.y *= 0.85
      return
    }
    if (c.state === "socializing") {
      c.velocity.x *= 0.9
      c.velocity.y *= 0.9
      return
    }

    if (c.state === "approaching" && c.interactingWith) {
      const other = this.creatures.find((o) => o.id === c.interactingWith)
      if (other) c.target = { ...other.position }
    }

    if (!c.target) return

    const dx = c.target.x - c.position.x
    const dy = c.target.y - c.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 2) return

    const speed =
      c.state === "fleeing" ? 2.0
      : c.state === "seeking-food" ? 1.2
      : c.state === "approaching" ? 0.9
      : 0.5 + c.traits.curiosity * 0.3

    c.velocity.x = lerp(c.velocity.x, (dx / dist) * speed, 0.06)
    c.velocity.y = lerp(c.velocity.y, (dy / dist) * speed, 0.06)

    c.velocity.x += (Math.random() - 0.5) * 0.05
    c.velocity.y += (Math.random() - 0.5) * 0.05

    c.position.x = clamp(c.position.x + c.velocity.x, 10, this.width - 10)
    c.position.y = clamp(c.position.y + c.velocity.y, 10, this.height - 10)
  }

  private interact(c: Creature) {
    if (c.state === "seeking-food") {
      const food = this.food.find((f) => distance(c.position, f.position) < 18)
      if (food) {
        c.state = "eating"
        c.stateTimer = 0
        c.needs.energy = clamp(c.needs.energy + food.amount, 0, 100)
        this.food = this.food.filter((f) => f.id !== food.id)
        this.log(`${c.name} found food`, [c.id], "food")
        this.addMemory(c.id, "found food and ate")
      }
    }

    if (c.state === "approaching" && c.interactingWith) {
      const other = this.creatures.find((o) => o.id === c.interactingWith)
      if (other && distance(c.position, other.position) < 28) {
        if (other.state === "socializing" && other.interactingWith === c.id) {
          c.state = "socializing"
          c.stateTimer = 0
          return
        }

        c.state = "socializing"
        c.stateTimer = 0

        if (other.state === "approaching" && other.interactingWith === c.id) {
          other.state = "socializing"
          other.stateTimer = 0
        }

        c.needs.social = clamp(c.needs.social + 20, 0, 100)
        other.needs.social = clamp(other.needs.social + 12, 0, 100)

        c.relationships[other.id] = clamp((c.relationships[other.id] ?? 0) + 0.1, -1, 1)
        other.relationships[c.id] = clamp((other.relationships[c.id] ?? 0) + 0.05, -1, 1)

        this.log(`${c.name} and ${other.name} are chatting`, [c.id, other.id], "social")
        this.addMemory(c.id, `chatted with ${other.name}`)
        this.addMemory(other.id, `chatted with ${c.name}`)
      }
    }
  }

  poke(pos: Position, radius = 120) {
    let affected = 0
    for (const c of this.creatures) {
      const d = distance(c.position, pos)
      if (d < radius) {
        const dx = c.position.x - pos.x
        const dy = c.position.y - pos.y
        const dist = Math.max(1, d)
        c.target = {
          x: clamp(c.position.x + (dx / dist) * 180, 40, this.width - 40),
          y: clamp(c.position.y + (dy / dist) * 180, 40, this.height - 40),
        }
        c.state = "fleeing"
        c.stateTimer = 0
        c.interactingWith = null
        this.addMemory(c.id, "was startled by something")
        affected++
      }
    }
    if (affected > 0) {
      this.log(`Something startled ${affected} creature${affected > 1 ? "s" : ""}`, [], "state")
    }
  }
}
