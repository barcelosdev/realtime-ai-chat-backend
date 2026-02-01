# Prompt for Cursor — Back-End Implementation (Node.js + TypeScript + SSE + PostgreSQL + JWT)

**Prompt:**  
Create the complete back-end implementation for a Real-Time AI Chat Platform using Node.js and TypeScript. The backend must support real-time LLM message streaming via Server-Sent Events (SSE), user authentication, chat history storage, multiple models, and clean modular architecture. The output must be delivered as a single Markdown (.md) file containing all server code, folder structure, and instructions.

---

## 📌 Requirements

### Core Stack
- Node.js  
- TypeScript  
- Express **or** NestJS (choose the best fit)  
- PostgreSQL with Prisma ORM  
- Redis (optional but preferred for caching + rate limiting)  
- JWT authentication (access + refresh tokens)  
- SSE (Server-Sent Events) for streaming LLM responses  
- OpenAI or compatible LLM provider (Claude, Groq, etc.)

---

## 📁 Required Features

### 1. Auth
- Register  
- Login  
- Refresh token  
- Password hashing (bcrypt)  
- Protected routes  

**User model:**
```ts
id
email
passwordHash
createdAt
```

### 2. Chat System

- Create chat
- Get chat by ID
- Get all chats for user
- Delete chat
- Rename chat

**Chat message model:**

```ts
chatId
role ("user" | "assistant")
content
createdAt
```

### 3. Streaming Endpoint

Endpoint:
`POST /api/chat/stream`

**Expected behavior:**

- Accept user message + model
- Begin an SSE stream
- Forward partial LLM tokens as they arrive
- Append tokens to assistant message in real time
- Save final message to the database
- Support cancellation when the client closes the connection

**Must include:**

- Proper SSE headers
- Heartbeat events
- Graceful cleanup

### 4. Rate Limiting

If Redis is enabled:
- Limit requests per minute per user
- Limit tokens per minute
- Optional IP-based fallback

### 5. Models

Support multiple LLM providers through an abstraction layer:

```ts
interface LLMProvider {
  stream(prompt: string, onToken: (token: string) => void): Promise<void>;
}
```

At least one must be implemented:

- OpenAI provider
- OR a mock provider for testing

## 📁 Folder Structure

The final output must follow this layout:

```pgsql
/backend
├── src
│   ├── index.ts
│   ├── app.ts
│   ├── env.ts
│   ├── routes
│   │   ├── auth.ts
│   │   ├── chat.ts
│   │   └── stream.ts
│   ├── controllers
│   ├── services
│   ├── middlewares
│   ├── utils
│   ├── prisma
│   │   ├── client.ts
│   │   └── schema.prisma
│   └── types
├── package.json
└── README.md
````

## 🔐 Security Requirements

- Use environment variables for secrets
- Use HTTP-only cookies or JWT bearer tokens
- Validate request body with Zod or JOI
- Escape + sanitize user input
- Implement CORS properly
- Do not log sensitive data
- Close SSE streams safely
- Protect all chat routes with auth middleware

## 🧪 Testing (Optional)

If possible, include:
- Unit tests for services
- Integration tests for SSE streaming

## 🎯 Output Requirements

The final output must be:
- A single Markdown file
- Containing:
	- Folder structure
	- All TypeScript source code
	- .env.example
	- Full Prisma schema
	- Package.json
	- Instructions to run and migrate DB
- With semantic headings
- Using fenced code blocks (```ts) for all files
- No front-end code included

## 🥅 Goal

Deliver a fully functional, production-grade Node.js backend that can be plugged directly into the React front-end to create a ChatGPT-like real-time AI chat experience.