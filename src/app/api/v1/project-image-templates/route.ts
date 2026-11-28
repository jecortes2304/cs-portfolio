import {requireAuth} from "@/lib/auth/sessionUtils";
import {uploadProjectImageTemplateFromFile} from "@/lib/minio/projectStorage";
import prisma from "@/lib/prisma";
import {ProjectImageTemplateMetadata} from "@/schemas/ProjectSchemas";
import {Prisma} from "@prisma/client";
import {NextRequest, NextResponse} from "next/server";

function activeWhere(req: NextRequest) {
    return req.nextUrl.searchParams.get("all") === "true" ? {deleted: false} : {active: true, deleted: false};
}

function parseMetadata(value: FormDataEntryValue | null): ProjectImageTemplateMetadata | null {
    if (typeof value !== "string" || !value.trim()) return null;
    const parsed = JSON.parse(value) as ProjectImageTemplateMetadata;
    if (!parsed.screen) return null;
    return parsed;
}

function toJsonValue(value: ProjectImageTemplateMetadata | null) {
    return value ? JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue : undefined;
}

export async function GET(req: NextRequest) {
    const {response} = await requireAuth();
    if (response) return response;

    const templates = await prisma.projectImageTemplate.findMany({
        where: activeWhere(req),
        orderBy: [{sortOrder: "asc"}, {labelEs: "asc"}],
    });

    return NextResponse.json({success: true, message: "Project image templates fetched successfully", templates});
}

export async function POST(req: NextRequest) {
    const {response} = await requireAuth();
    if (response) return response;

    try {
        const formData = await req.formData();
        const code = String(formData.get("code") ?? "").trim();
        const labelEs = String(formData.get("labelEs") ?? "").trim();
        const labelEn = String(formData.get("labelEn") ?? "").trim();
        const category = String(formData.get("category") ?? "").trim();
        const sortOrder = Number(formData.get("sortOrder") ?? 0);
        const active = String(formData.get("active") ?? "true") === "true";
        const metadata = parseMetadata(formData.get("metadata"));
        const fileEntry = formData.get("templateImage");

        if (!code || !labelEs || !labelEn || !category || !metadata) {
            return NextResponse.json({success: false, message: "Código, etiquetas, categoría y área de pantalla son obligatorios"}, {status: 400});
        }

        const upload = fileEntry instanceof File && fileEntry.size > 0 ? await uploadProjectImageTemplateFromFile(fileEntry, code) : null;
        const template = await prisma.projectImageTemplate.create({
            data: {
                code,
                labelEs,
                labelEn,
                category,
                previewPath: upload?.path,
                metadata: toJsonValue(metadata),
                sortOrder,
                active,
            },
        });

        return NextResponse.json({success: true, message: "Project image template created successfully", template}, {status: 201});
    } catch {
        return NextResponse.json({success: false, message: "No se pudo guardar la plantilla de imagen"}, {status: 500});
    }
}
