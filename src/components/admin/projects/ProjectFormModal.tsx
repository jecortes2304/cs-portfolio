"use client";

import {
    fetchProjectImageTemplatesAdmin,
    searchUnsplashAdmin,
    UnsplashPhoto
} from "@/lib/request/project";
import {
    ProjectAssetKind,
    ProjectAssetMetadata,
    ProjectCatalogOption,
    ProjectImageTemplateSchema,
    ProjectSchema,
    ProjectStatus,
    ProjectType
} from "@/schemas/ProjectSchemas";
import {PhotoIcon, SparklesIcon, XMarkIcon} from "@heroicons/react/24/outline";
import {useLocale, useTranslations} from "next-intl";
import {ChangeEvent, FormEvent, useEffect, useMemo, useState} from "react";
import {ImageEditorModal} from "./ImageEditorModal";
import {StackInput} from "./StackInput";

type AssetDraft = {
    file: File;
    metadata: ProjectAssetMetadata;
    previewUrl: string;
};

type EditorTarget = {
    kind: ProjectAssetKind;
    file: File;
    index?: number;
    backgroundFile?: File;
};

type BannerBaseDraft = {
    file: File;
    previewUrl: string;
    authorName: string;
};

type FormState = {
    name: string;
    type: ProjectType;
    status: ProjectStatus;
    repositoryUrl: string;
    publishUrl: string;
    descriptionEs: string;
    descriptionEn: string;
    techStack: string[];
    visible: boolean;
};

type Props = {
    open: boolean;
    creating: boolean;
    editing: ProjectSchema | null;
    typeOptions: ProjectCatalogOption[];
    statusOptions: ProjectCatalogOption[];
    onClose: () => void;
    onSubmit: (formData: FormData) => Promise<void>;
};

const initialState: FormState = {
    name: "",
    type: "web",
    status: "pending",
    repositoryUrl: "",
    publishUrl: "",
    descriptionEs: "",
    descriptionEn: "",
    techStack: [],
    visible: true,
};

function createPreview(file: File) {
    return URL.createObjectURL(file);
}

async function photoToFile(photo: UnsplashPhoto) {
    const response = await fetch(photo.regularUrl);
    const blob = await response.blob();
    return new File([blob], `${photo.id}.jpg`, {type: blob.type || "image/jpeg"});
}

export function ProjectFormModal({open, creating, editing, typeOptions, statusOptions, onClose, onSubmit}: Props) {
    const t = useTranslations("AdminPanel.ProjectsPage");
    const locale = useLocale();
    const [state, setState] = useState<FormState>(initialState);
    const [logo, setLogo] = useState<AssetDraft | null>(null);
    const [banner, setBanner] = useState<AssetDraft | null>(null);
    const [bannerBase, setBannerBase] = useState<BannerBaseDraft | null>(null);
    const [gallery, setGallery] = useState<AssetDraft[]>([]);
    const [templates, setTemplates] = useState<ProjectImageTemplateSchema[]>([]);
    const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
    const [unsplashQuery, setUnsplashQuery] = useState("");
    const [unsplashConfigured, setUnsplashConfigured] = useState<boolean | null>(null);
    const [unsplashPhotos, setUnsplashPhotos] = useState<UnsplashPhoto[]>([]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        const nextState: FormState = editing
            ? {
                name: editing.name,
                type: editing.type,
                status: editing.status,
                repositoryUrl: editing.repositoryUrl,
                publishUrl: editing.publishUrl,
                descriptionEs: editing.descriptionEs,
                descriptionEn: editing.descriptionEn,
                techStack: editing.techStack,
                visible: editing.visible,
            }
            : initialState;
        setState(nextState);
        setLogo(null);
        setBanner(null);
        setBannerBase(null);
        setGallery([]);
    }, [editing, open]);

    useEffect(() => {
        if (!open) return;
        let mounted = true;
        fetchProjectImageTemplatesAdmin()
            .then((items) => {
                if (mounted) setTemplates(items);
            })
            .catch(() => {
                if (mounted) setTemplates([]);
            });
        return () => {
            mounted = false;
        };
    }, [open]);

    useEffect(() => {
        return () => {
            if (logo) URL.revokeObjectURL(logo.previewUrl);
            if (banner) URL.revokeObjectURL(banner.previewUrl);
            if (bannerBase) URL.revokeObjectURL(bannerBase.previewUrl);
            gallery.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        };
    }, [logo, banner, bannerBase, gallery]);

    const localizedTypes = useMemo(() => typeOptions.map((option) => ({
        ...option,
        label: locale.startsWith("es") ? option.labelEs : option.labelEn,
    })), [locale, typeOptions]);

    const localizedStatuses = useMemo(() => statusOptions.map((option) => ({
        ...option,
        label: locale.startsWith("es") ? option.labelEs : option.labelEn,
    })), [locale, statusOptions]);

    if (!open) return null;

    const updateState = <K extends keyof FormState>(key: K, value: FormState[K]) => {
        setState((prev) => ({...prev, [key]: value}));
    };

    const openEditorFromInput = (kind: ProjectAssetKind, event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = "";
        if (kind === "gallery") {
            const first = files[0];
            if (first) setEditorTarget({kind, file: first});
            return;
        }
        const file = files[0];
        if (file) setEditorTarget({kind, file});
    };

    const saveEditedImage = (file: File, metadata: ProjectAssetMetadata) => {
        const draft = {file, metadata, previewUrl: createPreview(file)};
        if (editorTarget?.kind === "logo") {
            if (logo) URL.revokeObjectURL(logo.previewUrl);
            setLogo(draft);
        }
        if (editorTarget?.kind === "banner") {
            if (banner) URL.revokeObjectURL(banner.previewUrl);
            if (bannerBase) URL.revokeObjectURL(bannerBase.previewUrl);
            setBannerBase(null);
            setBanner(draft);
        }
        if (editorTarget?.kind === "gallery") {
            setGallery((prev) => [...prev, draft]);
        }
        setEditorTarget(null);
    };

    const removeGallery = (index: number) => {
        setGallery((prev) => {
            const next = [...prev];
            const [removed] = next.splice(index, 1);
            if (removed) URL.revokeObjectURL(removed.previewUrl);
            return next;
        });
    };

    const searchUnsplash = async () => {
        const result = await searchUnsplashAdmin(unsplashQuery);
        setUnsplashConfigured(result.configured);
        setUnsplashPhotos(result.photos);
    };

    const selectUnsplash = async (photo: UnsplashPhoto) => {
        const file = await photoToFile(photo);
        if (bannerBase) URL.revokeObjectURL(bannerBase.previewUrl);
        setBannerBase({file, previewUrl: createPreview(file), authorName: photo.authorName});
    };

    const openBannerContentInput = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0] ?? null;
        event.target.value = "";
        if (file && bannerBase) setEditorTarget({kind: "banner", file, backgroundFile: bannerBase.file});
    };

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        try {
            const formData = new FormData();
            formData.append("name", state.name);
            formData.append("type", state.type);
            formData.append("status", state.status);
            formData.append("repositoryUrl", state.repositoryUrl);
            formData.append("publishUrl", state.publishUrl);
            formData.append("descriptionEs", state.descriptionEs);
            formData.append("descriptionEn", state.descriptionEn);
            formData.append("techStack", JSON.stringify(state.techStack));
            formData.append("visible", String(state.visible));
            if (logo) {
                formData.append("logo", logo.file);
                formData.append("logoMetadata", JSON.stringify(logo.metadata));
            }
            if (banner) {
                formData.append("banner", banner.file);
                formData.append("bannerMetadata", JSON.stringify(banner.metadata));
            }
            gallery.forEach((item) => formData.append("images", item.file));
            formData.append("imagesMetadata", JSON.stringify(gallery.map((item) => item.metadata)));
            await onSubmit(formData);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
            <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-base-200 p-6 shadow-2xl">
                <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-bold">{creating ? t("modal.createTitle") : t("modal.editTitle")}</h3>
                    <button type="button" className="btn btn-ghost btn-circle" onClick={onClose}>
                        <XMarkIcon className="h-5 w-5"/>
                    </button>
                </div>

                <form className="mt-5 space-y-6" onSubmit={submit}>
                    <section className="rounded-xl bg-base-300/50 p-4">
                        <h4 className="font-semibold">Datos básicos</h4>
                        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
                            <input className="input input-bordered w-full" required placeholder={t("form.name") as string} value={state.name} onChange={(event) => updateState("name", event.target.value)}/>
                            <select className="select select-bordered w-full" value={state.type} onChange={(event) => updateState("type", event.target.value as ProjectType)}>
                                {localizedTypes.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
                            </select>
                            <select className="select select-bordered w-full" value={state.status} onChange={(event) => updateState("status", event.target.value as ProjectStatus)}>
                                {localizedStatuses.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
                            </select>
                            <label className="flex items-center gap-3">
                                <span className="text-sm">{t("form.visible")}</span>
                                <input type="checkbox" className="toggle toggle-primary" checked={state.visible} onChange={(event) => updateState("visible", event.target.checked)}/>
                            </label>
                            <input className="input input-bordered w-full lg:col-span-2" placeholder={t("form.repositoryUrl") as string} value={state.repositoryUrl} onChange={(event) => updateState("repositoryUrl", event.target.value)}/>
                            <input className="input input-bordered w-full lg:col-span-2" placeholder={t("form.publishUrl") as string} value={state.publishUrl} onChange={(event) => updateState("publishUrl", event.target.value)}/>
                        </div>
                    </section>

                    <section className="rounded-xl bg-base-300/50 p-4">
                        <h4 className="font-semibold">Descripciones</h4>
                        <div className="mt-4 grid grid-cols-1 gap-4">
                            <textarea className="textarea textarea-bordered min-h-32 w-full" required placeholder={t("form.descriptionEs") as string} value={state.descriptionEs} onChange={(event) => updateState("descriptionEs", event.target.value)}/>
                            <textarea className="textarea textarea-bordered min-h-32 w-full" required placeholder={t("form.descriptionEn") as string} value={state.descriptionEn} onChange={(event) => updateState("descriptionEn", event.target.value)}/>
                        </div>
                    </section>

                    <section className="rounded-xl bg-base-300/50 p-4">
                        <h4 className="font-semibold">Tecnologías</h4>
                        <div className="mt-4">
                            <StackInput value={state.techStack} onChange={(value) => updateState("techStack", value)} placeholder="Escribe una tecnología y presiona Enter"/>
                        </div>
                    </section>

                    <section className="rounded-xl bg-base-300/50 p-4">
                        <h4 className="font-semibold">Imágenes</h4>
                        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <div className="card bg-base-200 p-4">
                                <span className="font-medium">{t("form.logo")}</span>
                                <input type="file" accept="image/*" className="file-input file-input-bordered mt-3 w-full" onChange={(event) => openEditorFromInput("logo", event)}/>
                                {logo && <img src={logo.previewUrl} alt="Logo preview" className="mt-3 h-28 w-28 rounded-xl object-cover"/>}
                            </div>

                            <div className="card bg-base-200 p-4">
                                <span className="font-medium">{t("form.banner")}</span>
                                <input type="file" accept="image/*" className="file-input file-input-bordered mt-3 w-full" onChange={(event) => openEditorFromInput("banner", event)}/>
                                {bannerBase && (
                                    <div className="mt-3 rounded-xl border border-base-content/10 p-3">
                                        <span className="text-xs text-base-content/70">{t("form.bannerBase")} · {bannerBase.authorName}</span>
                                        <img src={bannerBase.previewUrl} alt={t("form.bannerBase")} className="mt-2 h-24 w-full rounded-lg object-cover"/>
                                        <label className="form-control mt-3">
                                            <span className="label-text">{t("form.bannerContent")}</span>
                                            <input type="file" accept="image/*" className="file-input file-input-bordered" onChange={openBannerContentInput}/>
                                        </label>
                                    </div>
                                )}
                                {banner && <img src={banner.previewUrl} alt="Banner preview" className="mt-3 h-28 w-full rounded-xl object-cover"/>}
                            </div>

                            <div className="card bg-base-200 p-4">
                                <span className="font-medium">{t("form.images")}</span>
                                <input type="file" accept="image/*" className="file-input file-input-bordered mt-3 w-full" multiple onChange={(event) => openEditorFromInput("gallery", event)}/>
                                <div className="mt-3 grid grid-cols-2 gap-2">
                                    {gallery.map((item, index) => (
                                        <div key={`${item.file.name}-${index}`} className="relative">
                                            <img src={item.previewUrl} alt={item.file.name} className="h-20 w-full rounded-lg object-cover"/>
                                            <button type="button" className="btn btn-error btn-xs absolute right-1 top-1" onClick={() => removeGallery(index)}>×</button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 rounded-xl border border-base-content/10 p-4">
                            <div className="flex flex-wrap items-end gap-3">
                                <label className="form-control flex-1">
                                    <span className="label-text">{t("form.unsplashBannerSearch")}</span>
                                    <input className="input input-bordered" value={unsplashQuery} onChange={(event) => setUnsplashQuery(event.target.value)} placeholder="portfolio, software, mobile app..."/>
                                </label>
                                <button type="button" className="btn btn-outline" onClick={searchUnsplash}>
                                    <SparklesIcon className="h-4 w-4"/>{t("actions.search")}</button>
                            </div>
                            {unsplashConfigured === false && <p className="mt-3 text-sm text-warning">{t("form.unsplashNotConfigured")}</p>}
                            {unsplashPhotos.length > 0 && (
                                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                                    {unsplashPhotos.map((photo) => (
                                        <button key={photo.id} type="button" className="group relative overflow-hidden rounded-xl" onClick={() => selectUnsplash(photo)}>
                                            <img src={photo.smallUrl} alt={photo.description} className="h-28 w-full object-cover transition group-hover:scale-105"/>
                                            <span className="absolute bottom-1 left-1 rounded bg-black/60 px-2 py-1 text-xs text-white">{photo.authorName}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>

                    <div className="flex justify-end gap-3">
                        <button type="button" className="btn" onClick={onClose}>{t("actions.cancel")}</button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? <span className="loading loading-spinner loading-sm"/> : <PhotoIcon className="h-4 w-4"/>}
                            {t("actions.save")}
                        </button>
                    </div>
                </form>
            </div>

            <ImageEditorModal
                file={editorTarget?.file ?? null}
                kind={editorTarget?.kind ?? "logo"}
                templates={templates}
                onCancel={() => setEditorTarget(null)}
                onSave={saveEditedImage}
                backgroundFile={editorTarget?.backgroundFile ?? null}
            />
        </div>
    );
}



