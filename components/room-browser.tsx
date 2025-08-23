"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, Users, Clock, Code, Lock, Eye } from "lucide-react"
import { roomService, type Room } from "@/lib/room-service"

interface RoomBrowserProps {
  onJoinRoom: (roomId: string, password?: string) => void
}

export function RoomBrowser({ onJoinRoom }: RoomBrowserProps) {
  const [rooms, setRooms] = useState<Room[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)
  const [password, setPassword] = useState("")
  const [isJoining, setIsJoining] = useState(false)

  useEffect(() => {
    loadRooms()
  }, [])

  const loadRooms = () => {
    const publicRooms = roomService.getRooms(false)
    setRooms(publicRooms)
  }

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    if (query.trim()) {
      const searchResults = roomService.searchRooms(query)
      setRooms(searchResults)
    } else {
      loadRooms()
    }
  }

  const handleJoinRoom = async (room: Room) => {
    if (room.hasPassword) {
      setSelectedRoom(room)
      return
    }

    setIsJoining(true)
    try {
      onJoinRoom(room.id)
    } finally {
      setIsJoining(false)
    }
  }

  const handleJoinPrivateRoom = async () => {
    if (!selectedRoom) return

    setIsJoining(true)
    try {
      onJoinRoom(selectedRoom.id, password)
      setSelectedRoom(null)
      setPassword("")
    } finally {
      setIsJoining(false)
    }
  }

  const getLanguageIcon = (language: string) => {
    return <Code className="h-4 w-4" />
  }

  const formatTimeAgo = (date: Date) => {
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search rooms..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" onClick={loadRooms}>
          <Eye className="h-4 w-4 mr-2" />
          Browse All
        </Button>
      </div>

      <div className="grid gap-4">
        {rooms.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center py-8">
              <div className="text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No rooms found</p>
                <p className="text-sm text-muted-foreground">Try creating a new room or adjusting your search</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          rooms.map((room) => (
            <Card key={room.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      {room.name}
                      {room.hasPassword && <Lock className="h-4 w-4 text-muted-foreground" />}
                    </CardTitle>
                    {room.description && <CardDescription>{room.description}</CardDescription>}
                  </div>
                  <Button onClick={() => handleJoinRoom(room)} disabled={isJoining} size="sm">
                    Join
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      {getLanguageIcon(room.language)}
                      <span className="capitalize">{room.language}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>
                        {room.activeUsers}/{room.maxUsers || "∞"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-4 w-4" />
                      <span>{formatTimeAgo(room.lastActivity)}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {room.isPrivate && <Badge variant="secondary">Private</Badge>}
                    <Badge variant="outline">{room.language}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Password Dialog */}
      <Dialog open={!!selectedRoom} onOpenChange={() => setSelectedRoom(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Join Private Room</DialogTitle>
            <DialogDescription>This room requires a password to join: {selectedRoom?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              type="password"
              placeholder="Enter room password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJoinPrivateRoom()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedRoom(null)}>
              Cancel
            </Button>
            <Button onClick={handleJoinPrivateRoom} disabled={!password || isJoining}>
              {isJoining ? "Joining..." : "Join Room"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
