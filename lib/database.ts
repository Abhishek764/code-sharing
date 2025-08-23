import { createClient } from "@/lib/supabase/server"
import { createClient as createBrowserClient } from "@/lib/supabase/client"

export interface Room {
  id: string
  name: string
  description?: string
  language: string
  is_public: boolean
  max_users: number
  created_by: string
  created_at: string
  updated_at: string
  participant_count?: number
}

export interface Document {
  id: string
  room_id: string
  content: string
  version: number
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  display_name: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

export interface RoomParticipant {
  id: string
  room_id: string
  user_id: string
  cursor_position: number
  selection_start: number
  selection_end: number
  is_active: boolean
  joined_at: string
  last_seen: string
  profile?: Profile
}

// Utility functions
async function retryWithBackoff<T>(operation: () => Promise<T>, maxRetries = 3, baseDelay = 1000): Promise<T> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error: any) {
      const isRateLimit =
        error?.message?.includes("Too Many") ||
        error?.message?.includes("rate limit") ||
        error?.status === 429 ||
        (typeof error === "string" && error.includes("Too Many"))

      if (isRateLimit && attempt < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000
        console.log(`[v0] Rate limit hit, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`)
        await new Promise((resolve) => setTimeout(resolve, delay))
        continue
      }
      throw error
    }
  }
  throw new Error("Max retries exceeded")
}

function handleSupabaseError(error: any): Error {
  if (!error) return new Error("Unknown error")

  // Handle rate limiting errors
  if (
    error?.message?.includes("Too Many") ||
    error?.status === 429 ||
    (typeof error === "string" && error.includes("Too Many"))
  ) {
    return new Error("Service temporarily unavailable due to high traffic. Please try again in a moment.")
  }

  // Handle JSON parsing errors that might be rate limit responses
  if (error?.message?.includes("Unexpected token") && error?.message?.includes("Too Many")) {
    return new Error("Service temporarily unavailable. Please try again in a moment.")
  }

  return error
}

// Server-side database operations
export class DatabaseService {
  private supabase

  constructor() {
    this.supabase = createClient()
  }

  async createRoom(data: {
    name: string
    description?: string
    language: string
    is_public: boolean
    password?: string
    max_users?: number
  }) {
    return retryWithBackoff(async () => {
      try {
        const { data: room, error } = await (await this.supabase)
          .from("rooms")
          .insert({
            name: data.name,
            description: data.description,
            language: data.language,
            is_public: data.is_public,
            password_hash: data.password ? await this.hashPassword(data.password) : null,
            max_users: data.max_users || 10,
            created_by: (await (await this.supabase).auth.getUser()).data.user?.id,
          })
          .select()
          .single()

        if (error) throw handleSupabaseError(error)
        return room
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  async getRooms(isPublic = true) {
    const query = (await this.supabase)
      .from("rooms")
      .select(`
        *,
        room_participants!inner(count)
      `)
      .eq("is_public", isPublic)

    const { data: rooms, error } = await query
    if (error) throw handleSupabaseError(error)

    return rooms?.map((room) => ({
      ...room,
      participant_count: room.room_participants?.[0]?.count || 0,
    }))
  }

  async getRoom(roomId: string) {
    return retryWithBackoff(async () => {
      try {
        const { data: room, error } = await (await this.supabase).from("rooms").select("*").eq("id", roomId).single()

        if (error) throw handleSupabaseError(error)
        return room
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  async joinRoom(roomId: string, password?: string) {
    return retryWithBackoff(async () => {
      try {
        const user = (await (await this.supabase).auth.getUser()).data.user
        if (!user) throw new Error("User not authenticated")

        // Check if room exists and password is correct
        const room = await this.getRoom(roomId)
        if (room.password_hash && password) {
          const isValidPassword = await this.verifyPassword(password, room.password_hash)
          if (!isValidPassword) throw new Error("Invalid password")
        }

        const { data: participants, error } = await (await this.supabase)
          .from("room_participants")
          .upsert(
            {
              room_id: roomId,
              user_id: user.id,
              is_active: true,
              last_seen: new Date().toISOString(),
            },
            {
              onConflict: "room_id,user_id",
            },
          )
          .select()

        if (error) throw handleSupabaseError(error)

        // Return the first participant (should be the only one for this user/room combination)
        return participants?.[0] || null
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  async getDocument(roomId: string) {
    return retryWithBackoff(async () => {
      try {
        const { data: document, error } = await (await this.supabase)
          .from("documents")
          .select("*")
          .eq("room_id", roomId)
          .single()

        if (error && error.code === "PGRST116") {
          // Document doesn't exist, create it
          return this.createDocument(roomId)
        }

        if (error) throw handleSupabaseError(error)
        return document
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  async createDocument(roomId: string) {
    return retryWithBackoff(async () => {
      try {
        const { data: document, error } = await (await this.supabase)
          .from("documents")
          .insert({
            room_id: roomId,
            content: "// Welcome to LiveCodeShare!\n// Start coding together...\n",
            version: 1,
          })
          .select()
          .single()

        if (error) throw handleSupabaseError(error)
        return document
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  async updateDocument(documentId: string, content: string, version: number) {
    return retryWithBackoff(async () => {
      try {
        const { data: document, error } = await (await this.supabase)
          .from("documents")
          .update({
            content,
            version: version + 1,
          })
          .eq("id", documentId)
          .select()
          .single()

        if (error) throw handleSupabaseError(error)
        return document
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  async getRoomParticipants(roomId: string) {
    return retryWithBackoff(async () => {
      try {
        const { data: participants, error } = await (await this.supabase)
          .from("room_participants")
          .select(`
            *,
            profiles (
              display_name,
              avatar_url
            )
          `)
          .eq("room_id", roomId)
          .eq("is_active", true)

        if (error) throw handleSupabaseError(error)
        return participants
      } catch (error) {
        throw handleSupabaseError(error)
      }
    })
  }

  private async hashPassword(password: string): Promise<string> {
    // Simple hash for demo - in production use bcrypt or similar
    const encoder = new TextEncoder()
    const data = encoder.encode(password)
    const hashBuffer = await crypto.subtle.digest("SHA-256", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
  }

  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    const passwordHash = await this.hashPassword(password)
    return passwordHash === hash
  }
}

// Client-side database operations
export class ClientDatabaseService {
  private supabase

  constructor() {
    this.supabase = createBrowserClient()
  }

  async updateParticipantCursor(roomId: string, cursorPosition: number, selectionStart: number, selectionEnd: number) {
    const user = (await this.supabase.auth.getUser()).data.user
    if (!user) return

    const { error } = await this.supabase
      .from("room_participants")
      .update({
        cursor_position: cursorPosition,
        selection_start: selectionStart,
        selection_end: selectionEnd,
        last_seen: new Date().toISOString(),
      })
      .eq("room_id", roomId)
      .eq("user_id", user.id)

    if (error) console.error("Error updating cursor:", error)
  }

  subscribeToRoom(roomId: string, onUpdate: (payload: any) => void) {
    return this.supabase
      .channel(`room:${roomId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "documents", filter: `room_id=eq.${roomId}` },
        onUpdate,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_participants", filter: `room_id=eq.${roomId}` },
        onUpdate,
      )
      .subscribe()
  }
}
