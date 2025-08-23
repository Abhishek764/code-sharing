"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Copy, Users, Wifi, WifiOff, Lock, Settings, Code2 } from "lucide-react"

interface User {
  id: string
  name: string
  color: string
  cursor?: { line: number; column: number }
}

interface EditorLayoutProps {
  roomId: string
  currentUser: string
  users: User[]
  isConnected: boolean
  isPrivate?: boolean
  children: React.ReactNode
}

export function EditorLayout({
  roomId,
  currentUser,
  users,
  isConnected,
  isPrivate = false,
  children,
}: EditorLayoutProps) {
  const [copied, setCopied] = useState(false)

  const copyRoomLink = async () => {
    const url = `${window.location.origin}/room/${roomId}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top Navbar */}
      <header className="border-b border-border bg-card">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Code2 className="h-6 w-6 text-primary" />
              <span className="font-semibold text-foreground">LiveCodeShare</span>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono">
                {roomId}
              </Badge>
              {isPrivate && <Lock className="h-4 w-4 text-muted-foreground" />}
              <Button variant="ghost" size="sm" onClick={copyRoomLink} className="h-8">
                <Copy className="h-4 w-4" />
                {copied ? "Copied!" : "Copy Link"}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {users.length} user{users.length !== 1 ? "s" : ""}
              </span>
            </div>

            <Badge variant="outline" className="text-xs">
              {currentUser}
            </Badge>

            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Active Users */}
        <aside className="w-64 border-r border-border bg-card p-4">
          <h3 className="font-semibold text-foreground mb-4">Active Users</h3>
          <div className="space-y-2">
            {users.map((user) => (
              <div key={user.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: user.color }} />
                <span className="text-sm text-foreground">{user.name}</span>
                {user.id === currentUser && (
                  <Badge variant="secondary" className="text-xs ml-auto">
                    You
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* Main Editor Area */}
        <main className="flex-1 flex flex-col">
          <div className="flex-1 overflow-hidden">{children}</div>
        </main>
      </div>

      {/* Bottom Status Bar */}
      <footer className="border-t border-border bg-card px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <Wifi className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-green-600">Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4 text-red-500" />
                  <span className="text-sm text-red-600">Disconnected</span>
                </>
              )}
            </div>

            <div className="text-sm text-muted-foreground">Room: {roomId}</div>
          </div>

          <div className="text-sm text-muted-foreground">
            {users.length} active user{users.length !== 1 ? "s" : ""}
          </div>
        </div>
      </footer>
    </div>
  )
}
