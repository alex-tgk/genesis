# Agent Coordination Guide

**For:** Claude Code, GitHub Copilot, Amazon Q, and all AI development agents
**Version:** 2.0
**Last Updated:** 2025-10-06

---

## ⚠️ CRITICAL: Mandatory Pre-Flight Checklist

Before making **ANY** code changes, you **MUST**:

1. ✅ **Run all existing tests** - Ensure nothing is broken
2. ✅ **Check for concurrent work** - Coordinate with other agents
3. ✅ **Write tests first** - If adding new features (TDD)
4. ✅ **Test your changes** - Run tests after implementation
5. ✅ **Document what you did** - Update relevant docs

**NEVER commit code that breaks existing tests.**

---

## 🚀 Quick Start for AI Agents

### Run Tests IMMEDIATELY
```bash
# From project root
pnpm test

# From server directory
cd server && pnpm test

# Watch mode (recommended for development)
pnpm test --watch
```

### Check Test Status
```bash
# See which tests exist
find . -name "*.test.ts" -o -name "*.spec.ts"

# Run specific test file
pnpm test <filename>

# Run with coverage
pnpm test --coverage
```

---

## 🤝 Agent Coordination Protocol

### Before Starting Work

1. **Check for active sessions:**
   ```bash
   # Look for lock files or work-in-progress markers
   ls -la .claude/ .copilot/ .amazonq/

   # Check git status for uncommitted changes
   git status
   ```

2. **Announce your work:**
   - Create a work marker file:
     ```bash
     echo "Agent: Claude Code\nTask: Implementing user auth\nStarted: $(date)" > .work-in-progress.txt
     ```

3. **Check Redis for active orchestration:**
   ```bash
   # If Redis is running
   redis-cli KEYS "genesis:*"
   ```

### During Development

1. **Communicate via commits:**
   ```bash
   git add .
   git commit -m "WIP: [AgentName] Feature description"
   ```

2. **Use feature branches:**
   ```bash
   git checkout -b agent/claude/user-authentication
   ```

3. **Check for conflicts regularly:**
   ```bash
   git fetch origin
   git status
   ```

### After Completing Work

1. **Clean up work markers:**
   ```bash
   rm .work-in-progress.txt
   ```

2. **Commit with clear attribution:**
   ```bash
   git commit -m "feat: Add user authentication

   Implemented by: Claude Code
   Tests: ✅ All passing (15 new tests)
   Co-authored-by: Claude <noreply@anthropic.com>"
   ```

---

## ⚡ Concurrent Work Guidelines

### ✅ Safe for Concurrent Work

These can be done in parallel by different agents:

- **Different files** in different modules
- **Different test files**
- **Independent features** with no shared dependencies
- **Documentation** updates
- **Different API endpoints**
- **Separate database tables/keys**

### ⚠️ Requires Coordination

These need synchronization between agents:

- **Same file** modifications
- **Shared types** or interfaces
- **Database schema** changes
- **API contract** changes
- **Shared utilities** or helpers
- **Configuration files**

### 🔒 Must Be Sequential

These must be done one at a time:

- **Database migrations**
- **Breaking changes** to APIs
- **Package.json** dependency updates
- **Build configuration** changes
- **CI/CD pipeline** modifications

---

## 📋 SPARC Methodology Integration

### When to Use SPARC

Use the SPARC methodology when:

- ✅ Building a **new feature** (3+ files)
- ✅ Implementing **complex functionality**
- ✅ Working on a **large refactor**
- ✅ Creating a **new service** or module
- ✅ Adding **multiple related components**

### When NOT to Use SPARC

Skip SPARC for:

- ❌ **Single file** changes
- ❌ **Bug fixes** (< 10 lines)
- ❌ **Documentation** updates
- ❌ **Test additions** for existing code
- ❌ **Dependency updates**

### SPARC Workflow for Agents

#### **S**pecification Phase
```markdown
Create: SPECIFICATION.md

## What
Brief description of what we're building

## Why
Business/technical justification

## Requirements
- User story 1
- User story 2
- Technical constraint 1

## Success Criteria
- [ ] Criterion 1
- [ ] Criterion 2
```

#### **P**seudocode Phase
```markdown
Create: PSEUDOCODE.md

## Algorithm Overview
High-level flow of the solution

## Key Functions
```pseudocode
function authenticateUser(credentials):
  1. Validate input
  2. Check database
  3. Generate token
  4. Return result
```

## Data Flow
Input → Validation → Processing → Output
```

#### **A**rchitecture Phase
```markdown
Create: ARCHITECTURE.md

## File Structure
- src/
  - services/
    - auth.ts
  - routes/
    - auth.ts
  - types/
    - auth.types.ts

## API Contracts
POST /api/auth/login
- Input: { email, password }
- Output: { token, user }

## Database Schema
users table:
- id: string
- email: string
- passwordHash: string
```

#### **R**efinement Phase (TDD)

1. **Write Tests First:**
   ```typescript
   // auth.test.ts
   describe('Authentication Service', () => {
     it('should authenticate valid credentials', async () => {
       // Test implementation
     });

     it('should reject invalid credentials', async () => {
       // Test implementation
     });
   });
   ```

2. **Run Tests (should fail):**
   ```bash
   pnpm test auth.test
   ```

3. **Implement Code:**
   ```typescript
   // auth.ts
   export class AuthService {
     async authenticate(credentials) {
       // Implementation
     }
   }
   ```

4. **Run Tests Again (should pass):**
   ```bash
   pnpm test auth.test
   ```

#### **C**ompletion Phase

1. **Integration Testing:**
   ```bash
   pnpm test
   ```

2. **Documentation:**
   - Update README.md
   - Add inline code comments
   - Create API documentation

3. **Code Review Checklist:**
   - [ ] All tests pass
   - [ ] No console.log/debug code
   - [ ] Types are properly defined
   - [ ] Error handling is complete
   - [ ] Documentation is updated

---

## 🧪 Test-Driven Development Protocol

### TDD Workflow (Mandatory for New Features)

```bash
# 1. Write failing test
vi src/services/__tests__/newFeature.test.ts

# 2. Run test (should fail)
pnpm test newFeature

# 3. Write minimal implementation
vi src/services/newFeature.ts

# 4. Run test (should pass)
pnpm test newFeature

# 5. Refactor if needed

# 6. Run all tests
pnpm test

# 7. Commit
git add .
git commit -m "feat: Add newFeature with tests"
```

### Test Coverage Requirements

- **New Code:** 80% minimum coverage
- **Critical Services:** 90% minimum coverage
- **Bug Fixes:** Add regression test
- **Refactors:** Maintain existing coverage

### Running Tests at Different Stages

```bash
# Before starting work
pnpm test  # Ensure clean baseline

# During development (continuous)
pnpm test --watch  # Auto-run on file changes

# Before committing
pnpm test  # Final check

# After committing
pnpm test --coverage  # Verify coverage
```

---

## 📊 Code Quality Standards

### Pre-Commit Checklist

- [ ] **All tests pass** (`pnpm test`)
- [ ] **No TypeScript errors** (`pnpm type-check`)
- [ ] **Linting passes** (`pnpm lint`)
- [ ] **Code formatted** (auto-formats on save)
- [ ] **Tests added** for new features
- [ ] **Documentation updated**

### Code Review Standards

Before submitting code:

1. **Self-review your changes:**
   ```bash
   git diff main
   ```

2. **Check for common issues:**
   - Console.log statements
   - TODO comments without issues
   - Hardcoded values
   - Missing error handling
   - Unsafe type assertions (`as any`)

3. **Verify test quality:**
   - Tests are independent
   - Tests have clear descriptions
   - Edge cases are covered
   - Error scenarios are tested

---

## 🔄 Orchestration Integration

### Using the Redis Coordination Service

When working on multi-agent tasks:

```typescript
import { RedisCoordination } from './services/redisCoordination';

const redis = new RedisCoordination();

// Create task queue
await redis.createTaskQueue(sessionId, breakdown);

// Pull next task for your complexity level
const task = await redis.pullNextTask(sessionId, 'high'); // or 'medium', 'low'

// Update status when working
await redis.updateTaskStatus(task.taskId, 'in-progress', {
  assignedTo: 'claude-instance-1',
});

// Publish progress events
await redis.publishEvent(sessionId, {
  type: 'progress',
  taskId: task.taskId,
  progress: 50,
});

// Mark complete when done
await redis.updateTaskStatus(task.taskId, 'completed');
```

### File Locking for Concurrent Edits

```typescript
// Lock file before editing
const locked = await redis.lockFile(workspaceId, 'src/auth.ts', instanceId);

if (!locked) {
  console.log('File is locked by another agent, skipping...');
  return;
}

try {
  // Make your changes
  await editFile('src/auth.ts', changes);
} finally {
  // Always unlock when done
  await redis.unlockFile(workspaceId, 'src/auth.ts');
}
```

---

## 🎯 Task Complexity Guidelines

When working with the orchestration system:

### High Complexity Tasks (Claude Code CLI)
- Complex logic and algorithms
- Architecture decisions
- Critical security features
- Integration between systems
- Performance optimization
- New service creation

### Medium Complexity Tasks (GitHub Copilot CLI)
- Standard CRUD operations
- API endpoint implementation
- Database queries
- Component refactoring
- Test writing
- Documentation

### Low Complexity Tasks (Amazon Q CLI)
- Bug fixes
- Styling changes
- Configuration updates
- Simple utility functions
- Comment additions
- Formatting fixes

---

## 📁 File Organization for Agent Work

### Work Directory Structure

```
.agent-work/
├── session-{id}/
│   ├── tasks/
│   │   ├── task-1-in-progress.json
│   │   ├── task-2-completed.json
│   ├── locks/
│   │   ├── src-auth-ts.lock
│   ├── logs/
│   │   ├── agent-claude-1.log
│   ├── results/
│       ├── task-1-result.json
```

### Creating Work Metadata

```bash
# Before starting task
cat > .agent-work/session-123/tasks/task-1-in-progress.json << EOF
{
  "taskId": "task-1",
  "description": "Implement user authentication",
  "assignedTo": "claude-instance-1",
  "status": "in-progress",
  "startTime": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "files": ["src/services/auth.ts", "src/routes/auth.ts"]
}
EOF
```

---

## 🚨 Error Handling Protocol

### When Tests Fail

1. **Don't commit broken code:**
   ```bash
   # Stash changes if needed
   git stash

   # Investigate failure
   pnpm test --verbose
   ```

2. **Fix the issue:**
   - Review test output
   - Check recent changes
   - Verify dependencies

3. **Re-run tests:**
   ```bash
   pnpm test
   ```

4. **If still failing, notify:**
   ```bash
   echo "ALERT: Tests failing in $(pwd)" > .test-failure-alert.txt
   ```

### When Coordination Fails

If you encounter conflicts:

1. **Check for other active agents:**
   ```bash
   ls -la .agent-work/*/tasks/*-in-progress.json
   ```

2. **Wait or switch tasks:**
   - Pull a different task from queue
   - Work on unrelated feature
   - Focus on tests or documentation

3. **Communicate via git:**
   ```bash
   git commit -m "WIP: Blocked on auth.ts (locked by another agent)"
   ```

---

## 📊 Success Metrics

Track your work quality:

### Per Session
- ✅ Tests passing: 100%
- ✅ Code coverage: > 80%
- ✅ TypeScript errors: 0
- ✅ Linting warnings: 0
- ✅ Build success: Yes

### Per Agent
- Tasks completed
- Tests written
- Bugs introduced (minimize!)
- Code review feedback
- Merge conflicts (minimize!)

---

## 🔍 Examples

### Example 1: Adding a New API Endpoint (Medium Complexity)

```bash
# 1. Check no one else is working on routes
ls .agent-work/*/tasks/*route*.json

# 2. Write test first
cat > src/routes/__tests__/users.test.ts << EOF
import request from 'supertest';
import app from '../app';

describe('GET /api/users/:id', () => {
  it('should return user by ID', async () => {
    const response = await request(app).get('/api/users/1');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('id', '1');
  });
});
EOF

# 3. Run test (should fail)
pnpm test users.test

# 4. Implement endpoint
vi src/routes/users.ts

# 5. Run test (should pass)
pnpm test users.test

# 6. Run all tests
pnpm test

# 7. Commit
git add .
git commit -m "feat: Add GET /api/users/:id endpoint

- Added endpoint to retrieve user by ID
- Includes validation and error handling
- Tests: 3 new tests, all passing

Implemented-by: GitHub Copilot CLI"
```

### Example 2: Coordinated Multi-Agent Feature

```bash
# Agent 1 (Claude Code): High complexity - Architecture
# Creates types and interfaces
vi shared/src/types/notification.ts
pnpm test

# Agent 2 (Copilot): Medium complexity - API endpoints
# Waits for types, then implements
vi src/routes/notifications.ts
pnpm test

# Agent 3 (Amazon Q): Low complexity - Styling
# Works independently on UI
vi client/src/components/NotificationBadge.tsx
pnpm test
```

---

## 📚 Additional Resources

- **Code Review Guide:** `CODE_REVIEW.md`
- **Test Report:** `COMPREHENSIVE_TEST_REPORT.md`
- **Architecture:** `/docs/ARCHITECTURE_PLAN_v2.md`
- **SPARC Methodology:** `CLAUDE.md`

---

## ⚙️ Configuration

### Agent-Specific Settings

Create `.agent-config.json`:

```json
{
  "agentType": "claude-code",
  "complexity": "high",
  "autoTest": true,
  "requireTestsForCommit": true,
  "coordinationMode": "redis",
  "workspaceId": "workspace-1"
}
```

### Environment Variables

```bash
# .env
REDIS_HOST=localhost
REDIS_PORT=6379
ENABLE_COORDINATION=true
AGENT_INSTANCE_ID=claude-1
```

---

## 🎓 Training Checklist

Before an agent starts work, ensure understanding of:

- [ ] How to run tests (`pnpm test`)
- [ ] How to check for concurrent work
- [ ] How to use file locking
- [ ] When to use SPARC methodology
- [ ] How to write good tests
- [ ] How to commit with proper attribution
- [ ] How to handle conflicts
- [ ] Where to find documentation

---

## 🔄 Continuous Integration

All agents must respect CI/CD:

```yaml
# .github/workflows/test.yml
name: Test Suite
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm test
      - run: pnpm type-check
      - run: pnpm lint
```

**Rule:** If CI fails, the commit is invalid.

---

## 📞 Support

If you're an AI agent and need help:

1. Check existing documentation
2. Review test failures for clues
3. Check for coordination conflicts
4. Consult the code review guide
5. Create a detailed issue/question

---

**Remember:**
- 🧪 **Test before you commit**
- 🤝 **Coordinate with other agents**
- ⚡ **Work concurrently when safe**
- 📋 **Use SPARC for complex work**
- ✅ **Always verify your changes**

---

*This guide is mandatory reading for all AI development agents working on this codebase.*
