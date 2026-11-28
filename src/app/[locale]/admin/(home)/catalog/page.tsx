"use client";

import {
    CatalogOptionPayload,
    createProjectImageTemplate,
    createProjectStatusOption,
    createProjectTypeOption,
    deleteProjectImageTemplate,
    deleteProjectStatusOption,
    deleteProjectTypeOption,
    fetchProjectImageTemplatesCatalog,
    fetchProjectStatusesCatalog,
    fetchProjectTypesCatalog,
    TemplatePayload,
    updateProjectImageTemplate,
    updateProjectStatusOption,
    updateProjectTypeOption
} from "@/lib/request/project";
import {ProjectCatalogOption, ProjectImageTemplateSchema, ProjectTemplateScreenArea} from "@/schemas/ProjectSchemas";
import {PencilSquareIcon, PlusIcon, TrashIcon} from "@heroicons/react/24/outline";
import Image from "next/image";
import {useTranslations} from "next-intl";
import {FormEvent, PointerEvent, useEffect, useMemo, useRef, useState} from "react";

type CatalogKind = "types" | "statuses";

type OptionState = {
    code: string;
    labelEs: string;
    labelEn: string;
    icon: string;
    sortOrder: number;
    active: boolean;
};

type TemplateImageTransform = {
    zoom: number;
    offsetX: number;
    offsetY: number;
};

type DragMode = "image" | "screen" | "resize";

type TemplateState = {
    code: string;
    labelEs: string;
    labelEn: string;
    category: string;
    sortOrder: number;
    active: boolean;
    screen: ProjectTemplateScreenArea;
    image: TemplateImageTransform;
    file: File | null;
};

const emptyOption: OptionState = {code: "", labelEs: "", labelEn: "", icon: "", sortOrder: 0, active: true};
const emptyTemplate: TemplateState = {
    code: "",
    labelEs: "",
    labelEn: "",
    category: "desktop",
    sortOrder: 0,
    active: true,
    screen: {x: 10, y: 10, width: 80, height: 60, radius: 2},
    image: {zoom: 1, offsetX: 0, offsetY: 0},
    file: null,
};

function optionStateFrom(option: ProjectCatalogOption): OptionState {
    return {
        code: option.code,
        labelEs: option.labelEs,
        labelEn: option.labelEn,
        icon: option.icon ?? "",
        sortOrder: option.sortOrder,
        active: option.active,
    };
}

function optionPayloadFrom(state: OptionState): CatalogOptionPayload {
    return {
        code: state.code.trim(),
        labelEs: state.labelEs.trim(),
        labelEn: state.labelEn.trim(),
        icon: state.icon.trim(),
        sortOrder: state.sortOrder,
        active: state.active,
    };
}

function templateStateFrom(template: ProjectImageTemplateSchema): TemplateState {
    return {
        code: template.code,
        labelEs: template.labelEs,
        labelEn: template.labelEn,
        category: template.category,
        sortOrder: template.sortOrder,
        active: template.active,
        screen: template.metadata?.screen ?? emptyTemplate.screen,
        image: template.metadata?.image ?? emptyTemplate.image,
        file: null,
    };
}

function templatePayloadFrom(state: TemplateState): TemplatePayload {
    return {
        code: state.code.trim(),
        labelEs: state.labelEs.trim(),
        labelEn: state.labelEn.trim(),
        category: state.category.trim(),
        sortOrder: state.sortOrder,
        active: state.active,
        metadata: {screen: state.screen, image: state.image},
        file: state.file,
    };
}

function screenValue(value: number, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}

function imageOffsetValue(value: number) {
    return Math.max(-100, Math.min(100, value));
}

export default function CatalogPage() {
    const t = useTranslations("AdminPanel.CatalogPage");
    const [types, setTypes] = useState<ProjectCatalogOption[]>([]);
    const [statuses, setStatuses] = useState<ProjectCatalogOption[]>([]);
    const [templates, setTemplates] = useState<ProjectImageTemplateSchema[]>([]);
    const [loading, setLoading] = useState(true);
    const [optionModal, setOptionModal] = useState<{kind: CatalogKind; originalCode: string | null; state: OptionState} | null>(null);
    const [templateModal, setTemplateModal] = useState<{id: number | null; state: TemplateState; previewPath: string | null} | null>(null);
    const [saving, setSaving] = useState(false);
    const previewRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{mode: DragMode; x: number; y: number; screen: ProjectTemplateScreenArea; image: TemplateImageTransform} | null>(null);

    const templatePreview = useMemo(() => {
        if (!templateModal?.state.file) return templateModal?.previewPath ?? "";
        return URL.createObjectURL(templateModal.state.file);
    }, [templateModal]);

    useEffect(() => {
        return () => {
            if (templatePreview && templateModal?.state.file) URL.revokeObjectURL(templatePreview);
        };
    }, [templatePreview, templateModal?.state.file]);

    const reload = async () => {
        const [typeRows, statusRows, templateRows] = await Promise.all([
            fetchProjectTypesCatalog(),
            fetchProjectStatusesCatalog(),
            fetchProjectImageTemplatesCatalog(),
        ]);
        setTypes(typeRows);
        setStatuses(statusRows);
        setTemplates(templateRows);
    };

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                await reload();
            } finally {
                if (mounted) setLoading(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, []);

    const openOption = (kind: CatalogKind, option?: ProjectCatalogOption) => {
        setOptionModal({kind, originalCode: option?.code ?? null, state: option ? optionStateFrom(option) : emptyOption});
    };

    const saveOption = async (event: FormEvent) => {
        event.preventDefault();
        if (!optionModal) return;
        setSaving(true);
        try {
            const payload = optionPayloadFrom(optionModal.state);
            if (optionModal.kind === "types") {
                if (optionModal.originalCode) await updateProjectTypeOption(optionModal.originalCode, payload);
                else await createProjectTypeOption(payload);
            } else {
                if (optionModal.originalCode) await updateProjectStatusOption(optionModal.originalCode, payload);
                else await createProjectStatusOption(payload);
            }
            await reload();
            setOptionModal(null);
        } finally {
            setSaving(false);
        }
    };

    const deleteOption = async (kind: CatalogKind, code: string) => {
        if (kind === "types") await deleteProjectTypeOption(code);
        else await deleteProjectStatusOption(code);
        await reload();
    };

    const openTemplate = (template?: ProjectImageTemplateSchema) => {
        setTemplateModal({id: template?.id ?? null, state: template ? templateStateFrom(template) : emptyTemplate, previewPath: template?.previewPath ?? null});
    };

    const saveTemplate = async (event: FormEvent) => {
        event.preventDefault();
        if (!templateModal) return;
        setSaving(true);
        try {
            const payload = templatePayloadFrom(templateModal.state);
            if (templateModal.id) await updateProjectImageTemplate(templateModal.id, payload);
            else await createProjectImageTemplate(payload);
            await reload();
            setTemplateModal(null);
        } finally {
            setSaving(false);
        }
    };

    const deleteTemplate = async (id: number) => {
        await deleteProjectImageTemplate(id);
        await reload();
    };

    const updateOptionState = <K extends keyof OptionState>(key: K, value: OptionState[K]) => {
        setOptionModal((prev) => prev ? {...prev, state: {...prev.state, [key]: value}} : prev);
    };

    const updateTemplateState = <K extends keyof TemplateState>(key: K, value: TemplateState[K]) => {
        setTemplateModal((prev) => prev ? {...prev, state: {...prev.state, [key]: value}} : prev);
    };

    const updateScreen = <K extends keyof ProjectTemplateScreenArea>(key: K, value: number) => {
        setTemplateModal((prev) => {
            if (!prev) return prev;
            return {...prev, state: {...prev.state, screen: {...prev.state.screen, [key]: screenValue(value)}}};
        });
    };

    const updateImage = <K extends keyof TemplateImageTransform>(key: K, value: number) => {
        setTemplateModal((prev) => {
            if (!prev) return prev;
            const nextValue = key === "zoom" ? screenValue(value, 0.2, 4) : imageOffsetValue(value);
            return {...prev, state: {...prev.state, image: {...prev.state.image, [key]: nextValue}}};
        });
    };

    const startTemplateDrag = (mode: DragMode, event: PointerEvent<HTMLDivElement>) => {
        if (!templateModal) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {mode, x: event.clientX, y: event.clientY, screen: templateModal.state.screen, image: templateModal.state.image};
    };

    const moveTemplateDrag = (event: PointerEvent<HTMLDivElement>) => {
        const drag = dragRef.current;
        const rect = previewRef.current?.getBoundingClientRect();
        if (!drag || !rect) return;

        const dx = ((event.clientX - drag.x) / rect.width) * 100;
        const dy = ((event.clientY - drag.y) / rect.height) * 100;

        setTemplateModal((prev) => {
            if (!prev) return prev;
            if (drag.mode === "image") {
                return {...prev, state: {...prev.state, image: {...prev.state.image, offsetX: imageOffsetValue(drag.image.offsetX + dx), offsetY: imageOffsetValue(drag.image.offsetY + dy)}}};
            }
            if (drag.mode === "resize") {
                return {...prev, state: {...prev.state, screen: {...prev.state.screen, width: screenValue(drag.screen.width + dx, 1, 100), height: screenValue(drag.screen.height + dy, 1, 100)}}};
            }
            return {...prev, state: {...prev.state, screen: {...prev.state.screen, x: screenValue(drag.screen.x + dx), y: screenValue(drag.screen.y + dy)}}};
        });
    };

    const stopTemplateDrag = () => {
        dragRef.current = null;
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold">{t("title")}</h1>
                <p className="mt-1 text-sm text-base-content/60">{t("subtitle")}</p>
            </div>

            {loading ? <div className="py-16 text-center text-sm text-base-content/60">{t("loading")}</div> : (
                <>
                    <OptionSection title={t("types.title")} rows={types} labels={{new: t("new"), code: t("code"), labelEs: t("labelEs"), labelEn: t("labelEn"), icon: t("icon"), order: t("order"), active: t("active"), actions: t("actions"), yes: t("yes"), no: t("no")}} onCreate={() => openOption("types")} onEdit={(row) => openOption("types", row)} onDelete={(row) => deleteOption("types", row.code)}/>
                    <OptionSection title={t("statuses.title")} rows={statuses} labels={{new: t("new"), code: t("code"), labelEs: t("labelEs"), labelEn: t("labelEn"), icon: t("icon"), order: t("order"), active: t("active"), actions: t("actions"), yes: t("yes"), no: t("no")}} onCreate={() => openOption("statuses")} onEdit={(row) => openOption("statuses", row)} onDelete={(row) => deleteOption("statuses", row.code)}/>

                    <section className="rounded-2xl bg-base-200 p-5 shadow-xl">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-bold">{t("templates.title")}</h2>
                                <p className="text-sm text-base-content/60">{t("templates.description")}</p>
                            </div>
                            <button className="btn btn-primary btn-sm" onClick={() => openTemplate()}>
                                <PlusIcon className="h-4 w-4"/>
                                {t("templates.new")}
                            </button>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
                            {templates.map((template) => (
                                <article key={template.id} className="rounded-xl bg-base-300 p-4">
                                    <div className="relative aspect-video overflow-hidden rounded-lg bg-base-100">
                                        {template.previewPath ? <Image src={template.previewPath} alt={template.labelEs} fill className="object-cover"/> : <div className="flex h-full items-center justify-center text-sm text-base-content/50">{t("noImage")}</div>}
                                        {template.metadata?.screen && <div className="absolute border-2 border-primary/80 bg-primary/10" style={{left: `${template.metadata.screen.x}%`, top: `${template.metadata.screen.y}%`, width: `${template.metadata.screen.width}%`, height: `${template.metadata.screen.height}%`, borderRadius: `${template.metadata.screen.radius ?? 0}%`}}/>}
                                    </div>
                                    <div className="mt-3 flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="font-semibold">{template.labelEs}</h3>
                                            <p className="text-xs text-base-content/60">{template.code} · {template.category}</p>
                                            <span className={`badge badge-sm mt-2 ${template.active ? "badge-success" : "badge-ghost"}`}>{template.active ? t("active") : t("inactive")}</span>
                                        </div>
                                        <div className="flex gap-1">
                                            <button className="btn btn-ghost btn-xs" onClick={() => openTemplate(template)}><PencilSquareIcon className="h-4 w-4"/></button>
                                            <button className="btn btn-ghost btn-xs text-error" onClick={() => deleteTemplate(template.id)}><TrashIcon className="h-4 w-4"/></button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                </>
            )}

            {optionModal && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
                    <form className="w-full max-w-2xl rounded-2xl bg-base-200 p-6 shadow-2xl" onSubmit={saveOption}>
                        <h3 className="text-xl font-bold">{optionModal.originalCode ? t("edit") : t("create")} {optionModal.kind === "types" ? t("types.singular") : t("statuses.singular")}</h3>
                        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                            <label className="form-control"><span className="label-text">{t("code")}</span><input className="input input-bordered" value={optionModal.state.code} disabled={!!optionModal.originalCode} onChange={(event) => updateOptionState("code", event.target.value)}/></label>
                            <label className="form-control"><span className="label-text">{t("icon")}</span><input className="input input-bordered" value={optionModal.state.icon} onChange={(event) => updateOptionState("icon", event.target.value)}/></label>
                            <label className="form-control"><span className="label-text">{t("labelEs")}</span><input className="input input-bordered" value={optionModal.state.labelEs} onChange={(event) => updateOptionState("labelEs", event.target.value)}/></label>
                            <label className="form-control"><span className="label-text">{t("labelEn")}</span><input className="input input-bordered" value={optionModal.state.labelEn} onChange={(event) => updateOptionState("labelEn", event.target.value)}/></label>
                            <label className="form-control"><span className="label-text">{t("order")}</span><input type="number" className="input input-bordered" value={optionModal.state.sortOrder} onChange={(event) => updateOptionState("sortOrder", Number(event.target.value))}/></label>
                            <label className="label cursor-pointer justify-start gap-3"><input type="checkbox" className="toggle toggle-primary" checked={optionModal.state.active} onChange={(event) => updateOptionState("active", event.target.checked)}/><span className="label-text">{t("active")}</span></label>
                        </div>
                        <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn" onClick={() => setOptionModal(null)}>{t("cancel")}</button><button className="btn btn-primary" disabled={saving}>{saving ? t("saving") : t("save")}</button></div>
                    </form>
                </div>
            )}

            {templateModal && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-4">
                    <form className="my-8 w-full max-w-5xl rounded-2xl bg-base-200 p-6 shadow-2xl" onSubmit={saveTemplate}>
                        <h3 className="text-xl font-bold">{templateModal.id ? t("templates.editTitle") : t("templates.createTitle")}</h3>
                        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <label className="form-control"><span className="label-text">{t("code")}</span><input className="input input-bordered" value={templateModal.state.code} onChange={(event) => updateTemplateState("code", event.target.value)}/></label>
                                    <label className="form-control"><span className="label-text">{t("templates.category")}</span><select className="select select-bordered" value={templateModal.state.category} onChange={(event) => updateTemplateState("category", event.target.value)}><option value="desktop">{t("templates.categories.desktop")}</option><option value="mobile">{t("templates.categories.mobile")}</option><option value="web">{t("templates.categories.web")}</option><option value="tablet">{t("templates.categories.tablet")}</option><option value="other">{t("templates.categories.other")}</option></select></label>
                                    <label className="form-control"><span className="label-text">{t("labelEs")}</span><input className="input input-bordered" value={templateModal.state.labelEs} onChange={(event) => updateTemplateState("labelEs", event.target.value)}/></label>
                                    <label className="form-control"><span className="label-text">{t("labelEn")}</span><input className="input input-bordered" value={templateModal.state.labelEn} onChange={(event) => updateTemplateState("labelEn", event.target.value)}/></label>
                                    <label className="form-control"><span className="label-text">{t("order")}</span><input type="number" className="input input-bordered" value={templateModal.state.sortOrder} onChange={(event) => updateTemplateState("sortOrder", Number(event.target.value))}/></label>
                                    <label className="label cursor-pointer justify-start gap-3"><input type="checkbox" className="toggle toggle-primary" checked={templateModal.state.active} onChange={(event) => updateTemplateState("active", event.target.checked)}/><span className="label-text">{t("active")}</span></label>
                                </div>
                                <label className="form-control"><span className="label-text">{t("templates.basePhoto")}</span><input type="file" accept="image/*" className="file-input file-input-bordered" onChange={(event) => updateTemplateState("file", event.target.files?.[0] ?? null)}/></label>
                                <div className="rounded-xl border border-base-content/10 p-4">
                                    <h4 className="font-semibold">{t("templates.baseImage")}</h4>
                                    <p className="text-sm text-base-content/60">{t("templates.baseImageHelp")}</p>
                                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                                        <label className="form-control"><span className="label-text">{t("templates.zoom")}</span><input type="range" min="0.2" max="4" step="0.05" className="range range-primary" value={templateModal.state.image.zoom} onChange={(event) => updateImage("zoom", Number(event.target.value))}/></label>
                                        <label className="form-control"><span className="label-text">{t("templates.offsetX")}</span><input type="range" min="-100" max="100" step="1" className="range" value={templateModal.state.image.offsetX} onChange={(event) => updateImage("offsetX", Number(event.target.value))}/></label>
                                        <label className="form-control"><span className="label-text">{t("templates.offsetY")}</span><input type="range" min="-100" max="100" step="1" className="range" value={templateModal.state.image.offsetY} onChange={(event) => updateImage("offsetY", Number(event.target.value))}/></label>
                                    </div>
                                </div>
                                <div className="rounded-xl border border-base-content/10 p-4">
                                    <h4 className="font-semibold">{t("templates.screenArea")}</h4>
                                    <p className="text-sm text-base-content/60">{t("templates.screenHelp")}</p>
                                    <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5">
                                        <label className="form-control"><span className="label-text">{t("templates.x")}</span><input type="number" className="input input-bordered" value={templateModal.state.screen.x} onChange={(event) => updateScreen("x", Number(event.target.value))}/></label>
                                        <label className="form-control"><span className="label-text">{t("templates.y")}</span><input type="number" className="input input-bordered" value={templateModal.state.screen.y} onChange={(event) => updateScreen("y", Number(event.target.value))}/></label>
                                        <label className="form-control"><span className="label-text">{t("templates.width")}</span><input type="number" className="input input-bordered" value={templateModal.state.screen.width} onChange={(event) => updateScreen("width", Number(event.target.value))}/></label>
                                        <label className="form-control"><span className="label-text">{t("templates.height")}</span><input type="number" className="input input-bordered" value={templateModal.state.screen.height} onChange={(event) => updateScreen("height", Number(event.target.value))}/></label>
                                        <label className="form-control"><span className="label-text">{t("templates.radius")}</span><input type="number" className="input input-bordered" value={templateModal.state.screen.radius ?? 0} onChange={(event) => updateScreen("radius", Number(event.target.value))}/></label>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <div
                                    ref={previewRef}
                                    className="relative aspect-video touch-none overflow-hidden rounded-xl bg-base-300"
                                    onPointerDown={(event) => startTemplateDrag("image", event)}
                                    onPointerMove={moveTemplateDrag}
                                    onPointerUp={stopTemplateDrag}
                                    onPointerCancel={stopTemplateDrag}
                                >
                                    {templatePreview ? (
                                        <Image
                                            src={templatePreview}
                                            alt={t("templates.previewAlt")}
                                            fill
                                            className="select-none object-contain"
                                            style={{transform: `translate(${templateModal.state.image.offsetX}%, ${templateModal.state.image.offsetY}%) scale(${templateModal.state.image.zoom})`}}
                                            draggable={false}
                                            unoptimized
                                        />
                                    ) : <div className="flex h-full items-center justify-center text-sm text-base-content/50">{t("templates.selectImage")}</div>}
                                    <div
                                        className="absolute cursor-move border-2 border-primary bg-primary/15"
                                        style={{left: `${templateModal.state.screen.x}%`, top: `${templateModal.state.screen.y}%`, width: `${templateModal.state.screen.width}%`, height: `${templateModal.state.screen.height}%`, borderRadius: `${templateModal.state.screen.radius ?? 0}%`}}
                                        onPointerDown={(event) => startTemplateDrag("screen", event)}
                                    >
                                        <div
                                            className="absolute bottom-0 right-0 h-4 w-4 translate-x-1/2 translate-y-1/2 cursor-nwse-resize rounded-full border border-primary bg-base-100"
                                            onPointerDown={(event) => startTemplateDrag("resize", event)}
                                        />
                                    </div>
                                </div>
                                <p className="mt-2 text-xs text-base-content/60">{t("templates.dragHelp")}</p>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end gap-3"><button type="button" className="btn" onClick={() => setTemplateModal(null)}>{t("cancel")}</button><button className="btn btn-primary" disabled={saving}>{saving ? t("saving") : t("save")}</button></div>
                    </form>
                </div>
            )}
        </div>
    );
}

type OptionSectionLabels = {
    new: string;
    code: string;
    labelEs: string;
    labelEn: string;
    icon: string;
    order: string;
    active: string;
    actions: string;
    yes: string;
    no: string;
};

type OptionSectionProps = {
    title: string;
    rows: ProjectCatalogOption[];
    labels: OptionSectionLabels;
    onCreate: () => void;
    onEdit: (row: ProjectCatalogOption) => void;
    onDelete: (row: ProjectCatalogOption) => void;
};

function OptionSection({title, rows, labels, onCreate, onEdit, onDelete}: OptionSectionProps) {
    return (
        <section className="rounded-2xl bg-base-200 p-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold">{title}</h2>
                <button className="btn btn-primary btn-sm" onClick={onCreate}><PlusIcon className="h-4 w-4"/>{labels.new}</button>
            </div>
            <div className="mt-4 overflow-x-auto">
                <table className="table">
                    <thead><tr><th>{labels.code}</th><th>{labels.labelEs}</th><th>{labels.labelEn}</th><th>{labels.icon}</th><th>{labels.order}</th><th>{labels.active}</th><th>{labels.actions}</th></tr></thead>
                    <tbody>
                    {rows.map((row) => (
                        <tr key={row.code}>
                            <td className="font-mono text-xs">{row.code}</td><td>{row.labelEs}</td><td>{row.labelEn}</td><td>{row.icon || "—"}</td><td>{row.sortOrder}</td><td><span className={`badge badge-sm ${row.active ? "badge-success" : "badge-ghost"}`}>{row.active ? labels.yes : labels.no}</span></td>
                            <td><div className="flex gap-1"><button className="btn btn-ghost btn-xs" onClick={() => onEdit(row)}><PencilSquareIcon className="h-4 w-4"/></button><button className="btn btn-ghost btn-xs text-error" onClick={() => onDelete(row)}><TrashIcon className="h-4 w-4"/></button></div></td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}



