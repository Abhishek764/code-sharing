"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { CodeEditor } from "./code-editor"
import { useCollaboration, type Operation, OperationalTransform, type User } from "@/hooks/use-collaboration"

interface CollaborativeEditorProps {
  roomId: string
  currentUser: User
  initialCode: string
  language: "javascript" | "python" | "cpp"
  onLanguageChange?: (language: "javascript" | "python" | "cpp") => void
}

export function CollaborativeEditor({
  roomId,
  currentUser,
  initialCode,
  language,
  onLanguageChange,
}: CollaborativeEditorProps) {
  const [code, setCode] = useState(initialCode)
  const [isApplyingRemoteChange, setIsApplyingRemoteChange] = useState(false)
  const lastLocalChange = useRef<string>("")
  const pendingOperations = useRef<Operation[]>([])

  const collaboration = useCollaboration(roomId, currentUser)

  useEffect(() => {
    if (!roomId) return

    const handleOperation = (operation: Operation) => {
      if (operation.userId === currentUser.id) return

      setIsApplyingRemoteChange(true)
      setCode((prevCode) => {
        // Apply operational transformation
        let transformedOp = operation

        // Transform against pending operations
        for (const pendingOp of pendingOperations.current) {
          const [, transformed] = OperationalTransform.transform(pendingOp, transformedOp)
          transformedOp = transformed
        }

        const newCode = OperationalTransform.apply(prevCode, transformedOp)
        return newCode
      })

      setTimeout(() => setIsApplyingRemoteChange(false), 0)
    }

    // Mock service event listener setup would go here
    // For now, we'll simulate receiving operations
    const interval = setInterval(() => {
      if (Math.random() > 0.95 && collaboration.users.length > 1) {
        // Simulate random remote edit
        const randomOp: Operation = {
          type: "insert",
          position: Math.floor(Math.random() * code.length),
          content: Math.random() > 0.5 ? " // Remote edit" : "\n// Collaborative change",
          userId: collaboration.users.find((u) => u.id !== currentUser.id)?.id || "remote",
          timestamp: Date.now(),
        }
        handleOperation(randomOp)
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [roomId, currentUser.id, collaboration.users, code.length])

  const handleCodeChange = useCallback(
    (newCode: string) => {
      if (isApplyingRemoteChange) return

      const oldCode = code
      setCode(newCode)
      lastLocalChange.current = newCode

      // Generate operation from the change
      const operation = generateOperation(oldCode, newCode, currentUser.id)
      if (operation) {
        pendingOperations.current.push(operation)
        collaboration.sendOperation(operation)

        // Remove from pending after a delay (simulating acknowledgment)
        setTimeout(() => {
          pendingOperations.current = pendingOperations.current.filter((op) => op !== operation)
        }, 1000)
      }
    },
    [code, currentUser.id, collaboration, isApplyingRemoteChange],
  )

  const generateOperation = (oldText: string, newText: string, userId: string): Operation | null => {
    if (oldText === newText) return null

    // Simple diff algorithm - find first difference
    let i = 0
    while (i < Math.min(oldText.length, newText.length) && oldText[i] === newText[i]) {
      i++
    }

    if (newText.length > oldText.length) {
      // Insertion
      return {
        type: "insert",
        position: i,
        content: newText.slice(i, i + (newText.length - oldText.length)),
        userId,
        timestamp: Date.now(),
      }
    } else if (newText.length < oldText.length) {
      // Deletion
      return {
        type: "delete",
        position: i,
        length: oldText.length - newText.length,
        userId,
        timestamp: Date.now(),
      }
    } else {
      // Replacement (delete + insert)
      return {
        type: "insert",
        position: i,
        content: newText.slice(i),
        userId,
        timestamp: Date.now(),
      }
    }
  }

  const handleCursorChange = useCallback(
    (cursor: { line: number; column: number }) => {
      collaboration.updateCursor(cursor)
    },
    [collaboration],
  )

  return (
    <div className="h-full relative">
      <div className="absolute inset-0 pointer-events-none z-10">
        {collaboration.users
          .filter((user) => user.id !== currentUser.id && user.cursor)
          .map((user) => (
            <div
              key={user.id}
              className="absolute w-0.5 h-5 animate-pulse"
              style={{
                backgroundColor: user.color,
                // Position would be calculated based on Monaco editor coordinates
                top: `${(user.cursor!.line - 1) * 19 + 40}px`,
                left: `${user.cursor!.column * 7 + 60}px`,
              }}
            >
              <div
                className="absolute -top-6 left-0 px-1 py-0.5 text-xs text-white rounded whitespace-nowrap"
                style={{ backgroundColor: user.color }}
              >
                {user.name}
              </div>
            </div>
          ))}
      </div>

      <CodeEditor value={code} onChange={handleCodeChange} language={language} onLanguageChange={onLanguageChange} />

      {!collaboration.isConnected && (
        <div className="absolute top-4 right-4 bg-yellow-500 text-white px-3 py-1 rounded-md text-sm">
          {collaboration.connectionStatus === "connecting" && "Connecting..."}
          {collaboration.connectionStatus === "reconnecting" && "Reconnecting..."}
          {collaboration.connectionStatus === "disconnected" && "Disconnected"}
        </div>
      )}
    </div>
  )
}
