# Container Preview Setup Guide

## Overview

Genesis now supports live container preview of generated projects using Docker/OrbStack. This allows you to see your generated applications running in real-time.

## Prerequisites

### Docker/OrbStack Installation

You need either Docker Desktop or OrbStack installed:

**Option 1: OrbStack (Recommended for macOS)**
- Download from: https://orbstack.dev
- Lightweight and fast
- Native macOS performance
- Automatically detected by Genesis

**Option 2: Docker Desktop**
- Download from: https://www.docker.com/products/docker-desktop
- Works on macOS, Windows, and Linux
- Genesis will use this as fallback

### Verify Installation

Check if Docker/OrbStack is running:
```bash
docker version
```

You should see output showing the Docker version.

## How It Works

1. **Project Generation**: When Genesis creates a project, it stores the files in a project directory
2. **Container Start**: Click "Start Container" in the Preview tab
3. **Dockerfile Creation**: If no Dockerfile exists, Genesis creates a default Node.js one
4. **Image Build**: Docker builds an image from your project
5. **Container Run**: The container starts and exposes your app on a port (4000-4999)
6. **Live Preview**: Your app appears in an iframe in the Preview tab

## Setup Requirements

**Important**: The container feature requires:
- Docker Desktop or OrbStack installed and running
- Projects saved to the filesystem in the `generated-projects` directory
- Server configured with the correct `GENERATED_PROJECTS_PATH`

### Initial Setup

1. **Create the projects directory** (if it doesn't exist):
   ```bash
   mkdir -p generated-projects
   ```

2. **Configure the server** - Create `server/.env` from `server/.env.example`:
   ```bash
   cd server
   cp .env.example .env
   ```

3. **Update the GENERATED_PROJECTS_PATH** in `server/.env`:
   ```bash
   # Use absolute path for reliability
   GENERATED_PROJECTS_PATH=/absolute/path/to/genesis/iteration-one/generated-projects
   ```

4. **Restart the server** to apply the changes

### Project File Structure

For existing projects, ensure they are in the correct location:
```
generated-projects/
  └── {projectId}/
      ├── package.json
      ├── Dockerfile (optional - auto-generated if missing)
      ├── src/
      └── ... (all project files)
```

### Future Enhancement

In the next update, Genesis will automatically:
- Create project directories when generating code
- Sync database storage with filesystem
- Enable seamless container preview without manual setup

## Using Container Preview

### Start a Container

1. Open a project in Genesis
2. Go to the **Preview** tab
3. Click **"Start Container"** button
4. Wait for the build (first time may take 1-2 minutes)
5. Once running, your app appears in the iframe

### View Logs

1. Go to the **Console** tab
2. See real-time container logs
3. Search/filter logs as needed
4. Auto-scroll to see latest output

### Stop/Restart

- **Stop**: Stops the container and frees the port
- **Restart**: Rebuilds and restarts (useful after code changes)

## Default Dockerfile

If your project doesn't have a Dockerfile, Genesis creates this:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY pnpm-lock.yaml* ./

# Install pnpm and dependencies
RUN npm install -g pnpm && pnpm install

# Copy source code
COPY . .

# Build if needed
RUN if [ -f "package.json" ] && grep -q "\"build\"" package.json; then pnpm build; fi

# Expose ports
EXPOSE 3000
EXPOSE 5173

# Start application
CMD ["pnpm", "dev"]
```

## Customizing the Dockerfile

You can create a custom Dockerfile in your project root:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Your custom build steps
COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Expose your port
EXPOSE 3000

# Your custom start command
CMD ["npm", "start"]
```

## Troubleshooting

### Error: "Docker Not Available"

**Solutions:**
1. Install Docker Desktop or OrbStack
2. Make sure Docker/OrbStack is running
3. Check: `docker version` in terminal

### Error: "Project directory not found"

**Solutions:**
1. Create `generated-projects` directory in project root
2. Ensure project files are saved to filesystem
3. Download and extract project to correct path

### Error: "Port already in use"

**Solutions:**
1. Stop other containers using the port
2. Genesis will auto-allocate a different port
3. Check running containers: `docker ps`

### Build Taking Too Long

**Tips:**
- First build downloads Node.js image (slow)
- Subsequent builds are cached (faster)
- Large projects with many dependencies take longer
- Check build logs in Console tab

### Container Won't Start

**Debugging:**
1. Check Console tab for error logs
2. Verify package.json has correct scripts
3. Ensure dependencies are listed correctly
4. Try custom Dockerfile if default doesn't work

## Port Management

- **Range**: Ports 4000-4999 are used
- **Auto-allocation**: Genesis finds an available port
- **Manual**: Specify port in start options (advanced)
- **Conflicts**: Automatically retries with different port

## Container Management Commands

### Via Genesis UI
- **Start**: Preview tab → Start Container
- **Stop**: Preview tab → Stop button
- **Restart**: Preview tab → Restart button
- **Logs**: Console tab → View real-time logs

### Via Docker CLI (Advanced)
```bash
# List Genesis containers
docker ps | grep genesis-

# Stop a specific container
docker stop genesis-{projectId}

# View logs
docker logs genesis-{projectId}

# Remove all stopped Genesis containers
docker container prune
```

## Environment Variables

You can pass environment variables when starting a container:

```typescript
// Via API
POST /api/containers/{projectId}/start
{
  "env": {
    "NODE_ENV": "development",
    "PORT": "3000",
    "API_KEY": "your-key"
  }
}
```

## Future Features

Coming soon:
- [ ] Automatic project directory creation
- [ ] Database-to-filesystem sync
- [ ] Docker Compose support for multi-service apps
- [ ] Container resource monitoring (CPU, memory)
- [ ] Multiple viewports (mobile, tablet, desktop)
- [ ] Hot reload on code changes
- [ ] Container snapshots and versioning

## FAQ

**Q: Do I need Docker knowledge?**
A: No, Genesis handles everything automatically.

**Q: Can I preview on mobile?**
A: Yes, the iframe is responsive. Full mobile viewports coming soon.

**Q: What happens to containers when I close Genesis?**
A: Containers auto-remove when stopped (AutoRemove: true).

**Q: Can I use my own Dockerfile?**
A: Yes, add a Dockerfile to your project root.

**Q: Is this production-ready?**
A: Preview is for development. Use proper deployment for production.

## Support

For issues:
1. Check Console tab for errors
2. Review this guide
3. Check Docker/OrbStack is running
4. File an issue on GitHub

---

**Last Updated**: October 6, 2025
**Status**: Beta - Container preview working with manual setup
**Next**: Auto project directory creation
