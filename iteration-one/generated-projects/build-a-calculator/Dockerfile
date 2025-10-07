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

# Expose port
EXPOSE 3000
EXPOSE 5173

# Start application
CMD ["pnpm", "dev"]
