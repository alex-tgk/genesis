# AI Integration Guide

Genesis now generates **real, runnable code** using Claude (Anthropic API) with live feedback in the web interface!

## Setup

### 1. Get an Anthropic API Key

1. Visit https://console.anthropic.com/
2. Sign up or log in
3. Go to API Keys section
4. Create a new API key

### 2. Configure Genesis

Add your API key to the `.env` file:

```bash
ANTHROPIC_API_KEY=sk-ant-your-actual-api-key-here
```

### 3. Restart the Server

```bash
# Kill the existing server
pkill -f nodemon

# Restart
cd server && pnpm dev
```

## How It Works

### Code Generation Flow

1. **User creates a project** with a description
2. **Genesis analyzes** the requirements
3. **Claude AI generates**:
   - Complete project structure
   - Working source code files
   - package.json with dependencies
   - Tests and configuration
   - README documentation
4. **Files are written** to `generated-projects/[project-name]/`
5. **Real-time updates** stream to the web interface

### Live Feedback

As Genesis works, you'll see live messages in the Activity Feed:

- 🤖 "Starting AI-powered code generation..."
- 📋 "Analyzing requirements and generating project structure..."
- ✅ "Generated 15 files"
- 💾 "Writing files to disk..."
- 🎉 "Project generation complete!"

### What Gets Generated

Genesis creates **production-ready** applications with:

✅ **Working Code**: Real React components, API routes, etc.
✅ **Dependencies**: Proper package.json with all needed packages
✅ **Tests**: Jest test files
✅ **Documentation**: Complete README with setup instructions
✅ **Configuration**: TypeScript, ESLint, etc.
✅ **Build Scripts**: Ready to run with `pnpm install && pnpm dev`

## Running Generated Projects

After Genesis completes a project:

1. Navigate to the generated project:
   ```bash
   cd generated-projects/[project-name]
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Run in development mode:
   ```bash
   pnpm dev
   ```

4. Build for production:
   ```bash
   pnpm build
   ```

## Features

### AI-Powered Features

- **Smart Architecture**: Claude understands the best architecture for your app
- **Modern Stack**: Uses TypeScript, React, Tailwind CSS by default
- **Best Practices**: Follows industry standards and conventions
- **Complete Testing**: Generates Jest tests for components
- **Responsive UI**: Creates mobile-friendly interfaces

### Real-Time Updates

- See every step as it happens
- Watch files being generated
- Get instant error feedback
- Track progress through SPARC phases

## Example Projects

Try creating:

1. **"A todo list app with user authentication and real-time updates"**
   - Result: Full-stack React app with auth and WebSockets

2. **"A markdown blog with categories and search"**
   - Result: Complete blog system with routing and search

3. **"A dashboard with charts and data visualization"**
   - Result: React app with Chart.js integration

## Troubleshooting

### "AI service not configured" Warning

- Make sure `ANTHROPIC_API_KEY` is set in `.env`
- Restart the server after adding the key
- Check that the key starts with `sk-ant-`

### Generation Fails

- Check your API key is valid
- Ensure you have API credits
- Review the error message in the Activity Feed

### Generated Project Won't Run

- Make sure to run `pnpm install` first
- Check Node.js version (18+ required)
- Review the generated README.md for specific instructions

## Cost Considerations

- Claude API charges per token
- Each project generation uses ~2000-5000 tokens
- Cost: approximately $0.10-$0.30 per project
- See https://www.anthropic.com/pricing for current rates

## Without AI (Demo Mode)

If you don't have an API key, Genesis will:
- Still show the full workflow
- Create placeholder files
- Demonstrate the SPARC methodology
- Display all UI features

But projects won't be runnable until you add an API key.

## Limits & Customization

Current implementation:
- Uses Claude 3.5 Sonnet model
- 4096 max tokens per generation
- Creates web applications (React/TypeScript)
- Supports multiple file types

To customize, edit:
- `server/src/services/aiService.ts` - AI model and prompts
- `server/src/services/projectBuilder.ts` - Project structure
- `server/src/services/sparcWorkflow.ts` - Workflow phases

---

**Ready to build real applications with AI!** 🚀
