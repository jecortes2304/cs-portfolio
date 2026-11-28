"use client";

import {ProjectAssetKind, ProjectAssetMetadata, ProjectImageTemplateSchema, ProjectTemplateScreenArea} from "@/schemas/ProjectSchemas";
import {useTranslations} from "next-intl";
import {useEffect, useMemo, useRef, useState} from "react";

type Shape = "circle" | "oval" | "rectangle" | "square" | "triangle" | "diamond";

type Props = {
    file: File | null;
    kind: ProjectAssetKind;
    templates: ProjectImageTemplateSchema[];
    onCancel: () => void;
    onSave: (file: File, metadata: ProjectAssetMetadata) => void;
    backgroundFile?: File | null;
};

const logoShapes: {value: Shape; labelKey: string; className: string}[] = [
    {value: "circle", labelKey: "shapes.circle", className: "rounded-full"},
    {value: "oval", labelKey: "shapes.oval", className: "rounded-[50%]"},
    {value: "rectangle", labelKey: "shapes.rectangle", className: "rounded-lg"},
    {value: "square", labelKey: "shapes.square", className: "rounded-none"},
    {value: "triangle", labelKey: "shapes.triangle", className: "[clip-path:polygon(50%_0,100%_100%,0_100%)]"},
    {value: "diamond", labelKey: "shapes.diamond", className: "[clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]"},
];

const defaultScreen: ProjectTemplateScreenArea = {x: 10, y: 10, width: 80, height: 60, radius: 2};

function drawClip(ctx: CanvasRenderingContext2D, shape: Shape, width: number, height: number) {
    ctx.beginPath();
    if (shape === "circle" || shape === "oval") {
        ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    } else if (shape === "triangle") {
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
    } else if (shape === "diamond") {
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width, height / 2);
        ctx.lineTo(width / 2, height);
        ctx.lineTo(0, height / 2);
        ctx.closePath();
    } else {
        ctx.rect(0, 0, width, height);
    }
    ctx.clip();
}

async function loadImage(url: string) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    await image.decode();
    return image;
}

async function canvasToFile(canvas: HTMLCanvasElement, filename: string) {
    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("image-generation-error")), "image/webp", 0.92);
    });
    return new File([blob], filename.replace(/\.[a-z0-9]+$/i, ".webp"), {type: "image/webp"});
}

function screenPixels(screen: ProjectTemplateScreenArea, width: number, height: number) {
    return {
        x: width * screen.x / 100,
        y: height * screen.y / 100,
        width: width * screen.width / 100,
        height: height * screen.height / 100,
        radius: width * (screen.radius ?? 0) / 100,
    };
}

export function ImageEditorModal({file, kind, templates, onCancel, onSave, backgroundFile}: Props) {
    const t = useTranslations("AdminPanel.CatalogPage.imageEditor");
    const [shape, setShape] = useState<Shape>("circle");
    const [templateCode, setTemplateCode] = useState(templates[0]?.code ?? "");
    const [zoom, setZoom] = useState(1);
    const [offsetX, setOffsetX] = useState(0);
    const [offsetY, setOffsetY] = useState(0);
    const [saving, setSaving] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const previewUrl = useMemo(() => file ? URL.createObjectURL(file) : "", [file]);
    const backgroundPreviewUrl = useMemo(() => backgroundFile ? URL.createObjectURL(backgroundFile) : "", [backgroundFile]);

    useEffect(() => {
        if (!templateCode && templates[0]) setTemplateCode(templates[0].code);
    }, [templateCode, templates]);

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            if (backgroundPreviewUrl) URL.revokeObjectURL(backgroundPreviewUrl);
        };
    }, [previewUrl, backgroundPreviewUrl]);

    if (!file) return null;

    const activeShape = logoShapes.find((item) => item.value === shape) ?? logoShapes[0];
    const activeTemplate = templates.find((template) => template.code === templateCode) ?? templates[0] ?? null;
    const activeScreen = activeTemplate?.metadata?.screen ?? defaultScreen;
    const showTemplateControls = kind === "gallery";
    const showBannerFrame = kind === "banner" && Boolean(backgroundFile);
    const bannerScreen: ProjectTemplateScreenArea = {x: 13, y: 14, width: 74, height: 62, radius: 2};

    const save = async () => {
        setSaving(true);
        try {
            const source = await loadImage(previewUrl);
            const background = backgroundPreviewUrl ? await loadImage(backgroundPreviewUrl) : null;
            const canvas = canvasRef.current ?? document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error(t("canvasUnavailable"));

            const isLogo = kind === "logo";
            const isGalleryWithTemplate = kind === "gallery" && activeTemplate?.previewPath;
            const isBannerWithBackground = kind === "banner" && background;
            canvas.width = isLogo ? 512 : 1280;
            canvas.height = isLogo ? 512 : 720;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (isLogo) {
                ctx.save();
                drawClip(ctx, shape, canvas.width, canvas.height);
                const drawWidth = canvas.width * zoom;
                const drawHeight = canvas.height * zoom;
                ctx.drawImage(source, (canvas.width - drawWidth) / 2 + offsetX, (canvas.height - drawHeight) / 2 + offsetY, drawWidth, drawHeight);
                ctx.restore();
            } else if (isBannerWithBackground) {
                ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
                const screen = screenPixels(bannerScreen, canvas.width, canvas.height);
                ctx.save();
                ctx.beginPath();
                ctx.roundRect(screen.x, screen.y, screen.width, screen.height, screen.radius);
                ctx.clip();
                const ratio = Math.max(screen.width / source.width, screen.height / source.height) * zoom;
                const drawWidth = source.width * ratio;
                const drawHeight = source.height * ratio;
                ctx.drawImage(source, screen.x + (screen.width - drawWidth) / 2 + offsetX, screen.y + (screen.height - drawHeight) / 2 + offsetY, drawWidth, drawHeight);
                ctx.restore();
            } else if (isGalleryWithTemplate) {
                const templateImage = await loadImage(activeTemplate.previewPath as string);
                const templateTransform = activeTemplate.metadata?.image ?? {zoom: 1, offsetX: 0, offsetY: 0};
                const baseRatio = Math.min(canvas.width / templateImage.width, canvas.height / templateImage.height) * templateTransform.zoom;
                const baseWidth = templateImage.width * baseRatio;
                const baseHeight = templateImage.height * baseRatio;
                ctx.drawImage(templateImage, (canvas.width - baseWidth) / 2 + (canvas.width * templateTransform.offsetX / 100), (canvas.height - baseHeight) / 2 + (canvas.height * templateTransform.offsetY / 100), baseWidth, baseHeight);
                const screen = screenPixels(activeScreen, canvas.width, canvas.height);
                ctx.save();
                ctx.beginPath();
                ctx.roundRect(screen.x, screen.y, screen.width, screen.height, screen.radius);
                ctx.clip();
                const ratio = Math.max(screen.width / source.width, screen.height / source.height) * zoom;
                const drawWidth = source.width * ratio;
                const drawHeight = source.height * ratio;
                ctx.drawImage(source, screen.x + (screen.width - drawWidth) / 2 + offsetX, screen.y + (screen.height - drawHeight) / 2 + offsetY, drawWidth, drawHeight);
                ctx.restore();
            } else {
                const ratio = Math.max(canvas.width / source.width, canvas.height / source.height) * zoom;
                const drawWidth = source.width * ratio;
                const drawHeight = source.height * ratio;
                ctx.drawImage(source, (canvas.width - drawWidth) / 2 + offsetX, (canvas.height - drawHeight) / 2 + offsetY, drawWidth, drawHeight);
            }

            const edited = await canvasToFile(canvas, file.name);
            onSave(edited, {
                shape: isLogo ? shape : undefined,
                templateCode: showTemplateControls ? activeTemplate?.code : showBannerFrame ? "unsplash-banner" : undefined,
                zoom,
                offsetX,
                offsetY,
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-5xl rounded-2xl bg-base-200 p-6 shadow-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-bold">{t("title")}</h3>
                    <div className="flex gap-2">
                        <button type="button" className="btn" onClick={onCancel}>{t("cancel")}</button>
                        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
                            {saving ? t("processing") : t("useImage")}
                        </button>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
                    <div className="flex min-h-[420px] items-center justify-center rounded-xl bg-base-300 p-6">
                        {kind === "logo" ? (
                            <div className={`h-72 w-72 overflow-hidden bg-base-100 ${activeShape.className}`}>
                                <img src={previewUrl} alt={t("previewAlt")} className="h-full w-full object-cover" style={{transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`}}/>
                            </div>
                        ) : showBannerFrame ? (
                            <div className="relative aspect-video w-full max-w-3xl overflow-hidden rounded-xl bg-base-100">
                                <img src={backgroundPreviewUrl} alt={t("previewAlt")} className="h-full w-full object-cover"/>
                                <div className="absolute overflow-hidden border-2 border-primary/70 bg-black/20" style={{left: `${bannerScreen.x}%`, top: `${bannerScreen.y}%`, width: `${bannerScreen.width}%`, height: `${bannerScreen.height}%`, borderRadius: `${bannerScreen.radius ?? 0}%`}}>
                                    <img src={previewUrl} alt={t("previewAlt")} className="h-full w-full object-cover" style={{transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`}}/>
                                </div>
                            </div>
                        ) : showTemplateControls && activeTemplate?.previewPath ? (
                            <div className="relative aspect-video w-full max-w-3xl overflow-hidden rounded-xl bg-base-100">
                                <img src={activeTemplate.previewPath} alt={activeTemplate.labelEs} className="h-full w-full object-cover"/>
                                <div className="absolute overflow-hidden border-2 border-primary/70 bg-black/20" style={{left: `${activeScreen.x}%`, top: `${activeScreen.y}%`, width: `${activeScreen.width}%`, height: `${activeScreen.height}%`, borderRadius: `${activeScreen.radius ?? 0}%`}}>
                                    <img src={previewUrl} alt={t("previewAlt")} className="h-full w-full object-cover" style={{transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`}}/>
                                </div>
                            </div>
                        ) : (
                            <div className="relative aspect-video w-full max-w-3xl overflow-hidden rounded-xl bg-base-100">
                                <img src={previewUrl} alt={t("previewAlt")} className="h-full w-full object-cover" style={{transform: `translate(${offsetX}px, ${offsetY}px) scale(${zoom})`}}/>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        {kind === "logo" && (
                            <div>
                                <span className="text-sm font-semibold">{t("logoShape")}</span>
                                <div className="mt-2 grid grid-cols-2 gap-2">
                                    {logoShapes.map((item) => (
                                        <button key={item.value} type="button" className={`btn btn-sm ${shape === item.value ? "btn-primary" : "btn-outline"}`} onClick={() => setShape(item.value)}>{t(item.labelKey)}</button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {showTemplateControls && (
                            <label className="form-control">
                                <span className="label-text">{t("template")}</span>
                                <select className="select select-bordered" value={templateCode} onChange={(event) => setTemplateCode(event.target.value)}>
                                    {templates.map((template) => <option key={template.code} value={template.code}>{template.labelEs || template.code}</option>)}
                                </select>
                                {templates.length === 0 && <span className="mt-2 text-sm text-warning">{t("noTemplates")}</span>}
                            </label>
                        )}

                        <label className="form-control"><span className="label-text">{t("zoom")}</span><input type="range" min="0.5" max="2.5" step="0.05" className="range range-primary" value={zoom} onChange={(event) => setZoom(Number(event.target.value))}/></label>
                        <label className="form-control"><span className="label-text">{t("moveX")}</span><input type="range" min="-180" max="180" step="1" className="range" value={offsetX} onChange={(event) => setOffsetX(Number(event.target.value))}/></label>
                        <label className="form-control"><span className="label-text">{t("moveY")}</span><input type="range" min="-180" max="180" step="1" className="range" value={offsetY} onChange={(event) => setOffsetY(Number(event.target.value))}/></label>
                    </div>
                </div>
                <canvas ref={canvasRef} className="hidden"/>
            </div>
        </div>
    );
}




