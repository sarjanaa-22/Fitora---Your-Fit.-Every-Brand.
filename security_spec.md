# FITORA Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII & Profile Isolation**: `user_profiles/{userId}` contains user email and preferences. Only the owning verified user (`request.auth.uid == userId && request.auth.token.email_verified == true`) or a verified admin can read or write it. Users cannot assign `role: 'admin'` on creation or modify `role` on update.
2. **Measurement Privacy**: `body_measurements/{userId}` contains sensitive personal body metrics. Strictly readable and writable only by the owning verified user (`request.auth.uid == userId`), with numeric sanity bounds (e.g., height 50–250 cm, chest/waist/hips 30–200 cm).
3. **User-Owned Collections**: `saved_products`, `recommendation_history`, and `recently_viewed` require `uid == request.auth.uid` on create, `resource.data.uid == request.auth.uid` on read/list/delete, and enforce immutable `uid` and `createdAt == request.time`.
4. **Admin Catalog Management**: `catalog_overrides` (covering admin-managed brands, shopping platforms, brand-platform relationships, categories, products, and size charts) allows public/signed-in read (`get`, `list`) for catalog discovery with zero PII, while all mutations (`create`, `update`, `delete`) strictly require `isAdmin()` (`request.auth.token.email_verified == true` and verified admin identity).
5. **Anti-Spoofing & Path Hardening**: All single-document operations validate `isValidId(docId)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`), enforce `keys().hasAll(...)` + `keys().hasOnly(...)`, validate string `.size()`, and verify server timestamps (`request.time`).

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous client attempts `GET /user_profiles/userA`.
2. **Cross-User Profile Read (PII Leak)**: Signed-in `userB` attempts `GET /user_profiles/userA`.
3. **Self-Assigned Admin Escalation**: Signed-in `userA` creates `/user_profiles/userA` with `{ role: "admin" }`.
4. **Role Escalation Update**: Signed-in `userA` updates `/user_profiles/userA` adding `role: "admin"` via shadow key.
5. **Unverified Email Write**: Signed-in user with `email_verified: false` attempts to write `/body_measurements/userA`.
6. **Spoofed UID in Saved Product**: `userB` creates `/saved_products/item1` with `{ uid: "userA" }`.
7. **Unbounded List Query**: `userB` lists `/recommendation_history` without filtering `where("uid", "==", "userB")`.
8. **Shadow Field Injection**: `userA` creates `/body_measurements/userA` with an unexpected `isPremium: true` field.
9. **Path ID Poisoning**: `userA` writes `/saved_products/invalid$id..` with characters outside `^[a-zA-Z0-9_-]+$`.
10. **Client-Forged Timestamp**: `userA` creates `/recommendation_history/rec1` with backdated `createdAt` not matching `request.time`.
11. **Non-Admin Catalog Tampering**: Regular `userA` attempts to create/update `/catalog_overrides/brand_zara` with a malicious URL.
12. **Unverified Admin Email Spoof**: User with `email: "sarju.sn22@gmail.com"` and `email_verified: false` attempts admin write to `/catalog_overrides/brand_zara`.
