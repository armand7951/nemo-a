-- CreateTable
CREATE TABLE "Dialogue" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "clientId" TEXT,
    "channel" TEXT NOT NULL DEFAULT 'web',
    "externalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Dialogue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DialogueMessage" (
    "id" TEXT NOT NULL,
    "dialogueId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "channel" TEXT,
    "ruleTriggered" INTEGER,
    "ruleName" TEXT,
    "escalated" BOOLEAN NOT NULL DEFAULT false,
    "fromArmand" BOOLEAN NOT NULL DEFAULT false,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DialogueMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Decision" (
    "id" TEXT NOT NULL,
    "escId" TEXT NOT NULL,
    "dialogueId" TEXT NOT NULL,
    "ruleTriggered" INTEGER NOT NULL,
    "ruleName" TEXT NOT NULL,
    "clientMessage" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "decision" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Dialogue_token_key" ON "Dialogue"("token");

-- CreateIndex
CREATE INDEX "Dialogue_clientId_idx" ON "Dialogue"("clientId");

-- CreateIndex
CREATE INDEX "Dialogue_channel_idx" ON "Dialogue"("channel");

-- CreateIndex
CREATE INDEX "DialogueMessage_dialogueId_ts_idx" ON "DialogueMessage"("dialogueId", "ts");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_escId_key" ON "Decision"("escId");

-- CreateIndex
CREATE INDEX "Decision_dialogueId_idx" ON "Decision"("dialogueId");

-- CreateIndex
CREATE INDEX "Decision_status_idx" ON "Decision"("status");

-- AddForeignKey
ALTER TABLE "Dialogue" ADD CONSTRAINT "Dialogue_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DialogueMessage" ADD CONSTRAINT "DialogueMessage_dialogueId_fkey" FOREIGN KEY ("dialogueId") REFERENCES "Dialogue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_dialogueId_fkey" FOREIGN KEY ("dialogueId") REFERENCES "Dialogue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
