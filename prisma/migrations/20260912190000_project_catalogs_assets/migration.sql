CREATE TABLE "public"."ProjectTypeOption" (
    "code" TEXT NOT NULL,
    "labelEs" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "ProjectTypeOption_pkey" PRIMARY KEY ("code")
);

CREATE TABLE "public"."ProjectStatusOption" (
    "code" TEXT NOT NULL,
    "labelEs" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "ProjectStatusOption_pkey" PRIMARY KEY ("code")
);

CREATE TABLE "public"."ProjectAsset" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "storageKey" TEXT,
    "originalName" TEXT,
    "mimeType" TEXT,
    "size" INTEGER,
    "order" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "ProjectAsset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "public"."ProjectImageTemplate" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "labelEs" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "previewPath" TEXT,
    "metadata" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "ProjectImageTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProjectImageTemplate_code_key" ON "public"."ProjectImageTemplate"("code");

INSERT INTO "public"."ProjectTypeOption" ("code", "labelEs", "labelEn", "icon", "sortOrder") VALUES
('web', 'Web', 'Web', 'globe', 10),
('mobile', 'Móvil', 'Mobile', 'phone', 20),
('desktop', 'Escritorio', 'Desktop', 'desktop', 30),
('game', 'Juego', 'Game', 'gamepad', 40),
('cli', 'CLI', 'CLI', 'terminal', 50),
('other', 'Otro', 'Other', 'sparkles', 60)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "public"."ProjectStatusOption" ("code", "labelEs", "labelEn", "icon", "sortOrder") VALUES
('finished', 'Terminado', 'Finished', 'check', 10),
('inProgress', 'En progreso', 'In progress', 'rocket', 20),
('pending', 'Pendiente', 'Pending', 'clock', 30),
('discontinued', 'Descontinuado', 'Discontinued', 'x-circle', 40)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "public"."ProjectImageTemplate" ("code", "labelEs", "labelEn", "category", "metadata", "sortOrder") VALUES
('laptop', 'Laptop', 'Laptop', 'desktop', '{"screen":{"x":13,"y":11,"width":74,"height":54,"radius":1.5}}', 10),
('monitor', 'Monitor', 'Monitor', 'desktop', '{"screen":{"x":10,"y":8,"width":80,"height":55,"radius":1}}', 20),
('mobile', 'Móvil', 'Mobile', 'mobile', '{"screen":{"x":18,"y":8,"width":64,"height":82,"radius":5}}', 30),
('tablet', 'Tablet', 'Tablet', 'mobile', '{"screen":{"x":10,"y":8,"width":80,"height":82,"radius":3}}', 40),
('browser', 'Ventana web', 'Browser window', 'web', '{"screen":{"x":4,"y":12,"width":92,"height":82,"radius":1}}', 50)
ON CONFLICT ("code") DO NOTHING;

ALTER TABLE "public"."Project" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
ALTER TABLE "public"."Project" ALTER COLUMN "status" TYPE TEXT USING "status"::text;

ALTER TABLE "public"."Project" ADD CONSTRAINT "Project_type_fkey" FOREIGN KEY ("type") REFERENCES "public"."ProjectTypeOption"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "public"."Project" ADD CONSTRAINT "Project_status_fkey" FOREIGN KEY ("status") REFERENCES "public"."ProjectStatusOption"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "public"."ProjectAsset" ADD CONSTRAINT "ProjectAsset_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "ProjectAsset_projectId_kind_idx" ON "public"."ProjectAsset"("projectId", "kind");

INSERT INTO "public"."ProjectAsset" ("projectId", "kind", "path", "order", "metadata")
SELECT "id", 'logo', "logoPath", 0, '{"legacy":true}'::jsonb
FROM "public"."Project"
WHERE "logoPath" IS NOT NULL AND "logoPath" <> '';

INSERT INTO "public"."ProjectAsset" ("projectId", "kind", "path", "order", "metadata")
SELECT "id", 'banner', "bannerPath", 0, '{"legacy":true}'::jsonb
FROM "public"."Project"
WHERE "bannerPath" IS NOT NULL AND "bannerPath" <> '';
DROP TYPE IF EXISTS "ProjectType";
DROP TYPE IF EXISTS "ProjectStatus";


