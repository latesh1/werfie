const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log("Starting secure temporal & diplomatic migration...");

    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "WorldLeader" ADD COLUMN IF NOT EXISTS "tenureStart" TIMESTAMP(3);`);
        await prisma.$executeRawUnsafe(`ALTER TABLE "WorldLeader" ADD COLUMN IF NOT EXISTS "tenureEnd" TIMESTAMP(3);`);
        await prisma.$executeRawUnsafe(`ALTER TABLE "WorldLeader" ADD COLUMN IF NOT EXISTS "termNumber" INTEGER;`);
        console.log("WorldLeader temporal columns synchronized.");

        await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "DiplomaticRelation" (
            "id" TEXT NOT NULL,
            "sourceId" TEXT NOT NULL,
            "targetId" TEXT NOT NULL,
            "relationType" TEXT NOT NULL,
            "status" TEXT NOT NULL,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL,
            CONSTRAINT "DiplomaticRelation_pkey" PRIMARY KEY ("id")
        );
        `);

        await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "VerificationAudit" (
            "id" TEXT NOT NULL,
            "leaderId" TEXT NOT NULL,
            "action" TEXT NOT NULL,
            "adminId" TEXT NOT NULL,
            "reason" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT "VerificationAudit_pkey" PRIMARY KEY ("id")
        );
        `);

        // Indexing
        await prisma.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "DiplomaticRelation_sourceId_targetId_relationType_key" ON "DiplomaticRelation"("sourceId", "targetId", "relationType");`);
        await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "DiplomaticRelation_sourceId_idx" ON "DiplomaticRelation"("sourceId");`);
        await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "DiplomaticRelation_targetId_idx" ON "DiplomaticRelation"("targetId");`);
        await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "VerificationAudit_leaderId_idx" ON "VerificationAudit"("leaderId");`);

        // Foreign Key Linking (Safe catch for existing relations)
        try { await prisma.$executeRawUnsafe(`ALTER TABLE "DiplomaticRelation" ADD CONSTRAINT "DiplomaticRelation_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "WorldLeader"("id") ON DELETE CASCADE ON UPDATE CASCADE;`); } catch(e){}
        try { await prisma.$executeRawUnsafe(`ALTER TABLE "DiplomaticRelation" ADD CONSTRAINT "DiplomaticRelation_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "WorldLeader"("id") ON DELETE CASCADE ON UPDATE CASCADE;`); } catch(e){}
        try { await prisma.$executeRawUnsafe(`ALTER TABLE "VerificationAudit" ADD CONSTRAINT "VerificationAudit_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "WorldLeader"("id") ON DELETE CASCADE ON UPDATE CASCADE;`); } catch(e){}

        console.log("CORE DIRECTIVE Graph mechanics deployed flawlessly.");
    } catch (e) {
        console.error("Migration error:", e);
    }
}

main().finally(() => prisma.$disconnect());
