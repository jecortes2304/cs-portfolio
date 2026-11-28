import {ProjectAssetMetadata, ProjectStatus, ProjectType} from "@/schemas/ProjectSchemas";

export type ParsedProjectFormData = {
    name?: string;
    type?: ProjectType;
    status?: ProjectStatus;
    descriptionEs?: string;
    descriptionEn?: string;
    repositoryUrl?: string;
    publishUrl?: string;
    visible?: boolean;
    techStack?: string[];
    logoFile?: File;
    bannerFile?: File;
    imageFiles: File[];
    logoMetadata?: ProjectAssetMetadata;
    bannerMetadata?: ProjectAssetMetadata;
    imageMetadata: ProjectAssetMetadata[];
};

function getString(formData: FormData, key: string) {
    const value = formData.get(key);
    return typeof value === "string" ? value : undefined;
}

function parseStringArray(value: string | undefined) {
    if (!value) return [];
    const parsed = JSON.parse(value) as string[];
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string" && item.trim().length > 0) : [];
}

function parseMetadata(value: string | undefined) {
    if (!value) return undefined;
    return JSON.parse(value) as ProjectAssetMetadata;
}

function parseMetadataArray(value: string | undefined) {
    if (!value) return [];
    const parsed = JSON.parse(value) as ProjectAssetMetadata[];
    return Array.isArray(parsed) ? parsed : [];
}

function getFile(formData: FormData, key: string) {
    const value = formData.get(key);
    return value instanceof File && value.size > 0 ? value : undefined;
}

export function parseProjectFormData(formData: FormData): ParsedProjectFormData {
    const imageFiles = formData.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);

    return {
        name: getString(formData, "name"),
        type: getString(formData, "type") as ProjectType | undefined,
        status: getString(formData, "status") as ProjectStatus | undefined,
        descriptionEs: getString(formData, "descriptionEs"),
        descriptionEn: getString(formData, "descriptionEn"),
        repositoryUrl: getString(formData, "repositoryUrl"),
        publishUrl: getString(formData, "publishUrl"),
        visible: getString(formData, "visible") === undefined ? undefined : getString(formData, "visible") === "true",
        techStack: parseStringArray(getString(formData, "techStack")),
        logoFile: getFile(formData, "logo"),
        bannerFile: getFile(formData, "banner"),
        imageFiles,
        logoMetadata: parseMetadata(getString(formData, "logoMetadata")),
        bannerMetadata: parseMetadata(getString(formData, "bannerMetadata")),
        imageMetadata: parseMetadataArray(getString(formData, "imagesMetadata")),
    };
}
