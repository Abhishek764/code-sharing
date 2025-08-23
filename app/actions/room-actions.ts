"use server"

import { DatabaseService } from "@/lib/database"
import { revalidatePath } from "next/cache"

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function createQuickRoom() {
  try {
    await delay(100)

    const dbService = new DatabaseService()
    const supabase = await dbService["supabase"]
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "User not authenticated", requiresAuth: true }
    }

    const room = await dbService.createRoom({
      name: `${user.user_metadata?.display_name || "User"}'s Room`,
      description: "Quick collaborative session",
      language: "javascript",
      is_public: true,
    })

    revalidatePath("/")
    return { success: true, roomId: room.id }
  } catch (error: any) {
    console.error("Error creating room:", error)

    if (error?.message?.includes("temporarily unavailable")) {
      return { success: false, error: error.message }
    }

    return { success: false, error: "Failed to create room. Please try again in a moment." }
  }
}

export async function joinRoomAction(roomId: string, password?: string) {
  try {
    const dbService = new DatabaseService()
    const supabase = await dbService["supabase"]
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "User not authenticated", requiresAuth: true }
    }

    await dbService.joinRoom(roomId, password)
    return { success: true }
  } catch (error) {
    console.error("Error joining room:", error)
    return { success: false, error: "Failed to join room. Please check the room ID and try again." }
  }
}

export async function createAdvancedRoom(data: {
  name: string
  description?: string
  language: string
  is_public: boolean
  password?: string
  max_users?: number
}) {
  try {
    const dbService = new DatabaseService()
    const room = await dbService.createRoom(data)

    revalidatePath("/")
    return { success: true, room }
  } catch (error) {
    console.error("Error creating advanced room:", error)
    return { success: false, error: "Failed to create room" }
  }
}

export async function getRoomAction(roomId: string) {
  try {
    const dbService = new DatabaseService()
    const room = await dbService.getRoom(roomId)
    return { success: true, room }
  } catch (error) {
    console.error("Error getting room:", error)
    return { success: false, error: "Failed to get room details" }
  }
}

export async function getDocumentAction(roomId: string) {
  try {
    const dbService = new DatabaseService()
    const document = await dbService.getDocument(roomId)
    return { success: true, document }
  } catch (error) {
    console.error("Error getting document:", error)
    return { success: false, error: "Failed to get document" }
  }
}

export async function getRoomParticipantsAction(roomId: string) {
  try {
    const dbService = new DatabaseService()
    const participants = await dbService.getRoomParticipants(roomId)
    return { success: true, participants }
  } catch (error) {
    console.error("Error getting participants:", error)
    return { success: false, error: "Failed to get room participants" }
  }
}

export async function initializeRoomAction(roomId: string) {
  try {
    await delay(200)

    const dbService = new DatabaseService()
    const supabase = await dbService["supabase"]
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: "User not authenticated", requiresAuth: true }
    }

    console.log("[v0] Initializing room for user:", user.id)

    // Get room details
    console.log("[v0] Getting room details...")
    const room = await dbService.getRoom(roomId)

    // Join the room
    console.log("[v0] Joining room...")
    await dbService.joinRoom(roomId)

    // Get or create document
    console.log("[v0] Getting document...")
    const document = await dbService.getDocument(roomId)

    // Get room participants
    console.log("[v0] Getting participants...")
    const participants = await dbService.getRoomParticipants(roomId)

    console.log("[v0] Room initialization complete")

    return {
      success: true,
      data: {
        room,
        document,
        participants,
        user,
      },
    }
  } catch (error: any) {
    console.error("Error initializing room:", error)

    if (error?.message?.includes("temporarily unavailable")) {
      return { success: false, error: error.message }
    }

    if (error?.message?.includes("not authenticated")) {
      return { success: false, error: "Authentication required", requiresAuth: true }
    }

    return { success: false, error: "Failed to initialize room. Please refresh the page and try again." }
  }
}
