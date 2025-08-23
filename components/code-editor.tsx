"use client"

import { useEffect, useRef, useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Download, Copy, RotateCcw } from "lucide-react"

interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  language: "javascript" | "python" | "cpp"
  onLanguageChange?: (language: "javascript" | "python" | "cpp") => void
  readOnly?: boolean
  theme?: "vs-dark" | "vs-light"
}

export function CodeEditor({
  value,
  onChange,
  language,
  onLanguageChange,
  readOnly = false,
  theme = "vs-dark",
}: CodeEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const monacoRef = useRef<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const initMonaco = async () => {
      try {
        // Dynamic import of Monaco Editor
        const monaco = await import("monaco-editor")

        // Configure Monaco Editor
        monaco.editor.defineTheme("custom-dark", {
          base: "vs-dark",
          inherit: true,
          rules: [
            { token: "comment", foreground: "6A9955" },
            { token: "keyword", foreground: "569CD6" },
            { token: "string", foreground: "CE9178" },
            { token: "number", foreground: "B5CEA8" },
          ],
          colors: {
            "editor.background": "#0f0f0f",
            "editor.foreground": "#ffffff",
            "editorLineNumber.foreground": "#6e7681",
            "editor.selectionBackground": "#264f78",
            "editor.lineHighlightBackground": "#2a2d2e",
          },
        })

        if (editorRef.current) {
          // Create Monaco Editor instance
          const editor = monaco.editor.create(editorRef.current, {
            value: value,
            language: getMonacoLanguage(language),
            theme: theme === "vs-dark" ? "custom-dark" : "vs-light",
            readOnly: readOnly,
            automaticLayout: true,
            fontSize: 14,
            lineNumbers: "on",
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            wordWrap: "on",
            tabSize: 2,
            insertSpaces: true,
            bracketPairColorization: { enabled: true },
            guides: {
              bracketPairs: true,
              indentation: true,
            },
            suggest: {
              showKeywords: true,
              showSnippets: true,
            },
          })

          // Listen for content changes
          editor.onDidChangeModelContent(() => {
            const newValue = editor.getValue()
            onChange(newValue)
          })

          monacoRef.current = { editor, monaco }
          setIsLoading(false)
        }
      } catch (error) {
        console.error("Failed to load Monaco Editor:", error)
        setIsLoading(false)
      }
    }

    initMonaco()

    // Cleanup
    return () => {
      if (monacoRef.current?.editor) {
        monacoRef.current.editor.dispose()
      }
    }
  }, [])

  // Update editor value when prop changes
  useEffect(() => {
    if (monacoRef.current?.editor && monacoRef.current.editor.getValue() !== value) {
      monacoRef.current.editor.setValue(value)
    }
  }, [value])

  // Update editor language when prop changes
  useEffect(() => {
    if (monacoRef.current?.editor && monacoRef.current?.monaco) {
      const model = monacoRef.current.editor.getModel()
      if (model) {
        monacoRef.current.monaco.editor.setModelLanguage(model, getMonacoLanguage(language))
      }
    }
  }, [language])

  const getMonacoLanguage = (lang: string) => {
    switch (lang) {
      case "javascript":
        return "javascript"
      case "python":
        return "python"
      case "cpp":
        return "cpp"
      default:
        return "javascript"
    }
  }

  const getLanguageDisplayName = (lang: string) => {
    switch (lang) {
      case "javascript":
        return "JavaScript"
      case "python":
        return "Python"
      case "cpp":
        return "C++"
      default:
        return "JavaScript"
    }
  }

  const copyCode = async () => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadCode = () => {
    const extension = language === "javascript" ? "js" : language === "python" ? "py" : "cpp"
    const blob = new Blob([value], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `code.${extension}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const resetCode = () => {
    const defaultCode = getDefaultCode(language)
    onChange(defaultCode)
  }

  const getDefaultCode = (lang: string) => {
    switch (lang) {
      case "javascript":
        return `// Welcome to LiveCodeShare!
// Start coding in JavaScript

function greet(name) {
  return \`Hello, \${name}! Welcome to collaborative coding.\`;
}

console.log(greet("Developer"));`
      case "python":
        return `# Welcome to LiveCodeShare!
# Start coding in Python

def greet(name):
    return f"Hello, {name}! Welcome to collaborative coding."

print(greet("Developer"))`
      case "cpp":
        return `// Welcome to LiveCodeShare!
// Start coding in C++

#include <iostream>
#include <string>

std::string greet(const std::string& name) {
    return "Hello, " + name + "! Welcome to collaborative coding.";
}

int main() {
    std::cout << greet("Developer") << std::endl;
    return 0;
}`
      default:
        return ""
    }
  }

  return (
    <div className="h-full w-full flex flex-col">
      {/* Editor Toolbar */}
      <div className="flex items-center justify-between p-3 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <Select value={language} onValueChange={onLanguageChange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="javascript">JavaScript</SelectItem>
              <SelectItem value="python">Python</SelectItem>
              <SelectItem value="cpp">C++</SelectItem>
            </SelectContent>
          </Select>

          <span className="text-sm text-muted-foreground">{getLanguageDisplayName(language)}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={copyCode}>
            <Copy className="h-4 w-4" />
            {copied ? "Copied!" : "Copy"}
          </Button>
          <Button variant="ghost" size="sm" onClick={downloadCode}>
            <Download className="h-4 w-4" />
            Download
          </Button>
          <Button variant="ghost" size="sm" onClick={resetCode}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>
      </div>

      {/* Monaco Editor Container */}
      <div className="flex-1 relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-card">
            <div className="text-muted-foreground">Loading editor...</div>
          </div>
        )}
        <div ref={editorRef} className="h-full w-full" />
      </div>
    </div>
  )
}
