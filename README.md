# Jewish Denver Community API

Express + TypeScript + PostgreSQL backend with JWT auth.

## Setup

```bash
npm install
cp .env.example .env   # fill in your values
```

## Database

```bash
# Push schema & run migrations (development)
npm run db:migrate

# Deploy migrations (production)
npm run db:migrate:prod

# Seed with admin user + sample data
npm run db:seed

# Open Prisma Studio (GUI)
npm run db:studio
```

## Development

```bash
npm run dev     # tsx watch — hot reload
```

## Production

```bash
npm run build   # compile to dist/
npm start       # run compiled output
```

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Register new user |
| POST | /api/auth/verify-email | — | Verify email token |
| POST | /api/auth/resend-verification | — | Resend verification email |
| POST | /api/auth/login | — | Login → access + refresh token |
| POST | /api/auth/refresh | cookie | Rotate refresh token |
| POST | /api/auth/logout | cookie | Revoke refresh token |
| POST | /api/auth/forgot-password | — | Send reset email |
| POST | /api/auth/reset-password | — | Reset with token |
| GET  | /api/auth/me | Bearer | Get current user |

### Amenities
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/amenities | — | List (filter by category, q, page) |
| GET | /api/amenities/:id | — | Get one |
| POST | /api/amenities | Admin | Create |
| PATCH | /api/amenities/:id | Admin | Update |
| DELETE | /api/amenities/:id | Admin | Soft delete |
| DELETE | /api/amenities/:id/hard | Admin | Hard delete |

### Events
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/events | — | List (filter by q, upcoming, page) |
| GET | /api/events/:id | — | Get one |
| POST | /api/events | Admin | Create |
| PATCH | /api/events/:id | Admin | Update |
| DELETE | /api/events/:id | Admin | Soft delete |

### Upload
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/upload/presign | Admin | Get R2 presigned upload URL |

### Admin — Users
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/admin/users | Admin | List users |
| GET | /api/admin/users/:id | Admin | Get user |
| PATCH | /api/admin/users/:id | Admin | Update user (role, name, active) |
| DELETE | /api/admin/users/:id | Admin | Hard delete user |
| POST | /api/admin/users/:id/deactivate | Admin | Deactivate + revoke sessions |
| POST | /api/admin/users/:id/activate | Admin | Reactivate user |
| GET | /api/admin/users/stats/summary | Admin | User counts |

## Auth Flow

```
Register → email verification → login → access token (15min) + refresh token cookie (7d)
Every request: Authorization: Bearer <accessToken>
Token expires → POST /api/auth/refresh (sends refresh_token cookie automatically)
Logout → refresh token revoked in DB
```

## Security Notes
- Passwords hashed with bcrypt cost 12
- Refresh tokens stored as SHA-256 hash in DB
- Refresh token rotation on every use
- Token reuse detection — entire family revoked on reuse
- httpOnly cookies for refresh tokens (JS can't read)
- Rate limiting on auth endpoints (10 req / 15min)
- Helmet for HTTP security headers
- Anti-enumeration on register, forgot-password

## Environment Variables

See `.env.example` for all required variables.

Generate JWT secrets:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```
