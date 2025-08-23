"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, Lock, Code } from "lucide-react"
import { roomService, type Room } from "@/lib/room-service"

interface RoomCreationDialogProps {
  userId: string
  onRoomCreated: (room: Room) => void
  children?: React.ReactNode
}

export function RoomCreationDialog({ userId, onRoomCreated, children }: RoomCreationDialogProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    language: "javascript" as "javascript" | "python" | "cpp",
    isPrivate: false,
    password: "",
    maxUsers: 10,
  })
  const [isCreating, setIsCreating] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    setIsCreating(true)
    try {
      const room = roomService.createRoom({
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        isPrivate: formData.isPrivate,
        password: formData.isPrivate && formData.password ? formData.password : undefined,
        language: formData.language,
        maxUsers: formData.maxUsers,
        createdBy: userId,
      })

      onRoomCreated(room)
      setOpen(false)

      // Reset form
      setFormData({
        name: "",
        description: "",
        language: "javascript",
        isPrivate: false,
        password: "",
        maxUsers: 10,
      })
    } catch (error) {
      console.error("Failed to create room:", error)
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Room
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Room</DialogTitle>
          <DialogDescription>Set up a new collaborative coding session</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="room-name">Room Name</Label>
            <Input
              id="room-name"
              placeholder="My Coding Session"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="room-description">Description (Optional)</Label>
            <Textarea
              id="room-description"
              placeholder="What are you working on?"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <Select
                value={formData.language}
                onValueChange={(value: "javascript" | "python" | "cpp") =>
                  setFormData({ ...formData, language: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="javascript">
                    <div className="flex items-center gap-2">
                      <Code className="h-4 w-4" />
                      JavaScript
                    </div>
                  </SelectItem>
                  <SelectItem value="python">
                    <div className="flex items-center gap-2">
                      <Code className="h-4 w-4" />
                      Python
                    </div>
                  </SelectItem>
                  <SelectItem value="cpp">
                    <div className="flex items-center gap-2">
                      <Code className="h-4 w-4" />
                      C++
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="max-users">Max Users</Label>
              <Select
                value={formData.maxUsers.toString()}
                onValueChange={(value) => setFormData({ ...formData, maxUsers: Number.parseInt(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 users</SelectItem>
                  <SelectItem value="10">10 users</SelectItem>
                  <SelectItem value="20">20 users</SelectItem>
                  <SelectItem value="50">50 users</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Switch
                id="private-room"
                checked={formData.isPrivate}
                onCheckedChange={(checked) => setFormData({ ...formData, isPrivate: checked })}
              />
              <Label htmlFor="private-room" className="flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Private Room
              </Label>
            </div>
          </div>

          {formData.isPrivate && (
            <div className="space-y-2">
              <Label htmlFor="room-password">Password</Label>
              <Input
                id="room-password"
                type="password"
                placeholder="Enter room password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.name.trim() || isCreating}>
              {isCreating ? "Creating..." : "Create Room"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
