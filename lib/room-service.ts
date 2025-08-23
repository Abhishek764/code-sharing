"use client"

export interface Room {
  id: string
  name: string
  description?: string
  isPrivate: boolean
  hasPassword: boolean
  createdBy: string
  createdAt: Date
  lastActivity: Date
  activeUsers: number
  language: "javascript" | "python" | "cpp"
  maxUsers?: number
}

export interface UserProfile {
  id: string
  name: string
  email?: string
  avatar?: string
  color: string
  joinedAt: Date
  lastSeen: Date
  preferences: {
    theme: "light" | "dark"
    fontSize: number
    tabSize: number
  }
}

class RoomService {
  private rooms: Map<string, Room> = new Map()
  private userProfiles: Map<string, UserProfile> = new Map()
  private roomPasswords: Map<string, string> = new Map()

  constructor() {
    // Initialize with some demo rooms
    this.initializeDemoRooms()
  }

  private initializeDemoRooms() {
    const demoRooms: Room[] = [
      {
        id: "demo-js-room",
        name: "JavaScript Playground",
        description: "Learn and practice JavaScript together",
        isPrivate: false,
        hasPassword: false,
        createdBy: "system",
        createdAt: new Date(Date.now() - 86400000), // 1 day ago
        lastActivity: new Date(Date.now() - 3600000), // 1 hour ago
        activeUsers: 3,
        language: "javascript",
        maxUsers: 10,
      },
      {
        id: "demo-python-room",
        name: "Python Study Group",
        description: "Collaborative Python learning session",
        isPrivate: false,
        hasPassword: false,
        createdBy: "system",
        createdAt: new Date(Date.now() - 172800000), // 2 days ago
        lastActivity: new Date(Date.now() - 1800000), // 30 minutes ago
        activeUsers: 2,
        language: "python",
        maxUsers: 8,
      },
      {
        id: "demo-cpp-room",
        name: "C++ Advanced Topics",
        description: "Advanced C++ programming concepts",
        isPrivate: true,
        hasPassword: true,
        createdBy: "system",
        createdAt: new Date(Date.now() - 259200000), // 3 days ago
        lastActivity: new Date(Date.now() - 7200000), // 2 hours ago
        activeUsers: 1,
        language: "cpp",
        maxUsers: 5,
      },
    ]

    demoRooms.forEach((room) => {
      this.rooms.set(room.id, room)
    })

    // Set password for private room
    this.roomPasswords.set("demo-cpp-room", "advanced123")
  }

  createRoom(options: {
    name: string
    description?: string
    isPrivate: boolean
    password?: string
    language: "javascript" | "python" | "cpp"
    maxUsers?: number
    createdBy: string
  }): Room {
    const roomId = crypto.randomUUID()
    const room: Room = {
      id: roomId,
      name: options.name,
      description: options.description,
      isPrivate: options.isPrivate,
      hasPassword: !!options.password,
      createdBy: options.createdBy,
      createdAt: new Date(),
      lastActivity: new Date(),
      activeUsers: 0,
      language: options.language,
      maxUsers: options.maxUsers,
    }

    this.rooms.set(roomId, room)

    if (options.password) {
      this.roomPasswords.set(roomId, options.password)
    }

    return room
  }

  getRoom(roomId: string): Room | null {
    return this.rooms.get(roomId) || null
  }

  getRooms(includePrivate = false): Room[] {
    return Array.from(this.rooms.values())
      .filter((room) => includePrivate || !room.isPrivate)
      .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
  }

  joinRoom(roomId: string, userId: string, password?: string): { success: boolean; error?: string } {
    const room = this.rooms.get(roomId)
    if (!room) {
      return { success: false, error: "Room not found" }
    }

    if (room.hasPassword) {
      const correctPassword = this.roomPasswords.get(roomId)
      if (!password || password !== correctPassword) {
        return { success: false, error: "Invalid password" }
      }
    }

    if (room.maxUsers && room.activeUsers >= room.maxUsers) {
      return { success: false, error: "Room is full" }
    }

    // Update room activity
    room.activeUsers += 1
    room.lastActivity = new Date()

    return { success: true }
  }

  leaveRoom(roomId: string, userId: string): void {
    const room = this.rooms.get(roomId)
    if (room && room.activeUsers > 0) {
      room.activeUsers -= 1
      room.lastActivity = new Date()
    }
  }

  updateRoom(roomId: string, updates: Partial<Room>): Room | null {
    const room = this.rooms.get(roomId)
    if (!room) return null

    const updatedRoom = { ...room, ...updates, lastActivity: new Date() }
    this.rooms.set(roomId, updatedRoom)
    return updatedRoom
  }

  deleteRoom(roomId: string, userId: string): boolean {
    const room = this.rooms.get(roomId)
    if (!room || room.createdBy !== userId) {
      return false
    }

    this.rooms.delete(roomId)
    this.roomPasswords.delete(roomId)
    return true
  }

  createUserProfile(userData: {
    name: string
    email?: string
    avatar?: string
  }): UserProfile {
    const userId = crypto.randomUUID()
    const colors = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"]

    const profile: UserProfile = {
      id: userId,
      name: userData.name,
      email: userData.email,
      avatar: userData.avatar,
      color: colors[Math.floor(Math.random() * colors.length)],
      joinedAt: new Date(),
      lastSeen: new Date(),
      preferences: {
        theme: "dark",
        fontSize: 14,
        tabSize: 2,
      },
    }

    this.userProfiles.set(userId, profile)
    return profile
  }

  getUserProfile(userId: string): UserProfile | null {
    return this.userProfiles.get(userId) || null
  }

  updateUserProfile(userId: string, updates: Partial<UserProfile>): UserProfile | null {
    const profile = this.userProfiles.get(userId)
    if (!profile) return null

    const updatedProfile = { ...profile, ...updates, lastSeen: new Date() }
    this.userProfiles.set(userId, updatedProfile)
    return updatedProfile
  }

  searchRooms(query: string): Room[] {
    const lowercaseQuery = query.toLowerCase()
    return Array.from(this.rooms.values())
      .filter(
        (room) =>
          !room.isPrivate &&
          (room.name.toLowerCase().includes(lowercaseQuery) ||
            room.description?.toLowerCase().includes(lowercaseQuery)),
      )
      .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
  }
}

export const roomService = new RoomService()
