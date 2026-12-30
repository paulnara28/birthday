# Security Specification

## Data Invariants
1. Only the verified Owner (`request.auth != null && request.auth.token.email == 'paulnara123@gmail.com' && request.auth.token.email_verified == true`) can create, update, or delete `/site/*`, `/gallery/*`, `/timeline/*`, `/quiz/*`, and `/music/*`.
2. Any visitor may submit a birthday wish to `/wishes/{wishId}` strictly validated by `isValidWish`, with `createdAt == request.time`, bounded string lengths, and no shadow fields.
3. Only the verified Owner may `get`, `list`, or `delete` documents in `/wishes/*`. Wishes are immutable (`update` denied).
4. Document IDs on all single-document operations must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 128`.
5. No unbounded arrays; `quiz.options` is strictly bounded to `2..4` items and validated on `options[0]`.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/gallery/mem-1` with `{ title: "Hacked" }` -> PERMISSION_DENIED.
2. Spoofed Owner email (`email: "paulnara123@gmail.com"`, `email_verified: false`) writing `/music/track-1` -> PERMISSION_DENIED.
3. Non-Owner signed-in user reading `/wishes` -> PERMISSION_DENIED.
4. Non-Owner signed-in user deleting `/wishes/wish-1` -> PERMISSION_DENIED.
5. Visitor submitting `/wishes/wish-1` with extra ghost field `isAdmin: true` -> PERMISSION_DENIED.
6. Visitor submitting `/wishes/wish-1` with 50KB `message` string -> PERMISSION_DENIED.
7. Visitor submitting `/wishes/wish-1` with forged past `createdAt` timestamp -> PERMISSION_DENIED.
8. Owner injecting 200-char ID `/gallery/aaa...` -> PERMISSION_DENIED.
9. Owner writing `/quiz/q-1` with 100 options array -> PERMISSION_DENIED.
10. Owner writing `/gallery/mem-1` with `kind: "executable"` -> PERMISSION_DENIED.
11. Updating `/wishes/wish-1` message after creation -> PERMISSION_DENIED.
12. Accessing unknown collection `/secrets/foo` -> PERMISSION_DENIED.
