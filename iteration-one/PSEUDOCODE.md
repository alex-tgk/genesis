# PSEUDOCODE.md

## High-Level Application Flow

### 1. Application Initialization

```
FUNCTION initializeApp():
    LOAD environment configuration
    INITIALIZE database connection (LevelDB)
    START Express server
    SETUP WebSocket server
    REGISTER API routes
    SERVE React frontend
    LOG "Genesis Interface ready"
```

### 2. User Creates New Project

```
FUNCTION createProject(userPrompt):
    // Frontend
    USER enters project description
    VALIDATE input (non-empty, reasonable length)
    SEND POST request to /api/projects with prompt

    // Backend
    GENERATE unique projectId
    ANALYZE prompt:
        EXTRACT spirit (core idea)
        EXTRACT goal (objective)
        EXTRACT valueProposition
        EXTRACT technicalPreferences
        EXTRACT deploymentTarget

    CREATE project record:
        id = projectId
        description = userPrompt
        status = 'initializing'
        currentPhase = 'specification'
        createdAt = NOW()

    INITIALIZE agent team:
        CREATE ProjectManagerAgent
        CREATE ArchitectAgent
        CREATE BackendAgent
        CREATE FrontendAgent
        CREATE QAAgent
        CREATE DevOpsAgent

    SAVE project to database
    EMIT WebSocket event 'project:created'
    RETURN project data to frontend

    // Start SPARC workflow asynchronously
    START sparcWorkflow(projectId)
```

### 3. SPARC Workflow Execution

```
FUNCTION sparcWorkflow(projectId):
    PROJECT = LOAD project from database

    // Phase 1: Specification
    EMIT 'phase:start' { phase: 'specification' }
    ProjectManagerAgent.generateSpecification(PROJECT)
    SAVE SPECIFICATION.md to project files
    EMIT 'phase:complete' { phase: 'specification' }
    UPDATE project.currentPhase = 'pseudocode'

    // Phase 2: Pseudocode
    EMIT 'phase:start' { phase: 'pseudocode' }
    ArchitectAgent.generatePseudocode(PROJECT)
    SAVE PSEUDOCODE.md to project files
    EMIT 'phase:complete' { phase: 'pseudocode' }
    UPDATE project.currentPhase = 'architecture'

    // Phase 3: Architecture
    EMIT 'phase:start' { phase: 'architecture' }
    ArchitectAgent.designArchitecture(PROJECT)
    SAVE ARCHITECTURE.md to project files
    CREATE data models
    DEFINE API contracts
    EMIT 'phase:complete' { phase: 'architecture' }
    UPDATE project.currentPhase = 'refinement'

    // Phase 4: Refinement (Parallel Agent Work)
    EMIT 'phase:start' { phase: 'refinement' }

    PARALLEL:
        // QA writes tests first (TDD)
        QAAgent.writeTests(PROJECT)
        EMIT 'agent:update' { agent: 'QA', task: 'Writing tests' }

        // Backend development
        BackendAgent.buildAPI(PROJECT)
        BackendAgent.setupDatabase(PROJECT)
        EMIT 'agent:update' { agent: 'Backend', task: 'Building API' }

        // Frontend development
        FrontendAgent.buildUI(PROJECT)
        FrontendAgent.implementComponents(PROJECT)
        EMIT 'agent:update' { agent: 'Frontend', task: 'Building UI' }

        // DevOps setup
        DevOpsAgent.setupVersionControl(PROJECT)
        DevOpsAgent.createStartupScripts(PROJECT)
        EMIT 'agent:update' { agent: 'DevOps', task: 'Setting up deployment' }

    // Run tests continuously
    WHILE tests exist:
        RUN all tests
        IF tests fail:
            EMIT 'test:failed' { failures }
            REFINE code based on failures
        ELSE:
            BREAK

    EMIT 'phase:complete' { phase: 'refinement' }
    UPDATE project.currentPhase = 'completion'

    // Phase 5: Completion
    EMIT 'phase:start' { phase: 'completion' }
    RUN integration tests
    QAAgent.runE2ETests(PROJECT)
    ProjectManagerAgent.generateREADME(PROJECT)
    CREATE project zip file
    EMIT 'phase:complete' { phase: 'completion' }
    UPDATE project.status = 'completed'

    EMIT 'project:complete' { projectId }
```

### 4. Frontend Components Flow

```
COMPONENT App:
    INITIALIZE router
    SETUP WebSocket connection
    RENDER:
        IF route = '/':
            <HomePage />
        ELSE IF route = '/projects':
            <ProjectListPage />
        ELSE IF route = '/project/:id':
            <ProjectDetailPage />

COMPONENT HomePage:
    STATE: promptText = ''

    RENDER:
        Hero section with title and description
        Large text area for project prompt
        "Create Project" button

    ON button click:
        CALL createProject(promptText)
        NAVIGATE to /project/:id

COMPONENT ProjectDetailPage:
    STATE:
        project = null
        agents = []
        messages = []
        files = []

    ON mount:
        LOAD project from API
        SUBSCRIBE to WebSocket events for this project

    ON WebSocket event:
        UPDATE relevant state (agents, messages, files, phase)
        SCROLL to latest activity

    RENDER:
        <ProjectHeader project />
        <SPARCProgressBar currentPhase />
        <AgentStatusPanel agents />
        <ActivityFeed messages />
        <FileExplorer files />
        <ChatInterface />

COMPONENT AgentStatusPanel:
    FOR EACH agent IN agents:
        DISPLAY:
            Agent role badge
            Current status indicator (working/idle/blocked)
            Current task description
            Progress indicator

COMPONENT SPARCProgressBar:
    PHASES = ['Specification', 'Pseudocode', 'Architecture', 'Refinement', 'Completion']
    CALCULATE progress percentage
    RENDER:
        Horizontal bar with 5 segments
        Highlight completed phases
        Show current phase with animation
        Display checkmarks for completed phases

COMPONENT FileExplorer:
    STATE: selectedFile = null

    RENDER tree view of files
    ON file click:
        FETCH file content from API
        DISPLAY in code viewer with syntax highlighting

COMPONENT ChatInterface:
    STATE: inputMessage = ''

    RENDER:
        Message history
        Input box at bottom

    ON send:
        POST message to /api/projects/:id/messages
        ADD message to local state
        CLEAR input
```

### 5. Backend API Logic

```
ROUTE POST /api/projects:
    PARSE request body { prompt }
    VALIDATE prompt
    PROJECT = createProject(prompt)
    RETURN { success: true, project }

ROUTE GET /api/projects:
    PROJECTS = database.getAllProjects()
    RETURN { projects }

ROUTE GET /api/projects/:id:
    PROJECT = database.getProject(id)
    IF NOT found:
        RETURN 404
    RETURN { project }

ROUTE POST /api/projects/:id/messages:
    PARSE request body { message }
    PROJECT = database.getProject(id)
    SAVE message to project.chatHistory

    // Process message with Genesis
    RESPONSE = genesisEngine.processMessage(PROJECT, message)
    SAVE response to project.chatHistory
    EMIT WebSocket 'message:new' { message: response }

    RETURN { success: true, response }

ROUTE GET /api/projects/:id/files:
    PROJECT = database.getProject(id)
    RETURN { files: project.files }

ROUTE GET /api/projects/:id/download:
    PROJECT = database.getProject(id)
    ZIP = createZipFromFiles(project.files)
    RETURN zip file as download
```

### 6. WebSocket Event Handlers

```
CONNECTION established:
    STORE connection with userId
    SEND 'connected' event

CLIENT subscribes to project:
    VALIDATE projectId
    ADD connection to project room
    SEND current project state

AGENT update:
    EMIT 'agent:update' to project room {
        agentRole,
        status,
        currentTask
    }

PHASE transition:
    EMIT 'phase:change' to project room {
        fromPhase,
        toPhase,
        timestamp
    }

FILE created/updated:
    EMIT 'file:update' to project room {
        filePath,
        content,
        action: 'created' | 'updated'
    }

TEST results:
    EMIT 'test:results' to project room {
        passed,
        failed,
        details
    }
```

### 7. Database Operations (LevelDB)

```
FUNCTION saveProject(project):
    KEY = 'project:' + project.id
    VALUE = JSON.stringify(project)
    database.put(KEY, VALUE)

FUNCTION getProject(projectId):
    KEY = 'project:' + projectId
    VALUE = database.get(KEY)
    RETURN JSON.parse(VALUE)

FUNCTION getAllProjects():
    PROJECTS = []
    STREAM = database.createReadStream({
        gte: 'project:',
        lte: 'project:\xFF'
    })
    FOR EACH entry IN STREAM:
        PROJECTS.push(JSON.parse(entry.value))
    RETURN PROJECTS

FUNCTION updateProjectPhase(projectId, phase):
    PROJECT = getProject(projectId)
    PROJECT.currentPhase = phase
    PROJECT.updatedAt = NOW()
    saveProject(PROJECT)
```

### 8. Agent Simulation Logic

```
CLASS Agent:
    PROPERTIES:
        id
        role
        status
        currentTask
        completedTasks

    METHOD updateStatus(status, task):
        this.status = status
        this.currentTask = task
        EMIT 'agent:update' event

    METHOD completeTask(task):
        this.completedTasks.push(task)
        this.currentTask = null
        this.status = 'idle'

CLASS ProjectManagerAgent EXTENDS Agent:
    METHOD generateSpecification(project):
        this.updateStatus('working', 'Analyzing project requirements')
        WAIT 2 seconds

        SPEC = analyzePrompt(project.description)
        CREATE SPECIFICATION.md with content

        this.updateStatus('working', 'Creating project plan')
        WAIT 1 second

        this.completeTask('Generate specification')

CLASS ArchitectAgent EXTENDS Agent:
    METHOD designArchitecture(project):
        this.updateStatus('working', 'Designing system architecture')
        WAIT 3 seconds

        ARCHITECTURE = createArchitecture(project)
        CREATE ARCHITECTURE.md

        this.completeTask('Design architecture')

// Similar patterns for BackendAgent, FrontendAgent, QAAgent, DevOpsAgent
```

### 9. Error Handling

```
FUNCTION handleError(error, context):
    LOG error with context

    IF context.projectId:
        UPDATE project status to 'failed'
        SAVE error details to project
        EMIT 'project:error' { error, projectId }

    IF error is recoverable:
        RETRY operation with exponential backoff
    ELSE:
        NOTIFY user through UI
        PROVIDE error details and recovery options
```

### 10. Startup Script Logic

```
SCRIPT run.sh:
    CHECK if pnpm is installed
        IF NOT: INSTALL pnpm

    CHECK if node_modules exists
        IF NOT: RUN pnpm install

    CHECK if .env exists
        IF NOT: COPY .env.example to .env
                PROMPT user to configure .env

    CHECK if build exists
        IF NOT: RUN pnpm build

    START server in production mode
    OPEN browser to http://localhost:3000
```
