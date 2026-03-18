export interface Position {
  x: number
  y: number
}

export interface Traits {
  curiosity: number
  sociability: number
  boldness: number
  metabolism: number
}

export interface Needs {
  energy: number
  social: number
  rest: number
}

export type CreatureState =
  | "wandering"
  | "seeking-food"
  | "eating"
  | "approaching"
  | "socializing"
  | "sleeping"
  | "fleeing"

export interface Creature {
  id: string
  name: string
  position: Position
  velocity: Position
  traits: Traits
  needs: Needs
  state: CreatureState
  color: string
  size: number
  relationships: Record<string, number>
  stateTimer: number
  target: Position | null
  interactingWith: string | null
  // personality & memory
  personality: string
  thought: string
  thoughtTick: number
  memories: string[]
  lastDecisionTick: number
}

export interface Food {
  id: string
  position: Position
  amount: number
}

export interface WorldEvent {
  tick: number
  message: string
  creatureIds: string[]
  type: "social" | "food" | "state" | "spawn"
}

export type GodTool = "select" | "food" | "spawn" | "poke"
