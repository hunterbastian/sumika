"use client"

import { useRef, useEffect, useCallback } from "react"
import { World } from "@/lib/world"
import { Creature, GodTool, Position } from "@/lib/types"
import { distance } from "@/lib/utils"

interface WorldCanvasProps {
  world: React.RefObject<World>
  selectedId: string | null
  onSelectCreature: (c: Creature | null) => void
  activeTool: GodTool
  paused: boolean
  onSync: () => void
}

export function WorldCanvas({
  world,
  selectedId,
  onSelectCreature,
  activeTool,
  paused,
  onSync,
}: WorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const rafRef = useRef(0)

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const selectedIdRef = useRef(selectedId)
  selectedIdRef.current = selectedId
  const onSyncRef = useRef(onSync)
  onSyncRef.current = onSync

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      const dpr = window.devicePixelRatio || 1
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      world.current.resize(width, height)
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [world])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")!
    if (!ctx) return

    function loop() {
      const w = world.current
      const dpr = window.devicePixelRatio || 1

      if (!pausedRef.current) {
        w.update()
        frameRef.current++
        if (frameRef.current % 12 === 0) onSyncRef.current()
      }

      ctx.save()
      ctx.scale(dpr, dpr)

      ctx.fillStyle = "#1C1B1A"
      ctx.fillRect(0, 0, w.width, w.height)

      // dot grid
      ctx.fillStyle = "#28272520"
      for (let x = 0; x < w.width; x += 40) {
        for (let y = 0; y < w.height; y += 40) {
          ctx.beginPath()
          ctx.arc(x, y, 0.7, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // interaction lines
      const drawnPairs = new Set<string>()
      for (const c of w.creatures) {
        if (c.state === "socializing" && c.interactingWith) {
          const key = [c.id, c.interactingWith].sort().join("-")
          if (drawnPairs.has(key)) continue
          drawnPairs.add(key)
          const other = w.creatures.find((o) => o.id === c.interactingWith)
          if (other) {
            ctx.strokeStyle = c.color + "30"
            ctx.lineWidth = 1
            ctx.setLineDash([4, 4])
            ctx.beginPath()
            ctx.moveTo(c.position.x, c.position.y)
            ctx.lineTo(other.position.x, other.position.y)
            ctx.stroke()
            ctx.setLineDash([])
          }
        }
      }

      // food
      for (const f of w.food) {
        ctx.fillStyle = "#D0A21530"
        ctx.beginPath()
        ctx.arc(f.position.x, f.position.y, 10, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = "#D0A215"
        ctx.save()
        ctx.translate(f.position.x, f.position.y)
        ctx.rotate(Math.PI / 4)
        ctx.fillRect(-3.5, -3.5, 7, 7)
        ctx.restore()
      }

      // creatures
      const frame = frameRef.current
      for (const c of w.creatures) {
        const { position: p, color, size, state, name } = c
        const selected = selectedIdRef.current === c.id

        // glow
        ctx.beginPath()
        ctx.arc(p.x, p.y, size + 6, 0, Math.PI * 2)
        ctx.fillStyle = color + "15"
        ctx.fill()

        // selection ring
        if (selected) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, size + 10, 0, Math.PI * 2)
          ctx.strokeStyle = "#CECDC370"
          ctx.lineWidth = 1.5
          ctx.setLineDash([3, 3])
          ctx.stroke()
          ctx.setLineDash([])
        }

        // body
        const breathe = state === "sleeping" ? 0.9 + Math.sin(frame * 0.03) * 0.05 : 1
        const pulse = state === "eating" ? 1 + Math.sin(frame * 0.15) * 0.12 : 1
        const r = size * breathe * pulse

        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fillStyle = state === "sleeping" ? color + "AA" : color
        ctx.fill()

        // name
        ctx.fillStyle = "#CECDC370"
        ctx.font = '9px "Geist Mono", monospace'
        ctx.textAlign = "center"
        ctx.fillText(name, p.x, p.y - size - 10)

        // state label
        const label =
          state === "seeking-food" ? "hungry"
          : state === "socializing" ? "chatting"
          : state === "eating" ? "eating"
          : state === "sleeping" ? "zzz"
          : state === "fleeing" ? "!"
          : ""
        if (label) {
          ctx.fillStyle = state === "fleeing" ? "#D14D41" : "#CECDC340"
          ctx.font = '8px "Geist Mono", monospace'
          ctx.fillText(label, p.x, p.y + size + 14)
        }

        // thought bubble (fades over ~4 seconds)
        if (c.thought && w.tick - c.thoughtTick < 240) {
          const age = (w.tick - c.thoughtTick) / 240
          const alpha = Math.max(0, 0.5 - age * 0.5)
          ctx.fillStyle = `rgba(206, 205, 195, ${alpha})`
          ctx.font = '7px "Geist Mono", monospace'
          const text = c.thought.length > 30 ? c.thought.slice(0, 30) + "..." : c.thought
          ctx.fillText(text, p.x, p.y + size + 24)
        }
      }

      // pause overlay
      if (pausedRef.current) {
        ctx.fillStyle = "#1C1B1A80"
        ctx.fillRect(0, 0, w.width, w.height)
        ctx.fillStyle = "#CECDC350"
        ctx.font = '13px "Geist Mono", monospace'
        ctx.textAlign = "center"
        ctx.fillText("paused", w.width / 2, w.height / 2)
      }

      ctx.restore()
      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [world])

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const pos: Position = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const w = world.current

      switch (activeTool) {
        case "select": {
          const hit = w.creatures.find((c) => distance(c.position, pos) < c.size + 8)
          onSelectCreature(hit ?? null)
          break
        }
        case "food":
          w.spawnFood(pos)
          break
        case "spawn":
          w.spawnCreature(pos)
          onSync()
          break
        case "poke":
          w.poke(pos)
          break
      }
    },
    [activeTool, world, onSelectCreature, onSync],
  )

  return (
    <div ref={containerRef} className="flex-1 relative overflow-hidden">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className={`block w-full h-full ${
          activeTool === "select" ? "cursor-default"
          : activeTool === "poke" ? "cursor-crosshair"
          : "cursor-cell"
        }`}
      />
    </div>
  )
}
