"use client"

import { GodTool } from "@/lib/types"

interface ToolbarProps {
  activeTool: GodTool
  onToolChange: (tool: GodTool) => void
  paused: boolean
  onTogglePause: () => void
}

const TOOLS: { id: GodTool; label: string; icon: string }[] = [
  { id: "select", label: "Select", icon: "◇" },
  { id: "food", label: "Food", icon: "◆" },
  { id: "spawn", label: "Spawn", icon: "+" },
  { id: "poke", label: "Poke", icon: "✦" },
]

export function Toolbar({ activeTool, onToolChange, paused, onTogglePause }: ToolbarProps) {
  return (
    <div className="absolute top-4 left-4 flex items-center gap-1 bg-[#1C1B1A]/90 border border-neutral-800 rounded-lg p-1 backdrop-blur-sm z-10">
      {TOOLS.map((tool) => (
        <button
          key={tool.id}
          onClick={() => onToolChange(tool.id)}
          className={`px-2.5 py-1.5 text-[11px] font-mono rounded-md transition-colors ${
            activeTool === tool.id
              ? "bg-neutral-800 text-neutral-200"
              : "text-neutral-500 hover:text-neutral-300"
          }`}
          title={tool.label}
        >
          <span className="mr-1">{tool.icon}</span>
          {tool.label}
        </button>
      ))}
      <div className="w-px h-5 bg-neutral-800 mx-1" />
      <button
        onClick={onTogglePause}
        className="px-2.5 py-1.5 text-[11px] font-mono rounded-md text-neutral-500 hover:text-neutral-300 transition-colors"
      >
        {paused ? "▶" : "⏸"}
      </button>
    </div>
  )
}
