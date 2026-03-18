"use client"

import { useRef, useState, useCallback, useEffect } from "react"
import { World } from "@/lib/world"
import { Creature, GodTool, WorldEvent } from "@/lib/types"
import { WorldCanvas } from "@/components/world-canvas"
import { Sidebar } from "@/components/sidebar"
import { Toolbar } from "@/components/toolbar"
import { saveWorld, loadWorld } from "@/lib/persistence"

export default function Home() {
  const worldRef = useRef(new World(800, 600))
  const [selectedCreature, setSelectedCreature] = useState<Creature | null>(null)
  const selectedIdRef = useRef<string | null>(null)
  const [activeTool, setActiveTool] = useState<GodTool>("select")
  const [paused, setPaused] = useState(false)
  const [events, setEvents] = useState<WorldEvent[]>([])
  const [tick, setTick] = useState(0)
  const [creatures, setCreatures] = useState<Creature[]>([])
  const [ready, setReady] = useState(false)
  const [aiStatus, setAiStatus] = useState<"checking" | "active" | "off">("checking")
  const aiCheckedRef = useRef(false)
  const pendingRef = useRef(false)

  // init: load saved state or create fresh world
  useEffect(() => {
    const saved = loadWorld()
    if (saved && saved.creatures.length > 0) {
      worldRef.current.restore(saved.creatures, saved.food, saved.tick)
    } else {
      worldRef.current.init(8)
    }
    setReady(true)
  }, [])

  // auto-save every 30 seconds + on unload
  useEffect(() => {
    if (!ready) return

    const save = () => {
      const w = worldRef.current
      saveWorld(w.creatures, w.food, w.tick)
    }

    const interval = setInterval(save, 30000)
    window.addEventListener("beforeunload", save)
    return () => {
      clearInterval(interval)
      window.removeEventListener("beforeunload", save)
      save()
    }
  }, [ready])

  // AI decision polling
  useEffect(() => {
    if (!ready) return

    const poll = async () => {
      if (pendingRef.current || paused) return

      const w = worldRef.current
      // find creature most in need of a decision
      const candidate = w.creatures
        .filter((c) => c.state === "wandering" && w.tick - c.lastDecisionTick > 180)
        .sort((a, b) => a.lastDecisionTick - b.lastDecisionTick)[0]

      if (!candidate) return

      const ctx = w.getCreatureContext(candidate.id)
      if (!ctx) return

      pendingRef.current = true

      try {
        const res = await fetch("/api/decide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(ctx),
        })

        if (res.status === 503) {
          // no API key — disable AI
          setAiStatus("off")
          return
        }

        if (!res.ok) return

        const decision = await res.json()
        if (decision.action && decision.thought) {
          w.applyDecision(candidate.id, decision)
          if (!aiCheckedRef.current) {
            setAiStatus("active")
            aiCheckedRef.current = true
          }
        }
      } catch {
        if (!aiCheckedRef.current) {
          setAiStatus("off")
          aiCheckedRef.current = true
        }
      } finally {
        pendingRef.current = false
      }
    }

    const interval = setInterval(poll, 3000)
    // first check after 2 seconds
    const timeout = setTimeout(poll, 2000)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [ready, paused])

  const handleSync = useCallback(() => {
    const w = worldRef.current
    setEvents([...w.events.slice(0, 50)])
    setTick(w.tick)
    setCreatures([...w.creatures])
    const sid = selectedIdRef.current
    if (sid) {
      const updated = w.creatures.find((c) => c.id === sid)
      if (updated) setSelectedCreature({ ...updated, relationships: { ...updated.relationships } })
    }
  }, [])

  const handleSelect = useCallback((c: Creature | null) => {
    selectedIdRef.current = c?.id ?? null
    setSelectedCreature(c ? { ...c, relationships: { ...c.relationships } } : null)
  }, [])

  if (!ready) return null

  return (
    <div className="flex h-screen bg-[#1C1B1A]">
      <div className="flex-1 relative">
        <WorldCanvas
          world={worldRef}
          selectedId={selectedIdRef.current}
          onSelectCreature={handleSelect}
          activeTool={activeTool}
          paused={paused}
          onSync={handleSync}
        />
        <Toolbar
          activeTool={activeTool}
          onToolChange={setActiveTool}
          paused={paused}
          onTogglePause={() => setPaused((p) => !p)}
        />
      </div>
      <Sidebar
        creature={selectedCreature}
        creatures={creatures}
        events={events}
        tick={tick}
        aiStatus={aiStatus}
      />
    </div>
  )
}
