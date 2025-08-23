"use client"

import { useState, useEffect, useRef, useCallback } from "react"

export interface Operation {
  type: "insert" | "delete" | "retain"
  position: number
  content?: string
  length?: number
  userId: string
  timestamp: number
}

export interface User {
  id: string
  name: string
  color: string
  cursor?: { line: number; column: number }
  isActive: boolean
}

export interface CollaborationState {
  users: User[]
  isConnected: boolean
  connectionStatus: "connecting" | "connected" | "disconnected" | "reconnecting"
  lastSeen: Record<string, number>
}

class MockCollaborationService {
  private listeners: Map<string, Function[]> = new Map()
  private rooms: Map<string, { users: User[]; code: string; operations: Operation[] }> = new Map()
  private connectionDelay = 1000 // Simulate network delay

  constructor() {
    // Simulate periodic user activity
    setInterval(() => {
      this.simulateUserActivity()
    }, 3000)
  }

  connect(roomId: string, user: User) {
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        if (!this.rooms.has(roomId)) {
          this.rooms.set(roomId, { users: [], code: "", operations: [] })
        }

        const room = this.rooms.get(roomId)!
        const existingUserIndex = room.users.findIndex((u) => u.id === user.id)

        if (existingUserIndex >= 0) {
          room.users[existingUserIndex] = { ...user, isActive: true }
        } else {
          room.users.push({ ...user, isActive: true })
        }

        this.emit(roomId, "user-joined", user)
        this.emit(roomId, "users-updated", room.users)
        resolve()
      }, this.connectionDelay)
    })
  }

  disconnect(roomId: string, userId: string) {
    const room = this.rooms.get(roomId)
    if (room) {
      const userIndex = room.users.findIndex((u) => u.id === userId)
      if (userIndex >= 0) {
        room.users[userIndex].isActive = false
        this.emit(roomId, "user-left", userId)
        this.emit(
          roomId,
          "users-updated",
          room.users.filter((u) => u.isActive),
        )
      }
    }
  }

  sendOperation(roomId: string, operation: Operation) {
    const room = this.rooms.get(roomId)
    if (room) {
      room.operations.push(operation)
      // Simulate network delay
      setTimeout(
        () => {
          this.emit(roomId, "operation", operation)
        },
        Math.random() * 200 + 50,
      )
    }
  }

  updateCursor(roomId: string, userId: string, cursor: { line: number; column: number }) {
    const room = this.rooms.get(roomId)
    if (room) {
      const user = room.users.find((u) => u.id === userId)
      if (user) {
        user.cursor = cursor
        this.emit(roomId, "cursor-updated", { userId, cursor })
      }
    }
  }

  private simulateUserActivity() {
    // Simulate random user cursor movements and typing
    this.rooms.forEach((room, roomId) => {
      room.users.forEach((user) => {
        if (user.isActive && user.id !== "current-user" && Math.random() > 0.7) {
          const newCursor = {
            line: Math.floor(Math.random() * 20) + 1,
            column: Math.floor(Math.random() * 50) + 1,
          }
          user.cursor = newCursor
          this.emit(roomId, "cursor-updated", { userId: user.id, cursor: newCursor })
        }
      })
    })
  }

  on(roomId: string, event: string, callback: Function) {
    const key = `${roomId}:${event}`
    if (!this.listeners.has(key)) {
      this.listeners.set(key, [])
    }
    this.listeners.get(key)!.push(callback)
  }

  off(roomId: string, event: string, callback: Function) {
    const key = `${roomId}:${event}`
    const listeners = this.listeners.get(key)
    if (listeners) {
      const index = listeners.indexOf(callback)
      if (index >= 0) {
        listeners.splice(index, 1)
      }
    }
  }

  private emit(roomId: string, event: string, data: any) {
    const key = `${roomId}:${event}`
    const listeners = this.listeners.get(key) || []
    listeners.forEach((callback) => callback(data))
  }
}

const collaborationService = new MockCollaborationService()

export function useCollaboration(roomId: string, currentUser: User) {
  const [state, setState] = useState<CollaborationState>({
    users: [],
    isConnected: false,
    connectionStatus: "connecting",
    lastSeen: {},
  })

  const operationQueue = useRef<Operation[]>([])
  const isApplyingOperation = useRef(false)

  useEffect(() => {
    if (!roomId || !currentUser.id) return

    setState((prev) => ({ ...prev, connectionStatus: "connecting" }))

    const connect = async () => {
      try {
        await collaborationService.connect(roomId, currentUser)
        setState((prev) => ({
          ...prev,
          isConnected: true,
          connectionStatus: "connected",
        }))
      } catch (error) {
        console.error("Failed to connect:", error)
        setState((prev) => ({
          ...prev,
          isConnected: false,
          connectionStatus: "disconnected",
        }))
      }
    }

    connect()

    return () => {
      collaborationService.disconnect(roomId, currentUser.id)
    }
  }, [roomId, currentUser]) // Updated to include currentUser

  useEffect(() => {
    if (!roomId) return

    const handleUsersUpdated = (users: User[]) => {
      setState((prev) => ({ ...prev, users }))
    }

    const handleCursorUpdated = ({ userId, cursor }: { userId: string; cursor: { line: number; column: number } }) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((user) => (user.id === userId ? { ...user, cursor } : user)),
      }))
    }

    collaborationService.on(roomId, "users-updated", handleUsersUpdated)
    collaborationService.on(roomId, "cursor-updated", handleCursorUpdated)

    return () => {
      collaborationService.off(roomId, "users-updated", handleUsersUpdated)
      collaborationService.off(roomId, "cursor-updated", handleCursorUpdated)
    }
  }, [roomId])

  const sendOperation = useCallback(
    (operation: Operation) => {
      if (!state.isConnected) {
        operationQueue.current.push(operation)
        return
      }

      collaborationService.sendOperation(roomId, operation)
    },
    [roomId, state.isConnected],
  )

  const updateCursor = useCallback(
    (cursor: { line: number; column: number }) => {
      if (state.isConnected) {
        collaborationService.updateCursor(roomId, currentUser.id, cursor)
      }
    },
    [roomId, currentUser.id, state.isConnected],
  )

  useEffect(() => {
    if (state.isConnected && operationQueue.current.length > 0) {
      operationQueue.current.forEach((op) => {
        collaborationService.sendOperation(roomId, op)
      })
      operationQueue.current = []
    }
  }, [state.isConnected, roomId])

  return {
    ...state,
    sendOperation,
    updateCursor,
  }
}

export class OperationalTransform {
  static transform(op1: Operation, op2: Operation): [Operation, Operation] {
    // Simple OT implementation for basic conflict resolution
    if (op1.type === "insert" && op2.type === "insert") {
      if (op1.position <= op2.position) {
        return [op1, { ...op2, position: op2.position + (op1.content?.length || 0) }]
      } else {
        return [{ ...op1, position: op1.position + (op2.content?.length || 0) }, op2]
      }
    }

    if (op1.type === "delete" && op2.type === "delete") {
      if (op1.position <= op2.position) {
        return [op1, { ...op2, position: Math.max(op2.position - (op1.length || 0), op1.position) }]
      } else {
        return [{ ...op1, position: op1.position - (op2.length || 0) }, op2]
      }
    }

    if (op1.type === "insert" && op2.type === "delete") {
      if (op1.position <= op2.position) {
        return [op1, { ...op2, position: op2.position + (op1.content?.length || 0) }]
      } else {
        return [{ ...op1, position: Math.max(op1.position - (op2.length || 0), op2.position) }, op2]
      }
    }

    if (op1.type === "delete" && op2.type === "insert") {
      if (op1.position < op2.position) {
        return [op1, { ...op2, position: Math.max(op2.position - (op1.length || 0), op1.position) }]
      } else {
        return [{ ...op1, position: op1.position + (op2.content?.length || 0) }, op2]
      }
    }

    return [op1, op2]
  }

  static apply(text: string, operation: Operation): string {
    switch (operation.type) {
      case "insert":
        return text.slice(0, operation.position) + (operation.content || "") + text.slice(operation.position)

      case "delete":
        return text.slice(0, operation.position) + text.slice(operation.position + (operation.length || 0))

      case "retain":
        return text

      default:
        return text
    }
  }
}
