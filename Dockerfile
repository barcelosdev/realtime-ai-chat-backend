FROM node:24.10.0-alpine

# Install build dependencies for native modules (bcrypt, etc.)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy package files
COPY package.json ./
COPY package-lock.json* ./

# Install dependencies
RUN npm install
RUN npm run prisma:generate
RUN npm run prisma:migrate

# Copy application code
COPY . .

CMD ["npm", "run", "start:dev"]