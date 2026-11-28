import {mkdir, writeFile} from "node:fs/promises";
import path from "node:path";
import {minioClient} from "./client";

const bucket = process.env.MINIO_BUCKET_PROJECTS || "";
const publicUrl = (process.env.MINIO_PUBLIC_URL || "").replace(/\/$/, "");

export type ProjectImageUploadKind = "logo" | "banner" | "gallery";

export type ProjectImageUploadResult = {
    path: string;
    storageKey: string;
    mimeType: string;
    size: number;
    originalName: string;
};

function minioConfigured() {
    return Boolean(
        process.env.MINIO_ENDPOINT &&
        process.env.MINIO_ACCESS_KEY &&
        process.env.MINIO_SECRET_KEY &&
        process.env.MINIO_BUCKET_PROJECTS &&
        process.env.MINIO_PUBLIC_URL
    );
}

function toSlug(value: string) {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
}

function extensionFromMime(file: File) {
    if (file.type === "image/png") return ".png";
    if (file.type === "image/jpeg") return ".jpg";
    if (file.type === "image/svg+xml") return ".svg";
    return ".webp";
}

async function uploadLocal(file: File, key: string): Promise<ProjectImageUploadResult> {
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);
    const normalizedKey = key.replace(/\\/g, "/");
    const outputPath = path.join(process.cwd(), "public", normalizedKey);
    await mkdir(path.dirname(outputPath), {recursive: true});
    await writeFile(outputPath, fileBuffer);

    return {
        path: `/${normalizedKey}`,
        storageKey: normalizedKey,
        mimeType: file.type || "application/octet-stream",
        size: fileBuffer.length,
        originalName: file.name,
    };
}

async function uploadFile(file: File, key: string): Promise<ProjectImageUploadResult> {
    if (!minioConfigured()) return uploadLocal(file, `uploads/${key}`);

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);
    const size = fileBuffer.length;
    const mimeType = file.type || "image/webp";

    await minioClient.putObject(bucket, key, fileBuffer, size, {
        "Content-Type": mimeType,
    });

    return {
        path: `${publicUrl}/${bucket}/${key}`,
        storageKey: key,
        mimeType,
        size,
        originalName: file.name,
    };
}

export async function uploadProjectImageFromFile(
    file: File,
    projectName: string,
    type: ProjectImageUploadKind
): Promise<ProjectImageUploadResult> {
    const slug = toSlug(projectName || "project");
    const id = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
    return uploadFile(file, `projects/${slug}/${type}/${id}.webp`);
}

export async function uploadProjectImageTemplateFromFile(file: File, code: string): Promise<ProjectImageUploadResult> {
    const slug = toSlug(code || "template");
    const id = `${Date.now()}-${Math.random().toString(36).substring(2)}`;
    return uploadFile(file, `catalog/project-image-templates/${slug}/${id}${extensionFromMime(file)}`);
}

