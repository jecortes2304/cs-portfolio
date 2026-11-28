"use client";

import {ProjectFormModal} from "@/components/admin/projects/ProjectFormModal";
import {ProjectsTable} from "@/components/admin/projects/ProjectsTable";
import {ProjectsToolbar} from "@/components/admin/projects/ProjectsToolbar";
import {
    createProjectAdmin,
    deleteProjectAdmin,
    fetchProjectsAdmin,
    fetchProjectStatusesAdmin,
    fetchProjectTypesAdmin,
    updateProjectAdmin
} from "@/lib/request/project";
import {ProjectCatalogOption, ProjectSchema} from "@/schemas/ProjectSchemas";
import {useLocale, useTranslations} from "next-intl";
import {useEffect, useMemo, useState} from "react";

type SortKey = "name" | "type" | "status" | "id";
type SortOrder = "asc" | "desc";

export default function ProjectsPage() {
    const t = useTranslations("AdminPanel.ProjectsPage");
    const locale = useLocale();

    const [rows, setRows] = useState<ProjectSchema[]>([]);
    const [typeOptions, setTypeOptions] = useState<ProjectCatalogOption[]>([]);
    const [statusOptions, setStatusOptions] = useState<ProjectCatalogOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [sortKey, setSortKey] = useState<SortKey>("id");
    const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [viewStackFor, setViewStackFor] = useState<ProjectSchema | null>(null);
    const [viewDescFor, setViewDescFor] = useState<ProjectSchema | null>(null);
    const [editing, setEditing] = useState<ProjectSchema | null>(null);
    const [creating, setCreating] = useState(false);
    const [formOpen, setFormOpen] = useState(false);

    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                const [projects, types, statuses] = await Promise.all([
                    fetchProjectsAdmin(),
                    fetchProjectTypesAdmin(),
                    fetchProjectStatusesAdmin()
                ]);

                if (mounted) {
                    setRows(projects);
                    setTypeOptions(types);
                    setStatusOptions(statuses);
                }
            } finally {
                if (mounted) setLoading(false);
            }
        })();

        return () => {
            mounted = false;
        };
    }, []);

    const filtered = useMemo(() => {
        const needle = search.trim().toLowerCase();
        if (!needle) return rows;
        return rows.filter((project) => project.name.toLowerCase().includes(needle));
    }, [rows, search]);

    const sorted = useMemo(() => {
        return [...filtered].sort((a, b) => {
            const dir = sortOrder === "asc" ? 1 : -1;
            if (sortKey === "name") return a.name.localeCompare(b.name) * dir;
            if (sortKey === "type") return a.type.localeCompare(b.type) * dir;
            if (sortKey === "status") return a.status.localeCompare(b.status) * dir;
            return (a.id - b.id) * dir;
        });
    }, [filtered, sortKey, sortOrder]);

    const pageItems = useMemo(() => {
        const start = (page - 1) * limit;
        return sorted.slice(start, start + limit);
    }, [sorted, page, limit]);

    const toggleAll = (ids: number[]) => {
        setSelectedIds(ids);
    };

    const toggleOne = (id: number) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const setSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortOrder((order) => (order === "asc" ? "desc" : "asc"));
            return;
        }

        setSortKey(key);
        setSortOrder("asc");
    };

    const openCreate = () => {
        setEditing(null);
        setCreating(true);
        setFormOpen(true);
    };

    const openEdit = (project: ProjectSchema) => {
        setEditing(project);
        setCreating(false);
        setFormOpen(true);
    };

    const closeForm = () => {
        setCreating(false);
        setEditing(null);
        setFormOpen(false);
    };

    const onSaveForm = async (formData: FormData) => {
        if (creating) {
            const created = await createProjectAdmin(formData);
            setRows((prev) => [created, ...prev]);
            closeForm();
            return;
        }

        if (editing) {
            const updated = await updateProjectAdmin(editing.id, formData);
            setRows((prev) => prev.map((row) => (row.id === editing.id ? updated : row)));
            closeForm();
        }
    };

    const onDelete = async (id: number) => {
        await deleteProjectAdmin(id);
        setRows((prev) => prev.filter((row) => row.id !== id));
        setSelectedIds((prev) => prev.filter((item) => item !== id));
    };

    const onDeleteSelected = async () => {
        for (const id of selectedIds) {
            await deleteProjectAdmin(id);
        }

        setRows((prev) => prev.filter((row) => !selectedIds.includes(row.id)));
        setSelectedIds([]);
    };

    const descByLocale = (project: ProjectSchema) => (locale.startsWith("es") ? project.descriptionEs : project.descriptionEn);

    return (
        <div className="space-y-4">
            <ProjectsToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                limit={limit}
                onLimitChange={(value) => {
                    setLimit(value);
                    setPage(1);
                }}
                selectedCount={selectedIds.length}
                onDeleteSelected={onDeleteSelected}
                onOpenCreate={openCreate}
            />

            {loading ? (
                <div className="py-16 text-center text-sm text-gray-400">Loading...</div>
            ) : (
                <ProjectsTable
                    rows={pageItems}
                    page={page}
                    limit={limit}
                    sortKey={sortKey}
                    sortOrder={sortOrder}
                    selectedIds={selectedIds}
                    onToggleOneAction={toggleOne}
                    onToggleAllAction={toggleAll}
                    onSortChangeAction={setSort}
                    onEditAction={openEdit}
                    onDeleteAction={onDelete}
                    onViewStackAction={(project) => setViewStackFor(project)}
                    onViewDescAction={(project) => setViewDescFor(project)}
                />
            )}

            <ProjectFormModal
                open={formOpen}
                creating={creating}
                editing={editing}
                typeOptions={typeOptions}
                statusOptions={statusOptions}
                onClose={closeForm}
                onSubmit={onSaveForm}
            />

            <dialog className="modal" open={!!viewStackFor} onClose={() => setViewStackFor(null)}>
                <div className="modal-box">
                    <h3 className="text-lg font-bold">
                        {t("stackModal.title")}: {viewStackFor?.name}
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {(viewStackFor?.techStack ?? []).map((tech) => (
                            <span key={tech} className="badge badge-outline">
                                {tech}
                            </span>
                        ))}
                    </div>
                    <div className="modal-action">
                        <button className="btn" onClick={() => setViewStackFor(null)}>
                            {t("actions.close")}
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop" onClick={() => setViewStackFor(null)}>
                    <button>close</button>
                </form>
            </dialog>

            <dialog className="modal" open={!!viewDescFor} onClose={() => setViewDescFor(null)}>
                <div className="modal-box">
                    <h3 className="text-lg font-bold">
                        {t("descriptionModal.title")}: {viewDescFor?.name}
                    </h3>
                    <p className="mt-3 whitespace-pre-wrap text-sm">{viewDescFor ? descByLocale(viewDescFor) : ""}</p>
                    <div className="modal-action">
                        <button className="btn" onClick={() => setViewDescFor(null)}>
                            {t("actions.close")}
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop" onClick={() => setViewDescFor(null)}>
                    <button>close</button>
                </form>
            </dialog>
        </div>
    );
}
