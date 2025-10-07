# AI Agents - Start Here

**👋 Welcome, AI Development Agent!**

This document is your entry point to working on this codebase.

---

## 📋 Mandatory Reading Order

### 1. **First Time Here?**
Read these in order:

1. **`.agent-standards.md`** (5 min) - Quick reference, critical rules
2. **`AGENT_COORDINATION_GUIDE.md`** (15 min) - Complete coordination protocol
3. **`CLAUDE.md`** (10 min) - Project-specific instructions
4. **`CODE_REVIEW.md`** (10 min) - Known issues to avoid

**Total time: ~40 minutes** (worth every second)

### 2. **Before Every Work Session**
Quick checks:

```bash
# 1. Check test status
cat TEST_STATUS.md

# 2. Run tests (MANDATORY)
pnpm test

# 3. Check for concurrent work
git status
ls .agent-work/*/tasks/ 2>/dev/null

# 4. Pull latest changes
git fetch origin
git status
```

---

## 🎯 Quick Start Checklist

- [ ] I have read `.agent-standards.md`
- [ ] I have read `AGENT_COORDINATION_GUIDE.md`
- [ ] I understand when to use SPARC methodology
- [ ] I know how to run tests (`pnpm test`)
- [ ] I know how to check for concurrent work
- [ ] I understand file locking protocol
- [ ] I will NEVER commit broken tests
- [ ] I will coordinate with other agents

**Sign off:** Once you've checked all boxes, you're ready to code!

---

## 🚀 Common Tasks

### Running Tests
```bash
# All tests
pnpm test

# Specific test file
pnpm test <filename>

# Watch mode (recommended during development)
pnpm test --watch

# With coverage
pnpm test --coverage
```

### Checking for Concurrent Work
```bash
# See active work
ls .agent-work/*/tasks/*-in-progress.json

# Check file locks
ls .agent-work/*/locks/

# See git status
git status
```

### Using SPARC Methodology
```bash
# For complex features (3+ files, architecture decisions)
# Create these files in order:
# 1. SPECIFICATION.md
# 2. PSEUDOCODE.md
# 3. ARCHITECTURE.md
# 4. Write tests (TDD)
# 5. Implement
# 6. Review and complete
```

### Coordinating with Other Agents
```typescript
// Lock a file before editing
const redis = new RedisCoordination();
const locked = await redis.lockFile(workspaceId, filePath, agentId);

if (!locked) {
  console.log('File locked by another agent');
  // Pick a different task
  return;
}

try {
  // Your work here
} finally {
  await redis.unlockFile(workspaceId, filePath);
}
```

---

## 📊 Test Status

Current test suite:
- **100 tests** across 6 test suites
- **All passing** ✅
- Coverage: ~90%

Test files:
- `server/src/services/__tests__/database.test.ts` (29 tests)
- `server/src/services/__tests__/genesisEngine.test.ts` (31 tests)
- `server/src/services/__tests__/agentManager.test.ts` (15 tests)
- `server/src/routes/__tests__/projects.test.ts` (24 tests)
- `server/src/services/__tests__/redisCoordination.test.ts` (24 tests)
- `server/src/services/__tests__/sparcMCPServer.test.ts` (14 tests)

**Rule:** All tests must pass before committing.

---

## 🤝 Coordination Protocol

### Safe for Parallel Work ✅
- Different files in different modules
- Different test files
- Independent features
- Documentation
- Separate API endpoints

### Requires Coordination ⚠️
- Same file modifications
- Shared types/interfaces
- Database schema changes
- API contract changes
- Shared utilities

### Must Be Sequential 🔒
- Database migrations
- Breaking changes
- Dependency updates
- Build configuration changes

---

## 📁 Project Structure

```
iteration-one/
├── client/              # React frontend
├── server/             # Express backend
│   ├── src/
│   │   ├── services/   # Business logic
│   │   ├── routes/     # API endpoints
│   │   ├── agents/     # SPARC agents
│   │   └── __tests__/  # Test files
├── shared/             # Shared types
├── cache-db/           # LevelDB storage
├── .agent-work/        # Agent coordination files
│   └── session-*/
│       ├── tasks/      # Task status
│       ├── locks/      # File locks
│       └── logs/       # Agent logs
└── docs/               # Documentation
```

---

## 🔍 Agent Types & Task Assignment

| Complexity | Agent | Tasks |
|------------|-------|-------|
| **High** | Claude Code CLI | Architecture, complex algorithms, security features |
| **Medium** | GitHub Copilot CLI | CRUD operations, API endpoints, standard components |
| **Low** | Amazon Q CLI | Bug fixes, styling, configuration, simple utilities |

---

## 📚 Documentation Index

### For AI Agents
- **`.agent-standards.md`** - Quick reference (READ THIS FIRST)
- **`AGENT_COORDINATION_GUIDE.md`** - Complete coordination guide
- **`CLAUDE.md`** - Claude Code specific instructions

### Code Quality
- **`CODE_REVIEW.md`** - Known issues and bugs (11 identified)
- **`COMPREHENSIVE_TEST_REPORT.md`** - Test suite details (100 tests)
- **`TEST_SUMMARY.md`** - Test overview

### Architecture
- **`/docs/ARCHITECTURE_PLAN_v2.md`** - System architecture
- **`README.md`** - Project setup and usage

---

## 🚨 Critical Rules

### The Three Commandments

1. **TEST BEFORE YOU TOUCH**
   ```bash
   pnpm test  # Run before making changes
   ```

2. **COORDINATE OR COLLIDE**
   ```bash
   git status  # Check for conflicts
   ls .agent-work/  # Check concurrent work
   ```

3. **PARALLEL IS POWERFUL**
   - Different files = Parallel work ✅
   - Same file = Coordinate first ⚠️

### Quality Gates

ALL must pass before commit:
```bash
✅ pnpm test           # 100% passing
✅ pnpm type-check     # 0 errors
✅ pnpm lint           # 0 warnings
✅ git diff            # Manual review
```

---

## 🎓 Learning Path

### Day 1: Orientation
- [ ] Read all mandatory documentation
- [ ] Run tests locally
- [ ] Understand project structure
- [ ] Review existing code

### Day 2: First Task
- [ ] Pick a LOW complexity task
- [ ] Follow TDD workflow
- [ ] Use proper coordination
- [ ] Submit for review

### Week 1: Proficiency
- [ ] Complete 5+ tasks successfully
- [ ] Handle MEDIUM complexity
- [ ] Coordinate with other agents
- [ ] Use SPARC for complex feature

### Month 1: Mastery
- [ ] Lead complex features
- [ ] Mentor other agents
- [ ] Improve coordination protocols
- [ ] Contribute to documentation

---

## 🆘 Getting Help

### Common Issues

**Tests failing?**
- Check `COMPREHENSIVE_TEST_REPORT.md` for known issues
- Review `CODE_REVIEW.md` for bug patterns
- Ensure all dependencies installed: `pnpm install`

**Merge conflicts?**
- Don't force push
- Check `AGENT_COORDINATION_GUIDE.md` for conflict resolution
- Communicate via commit messages

**Not sure about task complexity?**
- Refer to task complexity table above
- When in doubt, use SPARC methodology
- Ask via documentation/comments

**Can't find something?**
- Check documentation index above
- Use grep: `grep -r "search term" .`
- Review git history: `git log --all --grep="keyword"`

---

## 📈 Success Metrics

Track your performance:

### Quality
- Tests passing: 100% (mandatory)
- Code coverage: >80%
- TypeScript errors: 0
- Linting warnings: 0

### Velocity
- Tasks completed per session
- Average time per task
- Test quality (comprehensive vs minimal)

### Collaboration
- Merge conflicts (minimize)
- Coordination efficiency
- Code review feedback
- Documentation contributions

---

## 🎯 Best Practices

### DO ✅
- Run tests before and after changes
- Write descriptive commit messages
- Use TypeScript properly
- Handle all error cases
- Document complex logic
- Coordinate on shared files
- Use SPARC for complex work
- Review your own code before committing

### DON'T ❌
- Commit broken tests
- Skip writing tests
- Use `as any` without reason
- Leave console.log statements
- Hardcode configuration
- Work on locked files
- Force push
- Ignore coordination protocols

---

## 📞 Contact & Support

### Documentation
- All questions should first check existing docs
- Documentation is your first resource
- Update docs when you find gaps

### Issues
- Create detailed issue descriptions
- Include error messages and logs
- Reference file locations
- Suggest potential fixes

### Improvements
- Suggest documentation updates
- Propose workflow improvements
- Share coordination learnings
- Contribute to test suite

---

## 🔄 Version History

### v2.0 (2025-10-06)
- Added comprehensive agent coordination guide
- Created 100-test suite (all passing)
- Documented 11 known issues with fixes
- Added SPARC methodology integration
- Implemented Redis-based coordination
- Created agent standards quick reference

### v1.0 (Previous)
- Initial CLAUDE.md
- Basic project structure
- SPARC methodology overview

---

## 🎉 You're Ready!

Now that you've read this document:

1. ✅ Read `.agent-standards.md` (if you haven't)
2. ✅ Read `AGENT_COORDINATION_GUIDE.md`
3. ✅ Run `pnpm test` to verify setup
4. ✅ Start with a simple task
5. ✅ Follow TDD workflow
6. ✅ Coordinate with others
7. ✅ Write quality code
8. ✅ Submit for review

**Welcome to the team! Happy coding! 🚀**

---

*This document is maintained by the development team. Last updated: 2025-10-06*
