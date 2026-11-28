import {Prisma, Project, ProjectAsset} from "@prisma/client";
import {CrudRepositoryComplete} from "@/lib/prisma/CrudRepository";
import {
    ProjectAssetKind,
    ProjectAssetMetadata,
    ProjectAssetSchema,
    ProjectCreateSchema,
    ProjectSchema,
    ProjectStatus,
    ProjectType,
    ProjectUpdateSchema
} from "@/schemas/ProjectSchemas";
import prisma from "@/lib/prisma";

type ProjectWithAssets = Project & {
    assets?: ProjectAsset[];
};

type CreateProjectAssetInput = {
    projectId: number;
    kind: ProjectAssetKind;
    path: string;
    storageKey?: string;
    originalName?: string;
    mimeType?: string;
    size?: number;
    order?: number;
    metadata?: Prisma.InputJsonValue;
};

export class ProjectRepository extends CrudRepositoryComplete<
    ProjectCreateSchema | ProjectUpdateSchema,
    ProjectSchema,
    number
> {
    async create(data: ProjectCreateSchema): Promise<ProjectSchema> {
        const created = await prisma.project.create({
            data: {
                userId: data.userId,
                name: data.name,
                type: data.type,
                bannerPath: data.bannerPath,
                logoPath: data.logoPath,
                imagesPath: data.imagesPath,
                repositoryUrl: data.repositoryUrl,
                publishUrl: data.publishUrl,
                status: data.status,
                techStack: data.techStack,
                descriptionEs: data.descriptionEs,
                descriptionEn: data.descriptionEn,
                visible: data.visible ?? true,
            },
        });

        return this.mapToSchema(created);
    }

    async findById(id: number): Promise<ProjectSchema | null> {
        const project = await prisma.project.findFirst({
            where: { id, deleted: false },
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return project ? this.mapToSchema(project) : null;
    }

    async findAll(): Promise<ProjectSchema[]> {
        const projects = await prisma.project.findMany({
            where: { deleted: false },
            orderBy: { createdAt: "desc" },
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return projects.map((p) => this.mapToSchema(p));
    }

    async update(id: number, data: ProjectUpdateSchema): Promise<ProjectSchema | null> {
        const existing = await prisma.project.findFirst({
            where: { id, deleted: false },
        });

        if (!existing) return null;

        await prisma.project.update({
            where: { id },
            data: {
                name: data.name ?? existing.name,
                type: data.type ?? existing.type,
                bannerPath:
                    data.bannerPath !== undefined ? data.bannerPath : existing.bannerPath,
                logoPath:
                    data.logoPath !== undefined ? data.logoPath : existing.logoPath,
                imagesPath:
                    data.imagesPath !== undefined
                        ? data.imagesPath
                        : existing.imagesPath,
                repositoryUrl:
                    data.repositoryUrl !== undefined
                        ? data.repositoryUrl
                        : existing.repositoryUrl,
                publishUrl:
                    data.publishUrl !== undefined
                        ? data.publishUrl
                        : existing.publishUrl,
                status: data.status ?? existing.status,
                techStack: data.techStack ?? existing.techStack,
                descriptionEs: data.descriptionEs ?? existing.descriptionEs,
                descriptionEn: data.descriptionEn ?? existing.descriptionEn,
                visible: data.visible ?? existing.visible,
                deleted: data.deleted ?? existing.deleted,
            },
        });

        return this.findById(id);
    }

    async createAsset(data: CreateProjectAssetInput): Promise<ProjectAssetSchema> {
        const asset = await prisma.projectAsset.create({
            data: {
                projectId: data.projectId,
                kind: data.kind,
                path: data.path,
                storageKey: data.storageKey,
                originalName: data.originalName,
                mimeType: data.mimeType,
                size: data.size,
                order: data.order ?? 0,
                metadata: data.metadata,
            },
        });

        return this.mapAssetToSchema(asset);
    }

    async deleteById(id: number): Promise<boolean> {
        const existing = await prisma.project.findFirst({
            where: { id, deleted: false },
        });
        if (!existing) return false;

        await prisma.project.update({
            where: { id },
            data: { deleted: true },
        });

        return true;
    }

    async findAllPaginated(page: number, pageSize: number): Promise<ProjectSchema[]> {
        const skip = (page - 1) * pageSize;

        const projects = await prisma.project.findMany({
            where: { deleted: false },
            orderBy: { createdAt: "desc" },
            skip,
            take: pageSize,
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return projects.map((p) => this.mapToSchema(p));
    }

    async findByField<K extends keyof ProjectSchema>(
        field: K,
        value: ProjectSchema[K]
    ): Promise<ProjectSchema | null> {
        const project = await prisma.project.findFirst({
            where: this.buildWhere(field, value),
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return project ? this.mapToSchema(project) : null;
    }

    async findAllByField<K extends keyof ProjectSchema>(
        field: K,
        value: ProjectSchema[K]
    ): Promise<ProjectSchema[]> {
        const projects = await prisma.project.findMany({
            where: this.buildWhere(field, value),
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return projects.map((p) => this.mapToSchema(p));
    }

    async deleteAllByIds(ids: number[]): Promise<number> {
        const result = await prisma.project.updateMany({
            where: { id: { in: ids }, deleted: false },
            data: { deleted: true },
        });

        return result.count;
    }

    async count(): Promise<number> {
        return prisma.project.count({
            where: { deleted: false },
        });
    }

    async exists(id: number): Promise<boolean> {
        const project = await prisma.project.findFirst({
            where: { id, deleted: false },
            select: { id: true },
        });

        return !!project;
    }

    async findByFilters(filters: Partial<ProjectSchema>): Promise<ProjectSchema[]> {
        const projects = await prisma.project.findMany({
            where: this.buildFiltersWhere(filters),
            orderBy: { createdAt: "desc" },
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return projects.map((p) => this.mapToSchema(p));
    }

    async findAllPaginatedByField<K extends keyof ProjectSchema>(
        field: K,
        value: ProjectSchema[K],
        page: number,
        pageSize: number
    ): Promise<ProjectSchema[]> {
        const skip = (page - 1) * pageSize;

        const projects = await prisma.project.findMany({
            where: this.buildWhere(field, value),
            orderBy: { createdAt: "desc" },
            skip,
            take: pageSize,
            include: { assets: { where: { deleted: false }, orderBy: { order: "asc" } } },
        });

        return projects.map((p) => this.mapToSchema(p));
    }

    private buildWhere<K extends keyof ProjectSchema>(field: K, value: ProjectSchema[K]): Prisma.ProjectWhereInput {
        const where: Prisma.ProjectWhereInput = {deleted: false};
        this.applyFilter(where, field, value);
        return where;
    }

    private buildFiltersWhere(filters: Partial<ProjectSchema>): Prisma.ProjectWhereInput {
        const where: Prisma.ProjectWhereInput = {deleted: false};
        const entries = Object.entries(filters) as [keyof ProjectSchema, ProjectSchema[keyof ProjectSchema]][];

        for (const [field, value] of entries) {
            this.applyFilter(where, field, value);
        }

        return where;
    }

    private applyFilter(where: Prisma.ProjectWhereInput, field: keyof ProjectSchema, value: ProjectSchema[keyof ProjectSchema] | undefined): void {
        if (value === undefined) return;

        if (field === "id" && typeof value === "number") where.id = value;
        if (field === "userId" && typeof value === "number") where.userId = value;
        if (field === "name" && typeof value === "string") where.name = value;
        if (field === "type" && typeof value === "string") where.type = value;
        if (field === "bannerPath" && typeof value === "string") where.bannerPath = value;
        if (field === "logoPath" && typeof value === "string") where.logoPath = value;
        if (field === "imagesPath" && typeof value === "string") where.imagesPath = value;
        if (field === "repositoryUrl" && typeof value === "string") where.repositoryUrl = value;
        if (field === "publishUrl" && typeof value === "string") where.publishUrl = value;
        if (field === "status" && typeof value === "string") where.status = value;
        if (field === "descriptionEs" && typeof value === "string") where.descriptionEs = value;
        if (field === "descriptionEn" && typeof value === "string") where.descriptionEn = value;
        if (field === "visible" && typeof value === "boolean") where.visible = value;
        if (field === "techStack" && Array.isArray(value) && value.every((item): item is string => typeof item === "string")) where.techStack = {equals: value};
    }

    private mapToSchema(project: ProjectWithAssets): ProjectSchema {
        return {
            id: project.id,
            userId: project.userId,
            name: project.name,
            type: project.type as ProjectType,
            bannerPath: project.bannerPath ?? "",
            logoPath: project.logoPath ?? "",
            imagesPath: project.imagesPath ?? "",
            repositoryUrl: project.repositoryUrl ?? "",
            publishUrl: project.publishUrl ?? "",
            status: project.status as ProjectStatus,
            techStack: project.techStack,
            descriptionEs: project.descriptionEs,
            descriptionEn: project.descriptionEn,
            visible: project.visible,
            assets: project.assets?.map((asset) => this.mapAssetToSchema(asset)) ?? [],
        };
    }

    private mapAssetToSchema(asset: ProjectAsset): ProjectAssetSchema {
        return {
            id: asset.id,
            projectId: asset.projectId,
            kind: asset.kind as ProjectAssetKind,
            path: asset.path,
            storageKey: asset.storageKey ?? "",
            originalName: asset.originalName ?? "",
            mimeType: asset.mimeType ?? "",
            size: asset.size ?? 0,
            order: asset.order,
            metadata: asset.metadata as ProjectAssetMetadata | null,
        };
    }
}




