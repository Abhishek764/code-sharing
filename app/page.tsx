"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { UserMenu } from "@/components/user-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Code2, Users, Shield, Zap, Plus } from "lucide-react"
import { RoomCreationDialog } from "@/components/room-creation-dialog"
import { RoomBrowser } from "@/components/room-browser"
import { createQuickRoom, joinRoomAction } from "@/app/actions/room-actions"
import Link from "next/link"

export default function HomePage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [roomId, setRoomId] = useState("")
  const [isCreatingRoom, setIsCreatingRoom] = useState(false)
  const [isJoiningRoom, setIsJoiningRoom] = useState(false)

  const createRoom = async () => {
    if (!user) {
      router.push("/auth/login")
      return
    }

    setIsCreatingRoom(true)
    try {
      const result = await createQuickRoom()
      if (result.success) {
        router.push(`/room/${result.roomId}`)
      } else {
        console.error("Error creating room:", result.error)
        alert(result.error)
      }
    } catch (error) {
      console.error("Error creating room:", error)
      alert("Failed to create room")
    } finally {
      setIsCreatingRoom(false)
    }
  }

  const joinRoom = async () => {
    if (!user) {
      router.push("/auth/login")
      return
    }

    if (!roomId.trim()) return

    setIsJoiningRoom(true)
    try {
      const result = await joinRoomAction(roomId)
      if (result.success) {
        router.push(`/room/${roomId}`)
      } else {
        console.error("Error joining room:", result.error)
        alert(result.error)
      }
    } catch (error) {
      console.error("Error joining room:", error)
      alert("Failed to join room")
    } finally {
      setIsJoiningRoom(false)
    }
  }

  const handleJoinRoomFromBrowser = async (roomId: string, password?: string) => {
    if (!user) {
      router.push("/auth/login")
      return
    }

    try {
      const result = await joinRoomAction(roomId, password)
      if (result.success) {
        router.push(`/room/${roomId}`)
      } else {
        console.error("Error joining room:", result.error)
        alert(result.error)
      }
    } catch (error) {
      console.error("Error joining room:", error)
      alert("Failed to join room. Please check your access permissions.")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold text-foreground">LiveCodeShare</h1>
            </div>
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-foreground mb-4">Real-time Collaborative Code Editor</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Code together in real-time with syntax highlighting, live cursors, and seamless collaboration
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <Card>
              <CardHeader className="text-center">
                <Code2 className="h-8 w-8 text-primary mx-auto mb-2" />
                <CardTitle className="text-lg">Syntax Highlighting</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  VS Code-like editing experience with support for JavaScript, Python, and C++
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <Users className="h-8 w-8 text-primary mx-auto mb-2" />
                <CardTitle className="text-lg">Live Collaboration</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  See real-time cursors and edits from all collaborators with conflict-free editing
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <Shield className="h-8 w-8 text-primary mx-auto mb-2" />
                <CardTitle className="text-lg">Secure Rooms</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Create private rooms with password protection and secure document isolation
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="text-center">
                <Zap className="h-8 w-8 text-primary mx-auto mb-2" />
                <CardTitle className="text-lg">Real-time Sync</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Low-latency WebSocket connections with automatic reconnection and offline support
                </CardDescription>
              </CardContent>
            </Card>
          </div>

          {/* Room Management Tabs */}
          {user ? (
            <Tabs defaultValue="quick-join" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="quick-join">Quick Join</TabsTrigger>
                <TabsTrigger value="browse">Browse Rooms</TabsTrigger>
                <TabsTrigger value="create">Create Room</TabsTrigger>
              </TabsList>

              <TabsContent value="quick-join" className="space-y-6">
                <div className="grid md:grid-cols-2 gap-8">
                  {/* Create Room */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Create New Room</CardTitle>
                      <CardDescription>Start a new collaborative coding session</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Button onClick={createRoom} className="w-full" disabled={isCreatingRoom}>
                        <Plus className="h-4 w-4 mr-2" />
                        {isCreatingRoom ? "Creating..." : "Create Room"}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Join Room */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Join Existing Room</CardTitle>
                      <CardDescription>Enter a room ID to join a collaborative session</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label htmlFor="room-id" className="block text-sm font-medium mb-2">
                          Room ID
                        </label>
                        <Input
                          id="room-id"
                          placeholder="Enter room ID"
                          value={roomId}
                          onChange={(e) => setRoomId(e.target.value)}
                        />
                      </div>
                      <Button onClick={joinRoom} className="w-full" disabled={!roomId.trim() || isJoiningRoom}>
                        {isJoiningRoom ? "Joining..." : "Join Room"}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="browse" className="space-y-6">
                <RoomBrowser onJoinRoom={handleJoinRoomFromBrowser} />
              </TabsContent>

              <TabsContent value="create" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Create Advanced Room</CardTitle>
                    <CardDescription>Set up a room with custom settings and privacy options</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RoomCreationDialog userId={user.id} onRoomCreated={(room) => router.push(`/room/${room.id}`)}>
                      <Button className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Create Advanced Room
                      </Button>
                    </RoomCreationDialog>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          ) : (
            <Card className="max-w-md mx-auto">
              <CardHeader className="text-center">
                <CardTitle>Get Started</CardTitle>
                <CardDescription>Sign in to create and join collaborative coding rooms</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button asChild className="w-full">
                  <Link href="/auth/signup">Create Account</Link>
                </Button>
                <Button asChild variant="outline" className="w-full bg-transparent">
                  <Link href="/auth/login">Sign In</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2024 LiveCodeShare. Built with Next.js, TypeScript, and WebSocket.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
