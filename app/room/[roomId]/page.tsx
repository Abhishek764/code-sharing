"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { EditorLayout } from "@/components/editor-layout"
import { CollaborativeEditor } from "@/components/collaborative-editor"
import { ClientDatabaseService } from "@/lib/database"
import { initializeRoomAction } from "@/app/actions/room-actions"
import type { User } from "@/hooks/use-collaboration"
import type { Room, Document } from "@/lib/database"

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const { user, loading } = useAuth()
  const roomId = params.roomId as string

  const [initializationState, setInitializationState] = useState<"idle" | "initializing" | "completed" | "error">(
    "idle",
  )
  const initializationAttemptRef = useRef<string | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  const [room, setRoom] = useState<Room | null>(null)
  const [document, setDocument] = useState<Document | null>(null)
  const [language, setLanguage] = useState<"javascript" | "python" | "cpp">("javascript")
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const initializeRoom = useCallback(async () => {
    const attemptId = `${roomId}-${Date.now()}`

    if (initializationState === "initializing" || initializationState === "completed") {
      console.log("[v0] Skipping initialization - already in progress or completed")
      return
    }

    if (initializationAttemptRef.current === attemptId) {
      console.log("[v0] Skipping duplicate initialization attempt")
      return
    }

    initializationAttemptRef.current = attemptId
    setInitializationState("initializing")

    try {
      console.log("[v0] Starting room initialization for:", roomId)
      setIsLoading(true)
      setError(null)

      const result = await initializeRoomAction(roomId)

      if (initializationAttemptRef.current !== attemptId) {
        console.log("[v0] Initialization attempt outdated, skipping")
        return
      }

      if (!result.success) {
        if (result.requiresAuth) {
          router.push("/auth/login")
          return
        }
        setError(result.error || "Failed to initialize room")
        setInitializationState("error")
        return
      }

      const { room: roomData, document: documentData, participants } = result.data

      setRoom(roomData)
      setLanguage(roomData.language as "javascript" | "python" | "cpp")
      setDocument(documentData)

      // Set up current user
      const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Anonymous"
      const userColors = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#06b6d4"]
      const userColor = userColors[Math.floor(Math.random() * userColors.length)]

      const currentUserData: User = {
        id: user!.id,
        name: displayName,
        color: userColor,
        isActive: true,
      }

      setCurrentUser(currentUserData)

      // Get room participants
      const participantUsers: User[] = participants.map((p) => ({
        id: p.user_id,
        name: p.profile?.display_name || "Anonymous",
        color: userColors[Math.floor(Math.random() * userColors.length)],
        isActive: p.is_active,
        cursor: {
          line: Math.floor(p.cursor_position / 100),
          column: p.cursor_position % 100,
        },
      }))

      setUsers(participantUsers)
      setIsConnected(true)

      // Set up real-time subscriptions using client-side service
      const clientDb = new ClientDatabaseService()
      const subscription = clientDb.subscribeToRoom(roomId, (payload) => {
        console.log("[v0] Real-time update:", payload)
        // Handle real-time updates here
      })

      cleanupRef.current = () => {
        subscription.unsubscribe()
      }

      setInitializationState("completed")
      console.log("[v0] Room initialization completed successfully")
    } catch (error) {
      console.error("[v0] Error initializing room:", error)
      setError("Failed to load room. Please check your permissions.")
      setInitializationState("error")
    } finally {
      setIsLoading(false)
    }
  }, [roomId, user, router])

  useEffect(() => {
    if (loading || !user || !roomId || initializationState !== "idle") {
      return
    }

    const timeoutId = setTimeout(() => {
      initializeRoom()
    }, 100)

    return () => {
      clearTimeout(timeoutId)
    }
  }, [loading, user, roomId, initializationState, initializeRoom])

  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current()
        cleanupRef.current = null
      }
      initializationAttemptRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!loading && !user) {
      router.push("/auth/login")
    }
  }, [loading, user, router])

  const getDefaultCode = (lang: "javascript" | "python" | "cpp") => {
    if (document?.content) {
      return document.content
    }

    switch (lang) {
      case "javascript":
        return `// Welcome to LiveCodeShare Room: ${room?.name || roomId}
// Start coding in JavaScript - changes sync in real-time!

function greet(name) {
  return \`Hello, \${name}! Welcome to collaborative coding.\`;
}

console.log(greet("Developer"));

// Try editing this code - you'll see other users' cursors and changes!`
      case "python":
        return `# Welcome to LiveCodeShare Room: ${room?.name || roomId}
# Start coding in Python - changes sync in real-time!

def greet(name):
    return f"Hello, {name}! Welcome to collaborative coding."

print(greet("Developer"))

# Try editing this code - you'll see other users' cursors and changes!`
      case "cpp":
        return `// Welcome to LiveCodeShare Room: ${room?.name || roomId}
// Start coding in C++ - changes sync in real-time!

#include <iostream>
#include <string>

std::string greet(const std::string& name) {
    return "Hello, " + name + "! Welcome to collaborative coding.";
}

int main() {
    std::cout << greet("Developer") << std::endl;
    return 0;
}

// Try editing this code - you'll see other users' cursors and changes!`
      default:
        return ""
    }
  }

  const handleLanguageChange = async (newLanguage: "javascript" | "python" | "cpp") => {
    setLanguage(newLanguage)
    // TODO: Update room language in database
    console.log("[v0] Language changed to:", newLanguage)
  }

  const handleRetry = () => {
    setError(null)
    setIsLoading(true)
    setInitializationState("idle")
    initializationAttemptRef.current = null
  }

  if (loading || isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading room...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          {error.includes("Service temporarily unavailable") ? (
            <div className="space-x-4">
              <button onClick={handleRetry} className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                Retry
              </button>
              <button onClick={() => router.push("/")} className="text-blue-500 hover:underline">
                Go back to home
              </button>
            </div>
          ) : (
            <button onClick={() => router.push("/")} className="text-blue-500 hover:underline">
              Go back to home
            </button>
          )}
        </div>
      </div>
    )
  }

  if (!currentUser || !room) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Setting up room...</p>
        </div>
      </div>
    )
  }

  return (
    <EditorLayout
      roomId={roomId}
      currentUser={currentUser.name}
      users={users}
      isConnected={isConnected}
      isPrivate={!room.is_public}
    >
      <CollaborativeEditor
        roomId={roomId}
        currentUser={currentUser}
        initialCode={getDefaultCode(language)}
        language={language}
        onLanguageChange={handleLanguageChange}
      />
    </EditorLayout>
  )
}
