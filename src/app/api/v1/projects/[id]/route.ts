import {requireAuth} from "@/lib/auth/sessionUtils";
import {ProjectRepository} from "@/lib/prisma/project.repository";
import {parseProjectFormData} from "@/lib/projects/projectFormData";
import {ProjectUpdateSchema} from "@/schemas/ProjectSchemas";
import {Prisma} from "@prisma/client";
import {NextRequest, NextResponse} from "next/server";

const projectRepository = new ProjectRepository();

function toJsonValue(value: object | undefined) {
    return value ? JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue : undefined;
}

function parseRouteId(value: string) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
    try {
        const {id: routeId} = await context.params;
        const id = parseRouteId(routeId);
        if (!id) {
            return NextResponse.json({success: false, message: "El ID de proyecto no es válido", project: null}, {status: 400});
        }

        const project = await projectRepository.findById(id);
        if (!project) {
            return NextResponse.json({success: false, message: "Proyecto no encontrado", project: null}, {status: 404});
        }

        return NextResponse.json({success: true, message: "Project fetched successfully", project});
    } catch {
        return NextResponse.json({success: false, message: "Error interno del servidor", project: null}, {status: 500});
    }
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const {response} = await requireAuth();
    if (response) return response;

    try {
        const {id: routeId} = await context.params;
        const id = parseRouteId(routeId);
        if (!id) {
            return NextResponse.json({success: false, message: "El ID de proyecto no es válido"}, {status: 400});
        }

        const existing = await projectRepository.findById(id);
        if (!existing) {
            return NextResponse.json({success: false, message: "Proyecto no encontrado"}, {status: 404});
        }

        const contentType = req.headers.get("content-type") || "";
        if (!contentType.includes("multipart/form-data")) {
            const body = await req.json() as ProjectUpdateSchema;
            const updated = await projectRepository.update(id, body);
            return NextResponse.json({success: true, message: "Project updated successfully", project: updated});
        }

        const {uploadProjectImageFromFile} = await import("@/lib/minio/projectStorage");
        const parsed = parseProjectFormData(await req.formData());
        const update: ProjectUpdateSchema = {
            name: parsed.name,
            type: parsed.type,
            status: parsed.status,
            descriptionEs: parsed.descriptionEs,
            descriptionEn: parsed.descriptionEn,
            repositoryUrl: parsed.repositoryUrl,
            publishUrl: parsed.publishUrl,
            visible: parsed.visible,
            techStack: parsed.techStack,
        };
        const uploadName = parsed.name ?? existing.name;

        if (parsed.logoFile) {
            const upload = await uploadProjectImageFromFile(parsed.logoFile, uploadName, "logo");
            update.logoPath = upload.path;
            await projectRepository.createAsset({
                projectId: id,
                kind: "logo",
                path: upload.path,
                storageKey: upload.storageKey,
                originalName: upload.originalName,
                mimeType: upload.mimeType,
                size: upload.size,
                metadata: toJsonValue(parsed.logoMetadata),
            });
        }

        if (parsed.bannerFile) {
            const upload = await uploadProjectImageFromFile(parsed.bannerFile, uploadName, "banner");
            update.bannerPath = upload.path;
            await projectRepository.createAsset({
                projectId: id,
                kind: "banner",
                path: upload.path,
                storageKey: upload.storageKey,
                originalName: upload.originalName,
                mimeType: upload.mimeType,
                size: upload.size,
                metadata: toJsonValue(parsed.bannerMetadata),
            });
        }

        const newGalleryPaths: string[] = [];
        const existingGalleryCount = existing.assets?.filter((asset) => asset.kind === "gallery").length ?? 0;
        for (const [index, file] of parsed.imageFiles.entries()) {
            const upload = await uploadProjectImageFromFile(file, uploadName, "gallery");
            newGalleryPaths.push(upload.path);
            await projectRepository.createAsset({
                projectId: id,
                kind: "gallery",
                path: upload.path,
                storageKey: upload.storageKey,
                originalName: upload.originalName,
                mimeType: upload.mimeType,
                size: upload.size,
                order: existingGalleryCount + index,
                metadata: toJsonValue(parsed.imageMetadata[index]),
            });
        }

        if (newGalleryPaths.length > 0) {
            const previousPaths = existing.assets?.filter((asset) => asset.kind === "gallery").map((asset) => asset.path) ?? [];
            update.imagesPath = JSON.stringify([...previousPaths, ...newGalleryPaths]);
        }

        const updated = await projectRepository.update(id, update);
        return NextResponse.json({success: true, message: "Project updated successfully", project: updated});
    } catch (error) {
        const message = error instanceof Error ? error.message : "Error al actualizar proyecto";
        return NextResponse.json({success: false, message}, {status: 500});
    }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const {response} = await requireAuth();
    if (response) return response;

    try {
        const {id: routeId} = await context.params;
        const id = parseRouteId(routeId);
        if (!id) {
            return NextResponse.json({success: false, message: "El ID de proyecto no es válido"}, {status: 400});
        }

        const ok = await projectRepository.deleteById(id);
        if (!ok) {
            return NextResponse.json({success: false, message: "Proyecto no encontrado"}, {status: 404});
        }

        return NextResponse.json({success: true, message: "Project deleted successfully"});
    } catch {
        return NextResponse.json({success: false, message: "Error al eliminar proyecto"}, {status: 500});
    }
}
