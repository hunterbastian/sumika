"use client"

import { Creature, WorldEvent } from "@/lib/types"

interface SidebarProps {
  creature: Creature | null
  creatures: Creature[]
  events: WorldEvent[]
  tick: number
  aiStatus: "checking" | "active" | "off"
}

function NeedBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-neutral-500 w-12 font-mono">{label}</span>
      <div className="flex-1 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-[10px] text-neutral-600 font-mono w-7 text-right">
        {Math.round(value)}
      </span>
    </div>
  )
}

function TraitDots({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] text-neutral-500 font-mono">{label}</span>
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 rounded-full ${
              i < Math.round(value * 5) ? "bg-neutral-400" : "bg-neutral-800"
            }`}
          />
        ))}
      </div>
    </div>
  )
}

export function Sidebar({ creature, creatures, events, tick, aiStatus }: SidebarProps) {
  return (
    <div className="w-72 bg-[#1C1B1A] border-l border-neutral-800 flex flex-col h-full">
      {/* header */}
      <div className="px-4 py-3 border-b border-neutral-800">
        <div className="flex items-baseline justify-between">
          <span className="text-[10px] text-neutral-500 font-mono uppercase tracking-widest">
            Vivarium
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-neutral-600 font-mono">
              tick {tick} · {creatures.length}
            </span>
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                aiStatus === "active" ? "bg-green-500"
                : aiStatus === "checking" ? "bg-amber-500 animate-pulse"
                : "bg-neutral-700"
              }`}
              title={`AI: ${aiStatus}`}
            />
          </div>
        </div>
      </div>

      {/* creature panel */}
      <div className="px-4 py-3 border-b border-neutral-800 min-h-[180px]">
        {creature ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: creature.color }} />
              <span className="text-sm text-neutral-200 font-mono">{creature.name}</span>
              <span className="text-[10px] text-neutral-600 font-mono ml-auto">
                {creature.state}
              </span>
            </div>

            {/* thought */}
            {creature.thought && (
              <div className="text-[10px] text-neutral-400 font-mono italic leading-relaxed">
                &ldquo;{creature.thought}&rdquo;
              </div>
            )}

            {/* personality */}
            <div className="text-[10px] text-neutral-600 font-mono leading-relaxed">
              {creature.personality}
            </div>

            <div className="space-y-1.5">
              <NeedBar label="energy" value={creature.needs.energy} color="#D0A215" />
              <NeedBar label="social" value={creature.needs.social} color="#4385BE" />
              <NeedBar label="rest" value={creature.needs.rest} color="#8B7EC8" />
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <TraitDots label="curious" value={creature.traits.curiosity} />
              <TraitDots label="social" value={creature.traits.sociability} />
              <TraitDots label="bold" value={creature.traits.boldness} />
            </div>

            {Object.keys(creature.relationships).length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] text-neutral-600 font-mono">relationships</span>
                {Object.entries(creature.relationships).map(([id, affinity]) => {
                  const other = creatures.find((c) => c.id === id)
                  return (
                    <div key={id} className="flex items-center gap-2 text-[10px] font-mono">
                      <span className="text-neutral-500">{other?.name ?? id}</span>
                      <span className={affinity > 0 ? "text-green-600" : "text-red-600"}>
                        {affinity > 0 ? "+" : ""}
                        {affinity.toFixed(2)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {/* memories */}
            {creature.memories.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] text-neutral-600 font-mono">memories</span>
                {creature.memories.slice(-5).map((m, i) => (
                  <div key={i} className="text-[10px] text-neutral-600 font-mono">
                    {m}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <span className="text-[10px] text-neutral-700 font-mono">
              click a creature to inspect
            </span>
          </div>
        )}
      </div>

      {/* event log */}
      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="px-4 py-2 border-b border-neutral-800">
          <span className="text-[10px] text-neutral-600 font-mono uppercase tracking-widest">
            Events
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
          {events.map((event, i) => (
            <div key={`${event.tick}-${i}`} className="flex gap-2 text-[10px] font-mono">
              <span className="text-neutral-700 shrink-0">{event.tick}</span>
              <span
                className={
                  event.type === "social" ? "text-blue-400/60"
                  : event.type === "food" ? "text-amber-400/60"
                  : event.type === "spawn" ? "text-green-400/60"
                  : "text-neutral-500"
                }
              >
                {event.message}
              </span>
            </div>
          ))}
          {events.length === 0 && (
            <span className="text-[10px] text-neutral-700 font-mono">waiting...</span>
          )}
        </div>
      </div>
    </div>
  )
}
