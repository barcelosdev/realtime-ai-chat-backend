# Real-Time AI Chat Backend

A production-ready NestJS backend for a real-time AI chat platform with Server-Sent Events (SSE) streaming, JWT authentication, PostgreSQL database, Redis rate limiting, and modular LLM provider abstraction.

## Features

- **Real-time Streaming**: Server-Sent Events (SSE) for streaming LLM responses
- **Authentication**: JWT-based auth with access and refresh tokens
- **Chat Management**: Full CRUD operations for chats and messages
- **Rate Limiting**: Redis-based with in-memory fallback
- **LLM Abstraction**: Support for multiple LLM providers (OpenAI, Mock)
- **Security**: Input validation, sanitization, CORS, password hashing
- **Production Ready**: Error handling, logging, health checks

## Tech Stack

- **Framework**: NestJS
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Caching/Rate Limiting**: Redis (with in-memory fallback)
- **Authentication**: JWT (Passport.js)
- **Validation**: Zod
- **LLM**: OpenAI API

## Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- Redis (optional, falls back to in-memory rate limiting)
- npm or yarn

## Installation

1. **Clone the repository** (if applicable) or navigate to the project directory

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   **Generate JWT Secrets** (required - must be at least 32 characters):
   
   **Option 1: Using the provided script** (recommended):
   ```bash
   node scripts/generate-secrets.js
   ```
   This will output two secure random secrets. Copy them to your `.env` file.
   
   **Option 2: Using OpenSSL**:
   ```bash
   openssl rand -hex 64  # For JWT_SECRET
   openssl rand -hex 64  # For JWT_REFRESH_SECRET
   ```
   
   **Option 3: Using Node.js directly**:
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
   Run this twice to generate both secrets.
   
   Edit `.env` and fill in your configuration:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/realtime_ai_chat?schema=public"
   JWT_SECRET="<generated-secret-here>"
   JWT_REFRESH_SECRET="<generated-secret-here>"
   OPENAI_API_KEY="sk-your-openai-api-key-here"
   REDIS_URL="redis://localhost:6379"  # Optional
   PORT=3000
   NODE_ENV="development"
   CORS_ORIGINS="http://localhost:3000,http://localhost:5173"
   ```
   
   **Important**: Never commit your `.env` file or share these secrets publicly!

4. **Set up the database**:
   ```bash
   # Generate Prisma client
   npm run prisma:generate
   
   # Run migrations
   npm run prisma:migrate
   ```

5. **Start the server**:
   ```bash
   # Development mode
   npm run start:dev
   
   # Production mode
   npm run build
   npm run start:prod
   ```

## Database Migrations

### Create a new migration:
```bash
npm run prisma:migrate
```

### Apply migrations in production:
```bash
npm run prisma:deploy
```

### Open Prisma Studio (database GUI):
```bash
npm run prisma:studio
```

## API Endpoints

### Authentication

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  },
  "statusCode": 201,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response:** Same as register

#### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json
Authorization: Bearer <refresh_token>

{
  "refreshToken": "eyJhbGc..."
}
```

### Chats

All chat endpoints require authentication (Bearer token in Authorization header).

#### Create Chat
```http
POST /api/chats
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "My New Chat"  // Optional, defaults to "New Chat"
}
```

#### Get All Chats
```http
GET /api/chats
Authorization: Bearer <access_token>
```

#### Get Chat by ID
```http
GET /api/chats/:id
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "data": {
    "id": "uuid",
    "title": "Chat Title",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "messages": [
      {
        "id": "uuid",
        "role": "user",
        "content": "Hello!",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

#### Update Chat (Rename)
```http
PATCH /api/chats/:id
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "title": "Updated Title"
}
```

#### Delete Chat
```http
DELETE /api/chats/:id
Authorization: Bearer <access_token>
```

### Streaming

#### Stream Chat Response
```http
POST /api/chat/stream
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "chatId": "uuid",
  "message": "Hello, how are you?",
  "model": "gpt-3.5-turbo"  // Optional, defaults to "gpt-3.5-turbo"
}
```

**Response:** Server-Sent Events stream

The endpoint returns an SSE stream with the following event types:

- `data`: Token chunks from the LLM
  ```
  data: {"token":"Hello"}
  data: {"token":" there"}
  ```

- `heartbeat`: Keep-alive events every 30 seconds
  ```
  event: heartbeat
  data: {"timestamp":1704067200000}
  ```

- `done`: Stream completion
  ```
  event: done
  data: {"message":"Stream completed"}
  ```

- `error`: Error occurred
  ```
  event: error
  data: {"error":"Error message"}
  ```

**Client Example (JavaScript):**
```javascript
// Note: EventSource only supports GET, so we use fetch with ReadableStream for POST
async function streamChat(chatId, message, token) {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chatId,
      message,
      model: 'gpt-3.5-turbo'
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n\n');
    buffer = lines.pop(); // Keep incomplete line in buffer

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = JSON.parse(line.slice(6));
        console.log('Token:', data.token);
      } else if (line.startsWith('event: ')) {
        const eventType = line.slice(7);
        if (eventType === 'done') {
          console.log('Stream completed');
        } else if (eventType === 'error') {
          const nextLine = lines[lines.indexOf(line) + 1];
          if (nextLine.startsWith('data: ')) {
            const error = JSON.parse(nextLine.slice(6));
            console.error('Error:', error.error);
          }
        }
      }
    }
  }
}
```

### Health Check

```http
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Environment Variables

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `DATABASE_URL` | Yes | PostgreSQL connection string | - |
| `JWT_SECRET` | Yes | Secret for access tokens (min 32 chars) | - |
| `JWT_REFRESH_SECRET` | Yes | Secret for refresh tokens (min 32 chars) | - |
| `JWT_EXPIRES_IN` | No | Access token expiration | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | No | Refresh token expiration | `7d` |
| `OPENAI_API_KEY` | Yes | OpenAI API key | - |
| `REDIS_URL` | No | Redis connection URL | - |
| `PORT` | No | Server port | `3000` |
| `NODE_ENV` | No | Environment (development/production/test) | `development` |
| `CORS_ORIGINS` | No | Comma-separated CORS origins or `*` | `*` |

## Project Structure

```
src/
├── auth/              # Authentication module
│   ├── dto/           # Data transfer objects
│   ├── guards/        # JWT guards
│   ├── strategies/    # Passport strategies
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── chat/              # Chat management module
│   ├── dto/
│   ├── chat.controller.ts
│   ├── chat.service.ts
│   └── chat.module.ts
├── stream/            # SSE streaming module
│   ├── dto/
│   ├── stream.controller.ts
│   ├── stream.service.ts
│   └── stream.module.ts
├── llm/               # LLM provider abstraction
│   ├── interfaces/
│   ├── providers/     # OpenAI, Mock providers
│   ├── llm.service.ts
│   └── llm.module.ts
├── rate-limit/        # Rate limiting module
│   ├── guards/
│   ├── rate-limit.service.ts
│   └── rate-limit.module.ts
├── prisma/            # Database
│   ├── schema.prisma
│   └── client.ts
├── config/            # Configuration
│   └── env.config.ts
├── middlewares/       # HTTP middlewares
├── interceptors/      # Request/response interceptors
├── filters/           # Exception filters
├── utils/             # Utility functions
├── types/             # TypeScript types
├── app.module.ts      # Root module
├── app.controller.ts  # Health check
└── main.ts            # Application entry point
```

## Security Features

- **Password Hashing**: bcrypt with 10 salt rounds
- **JWT Tokens**: Separate access and refresh tokens with configurable expiration
- **Input Validation**: Zod schemas for all DTOs
- **Input Sanitization**: Trimming and XSS prevention
- **CORS**: Configurable origins
- **Rate Limiting**: Per-user and per-IP rate limiting
- **Error Handling**: No sensitive data in error responses
- **Protected Routes**: JWT authentication required for chat/stream endpoints

## Rate Limiting

Rate limiting is applied using Redis (if available) or in-memory storage. Default limits:
- 60 requests per minute per user
- 10000 tokens per minute per user

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Reset timestamp

## LLM Providers

The system supports multiple LLM providers through an abstraction layer:

- **OpenAI**: Uses OpenAI API (gpt-3.5-turbo, gpt-4)
- **Mock**: Testing provider that simulates streaming

To add a new provider, implement the `LLMProvider` interface and register it in `LLMService`.

## Development

### Running in Development Mode
```bash
npm run start:dev
```

### Building for Production
```bash
npm run build
npm run start:prod
```

### Running Tests
```bash
npm test
npm run test:watch
npm run test:cov
```

### Linting
```bash
npm run lint
```

### Formatting
```bash
npm run format
```

## Troubleshooting

### Database Connection Issues
- Verify `DATABASE_URL` is correct
- Ensure PostgreSQL is running
- Check database exists and user has permissions

### Redis Connection Issues
- If Redis is unavailable, the system automatically falls back to in-memory rate limiting
- Check `REDIS_URL` format: `redis://localhost:6379`

### JWT Token Issues
- Ensure `JWT_SECRET` and `JWT_REFRESH_SECRET` are at least 32 characters
- Verify tokens are sent in the `Authorization: Bearer <token>` header

### SSE Streaming Issues
- Ensure client supports SSE
- Check CORS configuration allows your frontend origin
- Verify `X-Accel-Buffering: no` header is set (for nginx)

## License

MIT

## Support

For issues and questions, please open an issue in the repository.

