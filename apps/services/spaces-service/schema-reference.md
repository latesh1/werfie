// Spaces Service Prisma Schema
// This extends the main schema with audio-spaces specific models
// Add these models to your main apps/services/content/prisma/schema.prisma

// model AudioSpace {
//   id              String   @id @default(uuid())
//   title           String
//   description     String?  @db.Text
//   hostId          String
//   status          String   @default("active") // active, scheduled, ended
//   isPrivate       Boolean  @default(false)
//   livekitRoomName String   @unique
//   topics          String[]
//   scheduledAt     DateTime?
//   startedAt       DateTime?
//   endedAt         DateTime?
//   createdAt       DateTime @default(now())
//   updatedAt       DateTime @updatedAt
//   host            User     @relation("SpaceHost", fields: [hostId], references: [id])
//   participants    SpaceParticipant[]
//   blocks          SpaceBlock[]
//   handRaises      SpaceHandRaise[]
//
//   @@index([status])
//   @@index([hostId])
// }
//
// model SpaceParticipant {
//   id        String    @id @default(uuid())
//   spaceId   String
//   userId    String
//   role      String    @default("listener")  // host, speaker, listener
//   joinedAt  DateTime  @default(now())
//   leftAt    DateTime?
//   space     AudioSpace @relation(fields: [spaceId], references: [id])
//   user      User       @relation("SpaceParticipants", fields: [userId], references: [id])
//
//   @@unique([spaceId, userId])
//   @@index([spaceId])
// }
//
// model SpaceBlock {
//   id        String   @id @default(uuid())
//   spaceId   String
//   userId    String
//   createdAt DateTime @default(now())
//   space     AudioSpace @relation(fields: [spaceId], references: [id])
//   user      User     @relation("SpaceBlocks", fields: [userId], references: [id])
//
//   @@unique([spaceId, userId])
// }
//
// model SpaceHandRaise {
//   id        String   @id @default(uuid())
//   spaceId   String
//   userId    String
//   raisedAt  DateTime @default(now())
//   space     AudioSpace @relation(fields: [spaceId], references: [id])
//   user      User       @relation("SpaceHandRaises", fields: [userId], references: [id])
//
//   @@unique([spaceId, userId])
// }
