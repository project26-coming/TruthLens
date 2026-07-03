# Auth Testing Playbook

Auth transport for TruthLens:
- POST `/api/auth/register` and `/api/auth/login` both return `{id, email, name, token}` and also set `access_token` httpOnly cookie.
- Frontend sends `Authorization: Bearer <token>` from `localStorage.truthlens_token`.

Step 1: MongoDB verification
- Admin user is auto-seeded on startup.
- Collection: `users` with fields `id, email, name, password_hash, role, created_at`.
- Password hash starts with `$2b$` (bcrypt).
- Indexes: `users.email` (unique).

Step 2: API testing
```
curl -X POST $URL/api/auth/login -H 'Content-Type: application/json' \
     -d '{"email":"admin@truthlens.io","password":"Admin@1234"}'
# → returns {id, email, name, token}
curl $URL/api/auth/me -H "Authorization: Bearer <token>"
# → returns the user
```

Test credentials at `/app/memory/test_credentials.md`.
