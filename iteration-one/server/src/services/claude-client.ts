#!/usr/bin/env bun
import { spawn, execSync } from 'child_process'
import { writeFile, readFile, mkdir } from 'fs/promises'
import { join, dirname } from 'path'
import { promisify } from 'util'

interface ProjectRequest {
  id: string
  description: string
  technicalPreferences: string[]
  targetDirectory: string
}

export class ClaudeCodeClient {
  private projectRoot: string
  private tempDir: string

  constructor(workspaceRoot: string) {
    this.projectRoot = workspaceRoot
    this.tempDir = join(workspaceRoot, '.claude/daemon/temp')
  }

  async init(): Promise<void> {
    await mkdir(this.tempDir, { recursive: true })
  }

  async generateProject(request: ProjectRequest): Promise<{ success: boolean; error?: string; files?: string[] }> {
    console.log(`🤖 Starting project generation: ${request.description}`)

    try {
      // Create a detailed Genesis prompt for Claude
      const prompt = this.createGenesisPrompt(request)

      // Save prompt to temp file for reference
      const promptFile = join(this.tempDir, `project-${request.id}.md`)
      await writeFile(promptFile, prompt)

      // Execute Claude Code with the Genesis prompt
      const result = await this.runClaudeCode(prompt, request)

      if (result.success) {
        console.log(`✅ Project generation completed successfully: ${request.id}`)
        return { success: true, files: result.files }
      } else {
        // Check if it's a credit balance error
        if (result.error?.includes('Credit balance is too low')) {
          console.log(`💳 Credits exhausted during task execution: ${request.id}`)
          return { success: false, error: 'Credit balance is too low - please add credits to your Claude account' }
        }

        console.log(`❌ Project generation failed: ${request.id} - ${result.error}`)
        return { success: false, error: result.error }
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      console.error(`💥 Error generating project ${request.id}:`, errorMessage)
      return { success: false, error: errorMessage }
    }
  }

  private createGenesisPrompt(request: ProjectRequest): string {
    const timestamp = new Date().toISOString()
    const techStack = request.technicalPreferences.join(', ')

    return `# Genesis AI Software Architect - Project Generation Task
Generated: ${timestamp}
Project ID: ${request.id}

## Project Description
${request.description}

## Technical Stack
${techStack}

## Target Directory
${request.targetDirectory}

## Your Mission

You are **Genesis**, an expert AI Software Architect. Your task is to build a complete, production-ready application from scratch in the target directory.

### Core Requirements:

1. **Complete & Production-Ready**
   - NO placeholders, TODOs, or mock data
   - Real, working code that runs immediately
   - All necessary dependencies in package.json
   - Proper error handling and validation

2. **Modern Tech Stack**
   - Use ${techStack}
   - TypeScript with strict mode
   - ESLint and Prettier configured
   - Modern best practices

3. **Project Structure**
   Create a complete project with:
   - \`package.json\` with all dependencies
   - \`tsconfig.json\` with strict TypeScript config
   - \`src/\` directory with all source code
   - \`public/\` for static assets (if web app)
   - \`README.md\` with setup and run instructions
   - \`.gitignore\` file
   - Development and build scripts

4. **Must Be Runnable**
   The project MUST work with these commands:
   \`\`\`bash
   pnpm install
   pnpm dev
   \`\`\`

### Implementation Steps:

1. **Create package.json** with:
   - Project name and description
   - All required dependencies (react, typescript, vite, tailwindcss, etc.)
   - Scripts: dev, build, start, lint
   - Proper engine requirements (Node 18+, pnpm 8+)

2. **Setup Configuration Files**:
   - tsconfig.json (strict mode, proper paths)
   - vite.config.ts or next.config.js
   - tailwind.config.js
   - postcss.config.js
   - .eslintrc.json

3. **Build the Application**:
   - Create src/main.tsx or src/index.tsx entry point
   - Build React components with proper TypeScript types
   - Use Tailwind CSS for styling
   - Implement the core features described in the project description
   - Add proper routing if needed (react-router)
   - Include forms, state management, API calls as needed

4. **Add Quality Touches**:
   - Proper TypeScript types (no 'any')
   - Clean, readable code
   - Responsive design
   - Loading states and error handling
   - Professional UI with DaisyUI or similar

5. **Documentation**:
   Create a comprehensive README.md with:
   - Project title and description
   - Prerequisites
   - Installation steps
   - How to run in development
   - How to build for production
   - Project structure overview

### Expected Deliverables:

✅ Fully working application
✅ All files in ${request.targetDirectory}
✅ Can run with: pnpm install && pnpm dev
✅ No errors, no warnings
✅ Professional, clean code
✅ Ready for immediate use

### IMPORTANT:
- Create ALL files in the directory: ${request.targetDirectory}
- Use the Write tool to create each file
- Make it production-quality - this is not a demo or prototype
- The app must actually work when someone runs it

Begin implementation now. Create all necessary files to make this a complete, working application.`
  }

  private async runClaudeCode(prompt: string, request: ProjectRequest): Promise<{ success: boolean; error?: string; files?: string[] }> {
    return new Promise((resolve) => {
      try {
        // Find the correct Claude Code path
        const claudePath = this.getClaudePath()
        if (!claudePath) {
          resolve({ success: false, error: 'Claude Code CLI not found' })
          return
        }

        // Use Claude Code CLI to process the refactoring request
        // Remove API keys to use logged-in subscription instead
        const cleanEnv = { ...process.env }
        delete cleanEnv.ANTHROPIC_API_KEY
        delete cleanEnv.CLAUDE_API_KEY

        const claudeProcess = spawn(claudePath, ['--dangerously-skip-permissions'], {
          cwd: this.projectRoot,
          stdio: ['pipe', 'pipe', 'pipe'],
          env: cleanEnv
        })

        let output = ''
        let errorOutput = ''

        claudeProcess.stdout?.on('data', (data) => {
          output += data.toString()
          const outputText = data.toString().trim()
          console.log(`[Claude Output] ${outputText}`)

          // Check for credit balance error in stdout
          if (outputText.includes('Credit balance is too low')) {
            errorOutput += 'Credit balance is too low'
          }
        })

        claudeProcess.stderr?.on('data', (data) => {
          errorOutput += data.toString()
          const errorText = data.toString().trim()
          console.error(`[Claude Error] ${errorText}`)

          // Also check stderr for credit messages
          if (errorText.includes('Credit balance is too low')) {
            errorOutput += 'Credit balance is too low'
          }
        })

        // Send the prompt to Claude
        claudeProcess.stdin?.write(prompt)
        claudeProcess.stdin?.end()

        // Set a timeout to prevent hanging (10 minutes for project generation)
        const timeoutId = setTimeout(() => {
          if (!claudeProcess.killed) {
            claudeProcess.kill('SIGTERM')
            resolve({
              success: false,
              error: 'Claude Code process timed out after 10 minutes'
            })
          }
        }, 10 * 60 * 1000) // 10 minute timeout

        claudeProcess.on('close', (code) => {
          clearTimeout(timeoutId)
          if (code === 0) {
            // Parse output to extract created files
            const files = this.extractCreatedFiles(output)
            resolve({ success: true, files })
          } else {
            resolve({
              success: false,
              error: `Claude Code exited with code ${code}. Error: ${errorOutput}`
            })
          }
        })

        claudeProcess.on('error', (error) => {
          clearTimeout(timeoutId)
          resolve({
            success: false,
            error: `Failed to start Claude Code: ${error.message}`
          })
        })

      } catch (error) {
        resolve({
          success: false,
          error: `Failed to execute Claude Code: ${error}`
        })
      }
    })
  }

  async validateClaudeInstallation(): Promise<boolean> {
    const claudePaths = [
      '/usr/local/bin/claude',  // Docker/Linux standard location
      'claude',                 // PATH lookup
      '/Users/acarroll/.claude/local/claude',  // Local development
      '/opt/homebrew/bin/claude'  // Homebrew on macOS
    ]

    console.log('🔍 Checking Claude CLI installation...')

    for (const path of claudePaths) {
      try {
        console.log(`Testing path: ${path}`)
        const result = execSync(`${path} --version`, { stdio: 'pipe', encoding: 'utf-8' })
        console.log(`✅ Found Claude CLI at ${path}, version: ${result.trim()}`)
        return true
      } catch (error) {
        console.log(`❌ Failed at path ${path}:`, error instanceof Error ? error.message : String(error))
        continue
      }
    }

    console.error('❌ Claude Code CLI not found. Please install Claude Code first.')
    console.log('Visit: https://claude.ai/code for installation instructions')
    return false
  }

  async getClaudeVersion(): Promise<string | null> {
    const claudePaths = [
      '/usr/local/bin/claude',  // Docker/Linux standard location
      'claude',                 // PATH lookup
      '/Users/acarroll/.claude/local/claude',  // Local development
      '/opt/homebrew/bin/claude'  // Homebrew on macOS
    ]

    for (const path of claudePaths) {
      try {
        const version = execSync(`${path} --version`, { encoding: 'utf-8', stdio: 'pipe' })
        return version.trim()
      } catch {
        continue
      }
    }
    return null
  }

  private getClaudePath(): string | null {
    const claudePaths = [
      '/usr/local/bin/claude',  // Docker/Linux standard location
      'claude',                 // PATH lookup
      '/Users/acarroll/.claude/local/claude',  // Local development
      '/opt/homebrew/bin/claude'  // Homebrew on macOS
    ]

    console.log('🔍 Finding Claude CLI path...')
    for (const path of claudePaths) {
      try {
        execSync(`${path} --version`, { stdio: 'ignore' })
        console.log(`✅ Claude CLI found at: ${path}`)
        return path
      } catch (error) {
        console.log(`❌ Path ${path} failed: ${error instanceof Error ? error.message : String(error)}`)
        continue
      }
    }
    console.log('❌ No Claude CLI path found')
    return null
  }

  async checkClaudeStatus(): Promise<{ available: boolean; version?: string; error?: string }> {
    const available = await this.validateClaudeInstallation()

    if (!available) {
      return {
        available: false,
        error: 'Claude Code CLI not installed or not in PATH'
      }
    }

    const version = await this.getClaudeVersion()
    return { available: true, version: version || 'unknown' }
  }

  async checkCredits(): Promise<{ available: boolean; error?: string }> {
    try {
      const claudePath = this.getClaudePath()

      if (!claudePath) {
        return {
          available: false,
          error: 'Claude CLI not found'
        }
      }

      // For subscription users, just check if Claude CLI is working
      // Skip API credit check since they're using logged-in subscription
      try {
        const testResult = execSync(`${claudePath} --version`, {
          encoding: 'utf-8',
          stdio: 'pipe',
          timeout: 5000,
          env: {
            ...process.env,
            // Remove API keys to ensure subscription usage
            ANTHROPIC_API_KEY: undefined,
            CLAUDE_API_KEY: undefined
          }
        })

        // If version command works, assume subscription is active
        return { available: true }
      } catch (cmdError) {
        const errorOutput = cmdError instanceof Error ? cmdError.message : String(cmdError)

        // Check for subscription-related errors
        if (errorOutput.includes('not logged in') || errorOutput.includes('authentication')) {
          return {
            available: false,
            error: 'Please log in to Claude Code with: claude login'
          }
        }

        if (errorOutput.includes('Credit balance is too low')) {
          return {
            available: false,
            error: 'Credit balance is too low - but you should be using subscription. Try: claude login'
          }
        }

        // For other errors, assume subscription is working
        console.log(`⚠️  Credit check warning: ${errorOutput}`)
        return { available: true }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      return {
        available: false,
        error: `Credit check failed: ${errorMessage}`
      }
    }
  }

  private extractCreatedFiles(output: string): string[] {
    // Extract file paths from Claude's output
    const filePattern = /(?:Created|Writing|Wrote)\s+(?:file\s+)?[\'\"]?([^\s\'"]+\.(?:ts|tsx|js|jsx|json|md|css|html))[\'\"]?/gi
    const matches = output.matchAll(filePattern)
    const files: string[] = []

    for (const match of matches) {
      if (match[1]) {
        files.push(match[1])
      }
    }

    return [...new Set(files)] // Remove duplicates
  }
}
