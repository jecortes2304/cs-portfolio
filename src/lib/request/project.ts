import {
    ProjectCatalogOption,
    ProjectGetAll,
    ProjectGetOne,
    ProjectImageTemplateSchema,
    ProjectSchema
} from "@/schemas/ProjectSchemas";
import ProjectsData from '@/data/Projects';
import projectImages from '@/data/projectImages.json';

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_DOMAIN || "";
const CONTEXT_PATH_URL = `${BASE_URL}/api/v1/projects`;
const PROJECT_TYPES_URL = `${BASE_URL}/api/v1/project-types`;
const PROJECT_STATUSES_URL = `${BASE_URL}/api/v1/project-statuses`;
const PROJECT_TEMPLATES_URL = `${BASE_URL}/api/v1/project-image-templates`;
const UNSPLASH_SEARCH_URL = `${BASE_URL}/api/v1/unsplash/search`;

export async function getProjectById(id: number): Promise<ProjectGetOne> {
    const project = ProjectsData.find(project => project.id === id);
    return {
        project: project ? project : null,
        statusCode: project ? 200 : 404,
        statusMessage: project ? "Project fetched successfully" : "Project not found"
    };
}

export function getAllProjects(): ProjectGetAll {
    return {
        projects: ProjectsData,
        statusCode: 200,
        statusMessage: "Projects fetched successfully"
    };
}

type ProjectImagesType = {
    [key: string]: string[]
};

export async function getProjectImages(projectName: string): Promise<string[]> {
    return (projectImages as ProjectImagesType)[projectName.toLowerCase()] || [];
}



export interface FetchError extends Error {
    info?: string;
    status?: string;
}



async function parseJsonSafe(res: Response) {
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        const text = await res.text();
        throw new Error(`Respuesta no JSON desde ${res.url}: ${text.slice(0, 200)}`);
    }
    return res.json();
}

export async function fetchProjectsAdmin(): Promise<ProjectSchema[]> {

    const res = await fetch(`${CONTEXT_PATH_URL}`, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
    });
    const data = await parseJsonSafe(res);

    const results = data.projects;

    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching projects");
    return results as ProjectSchema[];
}

export async function fetchProjectTypesAdmin(): Promise<ProjectCatalogOption[]> {
    const res = await fetch(PROJECT_TYPES_URL, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching project types");
    return data.options as ProjectCatalogOption[];
}

export async function fetchProjectStatusesAdmin(): Promise<ProjectCatalogOption[]> {
    const res = await fetch(PROJECT_STATUSES_URL, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching project statuses");
    return data.options as ProjectCatalogOption[];
}

export async function fetchProjectImageTemplatesAdmin(): Promise<ProjectImageTemplateSchema[]> {
    const res = await fetch(PROJECT_TEMPLATES_URL, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching project image templates");
    return data.templates as ProjectImageTemplateSchema[];
}

export type UnsplashPhoto = {
    id: string;
    description: string;
    smallUrl: string;
    regularUrl: string;
    authorName: string;
};

export async function searchUnsplashAdmin(query: string): Promise<{configured: boolean; photos: UnsplashPhoto[]}> {
    const res = await fetch(`${UNSPLASH_SEARCH_URL}?query=${encodeURIComponent(query)}`, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching Unsplash photos");
    return {
        configured: Boolean(data.configured),
        photos: data.photos as UnsplashPhoto[],
    };
}

export async function createProjectAdmin(form: FormData): Promise<ProjectSchema> {
    const res = await fetch(`${CONTEXT_PATH_URL}`, {
        method: "POST",
        body: form,
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error creating project");
    return data.project as ProjectSchema;
}

export async function updateProjectAdmin(id: number | string, form: FormData): Promise<ProjectSchema> {
    const res = await fetch(`${CONTEXT_PATH_URL}/${id}`, {
        method: "PUT",
        body: form,
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error updating project");
    return data.project as ProjectSchema;
}

export async function deleteProjectAdmin(id: number | string): Promise<boolean> {
    const res = await fetch(`${CONTEXT_PATH_URL}/${id}`, {
        method: "DELETE",
        credentials: "include",
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error deleting project");
    return true;
}

export type CatalogOptionPayload = {
    code: string;
    labelEs: string;
    labelEn: string;
    icon: string;
    sortOrder: number;
    active: boolean;
};

export type TemplatePayload = {
    code: string;
    labelEs: string;
    labelEn: string;
    category: string;
    sortOrder: number;
    active: boolean;
    metadata: ProjectImageTemplateSchema["metadata"];
    file?: File | null;
};

export async function fetchProjectTypesCatalog(): Promise<ProjectCatalogOption[]> {
    const res = await fetch(`${PROJECT_TYPES_URL}?all=true`, {method: "GET", cache: "no-store", credentials: "include"});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching project types");
    return data.options as ProjectCatalogOption[];
}

export async function fetchProjectStatusesCatalog(): Promise<ProjectCatalogOption[]> {
    const res = await fetch(`${PROJECT_STATUSES_URL}?all=true`, {method: "GET", cache: "no-store", credentials: "include"});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching project statuses");
    return data.options as ProjectCatalogOption[];
}

export async function fetchProjectImageTemplatesCatalog(): Promise<ProjectImageTemplateSchema[]> {
    const res = await fetch(`${PROJECT_TEMPLATES_URL}?all=true`, {method: "GET", cache: "no-store", credentials: "include"});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error fetching templates");
    return data.templates as ProjectImageTemplateSchema[];
}

async function sendJsonCatalogOption(url: string, method: "POST" | "PUT", payload: CatalogOptionPayload): Promise<ProjectCatalogOption> {
    const res = await fetch(url, {
        method,
        credentials: "include",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error saving catalog option");
    return data.option as ProjectCatalogOption;
}

export function createProjectTypeOption(payload: CatalogOptionPayload) {
    return sendJsonCatalogOption(PROJECT_TYPES_URL, "POST", payload);
}

export function updateProjectTypeOption(code: string, payload: CatalogOptionPayload) {
    return sendJsonCatalogOption(`${PROJECT_TYPES_URL}/${encodeURIComponent(code)}`, "PUT", payload);
}

export async function deleteProjectTypeOption(code: string): Promise<void> {
    const res = await fetch(`${PROJECT_TYPES_URL}/${encodeURIComponent(code)}`, {method: "DELETE", credentials: "include"});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error deleting project type");
}

export function createProjectStatusOption(payload: CatalogOptionPayload) {
    return sendJsonCatalogOption(PROJECT_STATUSES_URL, "POST", payload);
}

export function updateProjectStatusOption(code: string, payload: CatalogOptionPayload) {
    return sendJsonCatalogOption(`${PROJECT_STATUSES_URL}/${encodeURIComponent(code)}`, "PUT", payload);
}

export async function deleteProjectStatusOption(code: string): Promise<void> {
    const res = await fetch(`${PROJECT_STATUSES_URL}/${encodeURIComponent(code)}`, {method: "DELETE", credentials: "include"});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error deleting project status");
}

function templateFormData(payload: TemplatePayload) {
    const formData = new FormData();
    formData.append("code", payload.code);
    formData.append("labelEs", payload.labelEs);
    formData.append("labelEn", payload.labelEn);
    formData.append("category", payload.category);
    formData.append("sortOrder", String(payload.sortOrder));
    formData.append("active", String(payload.active));
    formData.append("metadata", JSON.stringify(payload.metadata));
    if (payload.file) formData.append("templateImage", payload.file);
    return formData;
}

export async function createProjectImageTemplate(payload: TemplatePayload): Promise<ProjectImageTemplateSchema> {
    const res = await fetch(PROJECT_TEMPLATES_URL, {method: "POST", credentials: "include", body: templateFormData(payload)});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error creating template");
    return data.template as ProjectImageTemplateSchema;
}

export async function updateProjectImageTemplate(id: number, payload: TemplatePayload): Promise<ProjectImageTemplateSchema> {
    const res = await fetch(`${PROJECT_TEMPLATES_URL}/${id}`, {method: "PUT", credentials: "include", body: templateFormData(payload)});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error updating template");
    return data.template as ProjectImageTemplateSchema;
}

export async function deleteProjectImageTemplate(id: number): Promise<void> {
    const res = await fetch(`${PROJECT_TEMPLATES_URL}/${id}`, {method: "DELETE", credentials: "include"});
    const data = await parseJsonSafe(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Error deleting template");
}
