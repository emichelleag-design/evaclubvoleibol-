# Security Specification

## Data Invariants
- A club must have an ownerId matching the creator's UID.
- A UserProfile must have a clubId representing a valid club.
- An Athlete must belong to a club where the requesting user is a coach.
- A TestResult must belong to a club where the requesting user is a coach.
- Timestamps must be validated using `request.time`.

## The Dirty Dozen Payloads
1. Create a club with someone else as ownerId.
2. Update a club's ownerId.
3. Create a UserProfile for another user.
4. Update a UserProfile's role to 'admin'.
5. Create an Athlete for a club you don't belong to.
6. Create an Athlete with a future createdAt timestamp.
7. Update an Athlete's clubId (moving them to another club illegally).
8. Read another club's athletes.
9. Create a TestResult for an athlete that doesn't exist.
10. Create a TestResult for another club's athlete.
11. Update a TestResult's value after it's been recorded (if we want to lock it).
12. Delete another club's record.
