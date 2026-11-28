import {GenericResponse} from "@/schemas/GenericSchemas";

export type ProjectType = string;
export type ProjectStatus = string;
export type ProjectAssetKind = "logo" | "banner" | "gallery";

export interface ProjectCatalogOption {
    code: string;
    labelEs: string;
    labelEn: string;
    icon: string | null;
    sortOrder: number;
    active: boolean;
}

export interface ProjectTemplateScreenArea {
    x: number;
    y: number;
    width: number;
    height: number;
    radius?: number;
}

export interface ProjectImageTemplateMetadata {
    screen: ProjectTemplateScreenArea;
    image?: {
        zoom: number;
        offsetX: number;
        offsetY: number;
    };
}

export interface ProjectAssetMetadata {
    shape?: string;
    templateCode?: string;
    zoom?: number;
    offsetX?: number;
    offsetY?: number;
    crop?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

export interface ProjectAssetSchema {
    id: number;
    projectId: number;
    kind: ProjectAssetKind;
    path: string;
    storageKey: string | null;
    originalName: string | null;
    mimeType: string | null;
    size: number | null;
    order: number;
    metadata: ProjectAssetMetadata | null;
}

export interface ProjectImageTemplateSchema {
    id: number;
    code: string;
    labelEs: string;
    labelEn: string;
    category: string;
    previewPath: string | null;
    metadata: ProjectImageTemplateMetadata | null;
    sortOrder: number;
    active: boolean;
}

export interface ProjectSchema {
    id: number;
    userId: number;
    name: string;
    type: ProjectType;
    bannerPath: string;
    logoPath: string;
    imagesPath: string;
    repositoryUrl: string;
    publishUrl: string;
    status: ProjectStatus;
    techStack: string[];
    descriptionEs: string;
    descriptionEn: string;
    visible: boolean;
    assets?: ProjectAssetSchema[];
}

export interface ProjectCreateSchema {
    userId: number;
    name: string;
    type: ProjectType;
    bannerPath?: string;
    logoPath?: string;
    imagesPath?: string;
    repositoryUrl?: string;
    publishUrl?: string;
    status: ProjectStatus;
    techStack: string[];
    descriptionEs: string;
    descriptionEn: string;
    visible?: boolean;
    assets?: ProjectAssetSchema[];
}

export interface ProjectUpdateSchema {
    name?: string;
    type?: ProjectType;
    bannerPath?: string | null;
    logoPath?: string | null;
    imagesPath?: string | null;
    repositoryUrl?: string | null;
    publishUrl?: string | null;
    status?: ProjectStatus;
    techStack?: string[];
    descriptionEs?: string;
    descriptionEn?: string;
    visible?: boolean;
    deleted?: boolean;
    assets?: ProjectAssetSchema[];
}

export interface ProjectCatalogResponse extends GenericResponse {
    options: ProjectCatalogOption[];
}

export interface ProjectTemplateResponse extends GenericResponse {
    templates: ProjectImageTemplateSchema[];
}

export interface ProjectGetAll extends GenericResponse {
    projects: ProjectSchema[];
}

export interface ProjectGetOne extends GenericResponse {
    project: ProjectSchema | null;
}


