-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN     "deviceId" TEXT,
ADD COLUMN     "flags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE INDEX "Attendance_deviceId_capturedAt_idx" ON "Attendance"("deviceId", "capturedAt");
