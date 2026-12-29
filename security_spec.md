# Security Specification: Live Broadcast RT 04 RW 04

## 1. Data Invariants
1. **Zero PII in Broadcast Documents**: `/liveSessions/{sessionId}` stores only public vote counts, candidate display names, round metadata, invalid ballot category counts, and live display flags. NIK, addresses, DPT voter names, attendance signatures, witness contact info, and base64 photos are strictly forbidden from entering Firestore.
2. **Admin-Only Creation & Verified Ownership**: Creating a `/liveSessions/{sessionId}` document strictly requires a verified committee admin (`fxmawardi@gmail.com` or UID in `/admins/{uid}`) with `request.auth.token.email_verified == true` and `ownerId == request.auth.uid`. `ownerId` and `createdAt` are immutable after creation.
3. **Public Single-Doc Read Only (No Scraping)**: Spectator phones open a specific share link (`?view=live&session=<id>`). Rules allow `get` on valid session IDs (`8..64` chars, `[a-zA-Z0-9_-]`) while strictly denying `list` (`allow list: if false;`) to prevent enumeration.
4. **Compact Bounded Payloads (Denial-of-Wallet Guard)**: `candidates` is capped at `<= 25` entries, every string has explicit `.size()` limits, `invalidCounts` requires the exact 6 official keys, and `totalEntered == totalValid + totalInvalid` is enforced on every write.
5. **Terminal State Locking**: Once `isLocked == true`, non-admin owners can only toggle display controls (`sessionActive`, `isFrozen`, `breakingBannerText`, `breakingBannerActive`, `theme`, `updatedAt`). Tally numbers, candidate standings, and `isLocked` cannot be mutated without `isAdmin()`.
6. **Temporal Integrity**: `createdAt == request.time` on create and `updatedAt == request.time` on every write. Client-forged timestamps are denied.
7. **Admin Protection**: `/admins/{adminId}` blocks all client writes and lists. Bootstrapped admin (`fxmawardi@gmail.com`) strictly mandates `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)

1. **Identity Spoofing on Create**: Signed-in user `alice` creates session with `ownerId: "bob"`.
2. **Unverified Email Write**: User matches admin email `fxmawardi@gmail.com` or standard account but `email_verified: false`.
3. **Shadow Field Injection**: Create/update includes ghost field `isOfficialVerified: true`.
4. **ID Poisoning**: Document path uses `sessionId` containing 200 chars or special characters (`"../bad$id!"`) or too-short ID (`"abc"`).
5. **Value Poisoning (String Overflow)**: `title` exceeds 120 chars (e.g., 5,000-char string) or `breakingBannerText` exceeds 200 chars.
6. **Value Poisoning (Wrong Type)**: `winnerVotes` sent as boolean `true` or string `"50"`.
7. **Array Bombing**: `candidates` array contains 26 or more items, or `candidates[0]` contains extra shadow key / base64 photo string.
8. **Invalid Math Integrity**: `totalEntered` does not equal `totalValid + totalInvalid`, or negative vote counts (`votes: -5`).
9. **Client Timestamp Forgery**: `createdAt` or `updatedAt` set to a hardcoded past/future Date instead of `serverTimestamp()`.
10. **Collection Scraping**: Any user (signed-in or anonymous) performs `list` / `getDocs(collection(db, 'liveSessions'))`.
11. **Terminal State Bypass**: Non-admin owner attempts to alter `totalValid` or flip `isLocked` back to `false` after `existing().isLocked == true`.
12. **Privilege Escalation**: Authenticated user attempts `setDoc(doc(db, 'admins', request.auth.uid), { uid: request.auth.uid, enabled: true })`.
