import {requireAuth} from "@/lib/auth/sessionUtils";
import {ProjectRepository} from "@/lib/prisma/project.repository";
import {parseProjectFormData} from "@/lib/projects/projectFormData";
import {Prisma} from "@prisma/client";
import {NextRequest, NextResponse} from "next/server";

const projectRepository = new ProjectRepository();

function toJsonValue(value: object | undefined) {
    return value ? JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue : undefined;
}

export async function GET(req: NextRequest) {
    try {
        const {searchParams} = new URL(req.url);
        const userId = searchParams.get("userId");
        const visible = searchParams.get("visible");
        const filters: {userId?: number; visible?: boolean} = {};

        if (userId) filters.userId = Number(userId);
        if (visible !== null) filters.visible = visible === "true";

        const projects =
            Object.keys(filters).length > 0
                ? await projectRepository.findByFilters(filters)
                : await projectRepository.findAll();

        return NextResponse.json({
            success: true,
            message: "Projects fetched successfully",
            projects,
        });
    } catch {
        return NextResponse.json({
            success: false,
            message: "Error al obtener proyectos",
            projects: [],
        }, {status: 500});
    }
}

export async function POST(req: NextRequest) {
    const {response} = await requireAuth();
    if (response) return response;

    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
        return NextResponse.json({
            success: false,
            message: "Content-Type must be multipart/form-data",
        }, {status: 400});
    }

    try {
        const {uploadProjectImageFromFile} = await import("@/lib/minio/projectStorage");
        const parsed = parseProjectFormData(await req.formData());

        if (!parsed.name || !parsed.type || !parsed.status || !parsed.descriptionEs || !parsed.descriptionEn || !parsed.techStack) {
            return NextResponse.json({
                success: false,
                message: "Faltan campos requeridos: name, type, status, descriptions, techStack",
            }, {status: 400});
        }

        const logoUpload = parsed.logoFile ? await uploadProjectImageFromFile(parsed.logoFile, parsed.name, "logo") : undefined;
        const bannerUpload = parsed.bannerFile ? await uploadProjectImageFromFile(parsed.bannerFile, parsed.name, "banner") : undefined;

        let project = await projectRepository.create({
            userId: 1,
            name: parsed.name,
            type: parsed.type,
            status: parsed.status,
            descriptionEs: parsed.descriptionEs,
            descriptionEn: parsed.descriptionEn,
            techStack: parsed.techStack,
            bannerPath: bannerUpload?.path ?? "",
            logoPath: logoUpload?.path ?? "",
            imagesPath: "",
            repositoryUrl: parsed.repositoryUrl ?? "",
            publishUrl: parsed.publishUrl ?? "",
            visible: parsed.visible ?? true,
        });

        if (logoUpload) {
            await projectRepository.createAsset({
                projectId: project.id,
                kind: "logo",
                path: logoUpload.path,
                storageKey: logoUpload.storageKey,
                originalName: logoUpload.originalName,
                mimeType: logoUpload.mimeType,
                size: logoUpload.size,
                metadata: toJsonValue(parsed.logoMetadata),
            });
        }

        if (bannerUpload) {
            await projectRepository.createAsset({
                projectId: project.id,
                kind: "banner",
                path: bannerUpload.path,
                storageKey: bannerUpload.storageKey,
                originalName: bannerUpload.originalName,
                mimeType: bannerUpload.mimeType,
                size: bannerUpload.size,
                metadata: toJsonValue(parsed.bannerMetadata),
            });
        }

        const galleryPaths: string[] = [];
        for (const [index, file] of parsed.imageFiles.entries()) {
            const upload = await uploadProjectImageFromFile(file, parsed.name, "gallery");
            galleryPaths.push(upload.path);
            await projectRepository.createAsset({
                projectId: project.id,
                kind: "gallery",
                path: upload.path,
                storageKey: upload.storageKey,
                originalName: upload.originalName,
                mimeType: upload.mimeType,
                size: upload.size,
                order: index,
                metadata: toJsonValue(parsed.imageMetadata[index]),
            });
        }

        if (galleryPaths.length > 0) {
            project = await projectRepository.update(project.id, {imagesPath: JSON.stringify(galleryPaths)}) ?? project;
        } else {
            project = await projectRepository.findById(project.id) ?? project;
        }

        return NextResponse.json({
            success: true,
            message: "Project created successfully",
            project,
        }, {status: 201});
    } catch (error) {
        const message = error instanceof Error ? error.message : "Error al crear proyecto";
        return NextResponse.json({
            success: false,
            message,
        }, {status: 500});
    }
}
