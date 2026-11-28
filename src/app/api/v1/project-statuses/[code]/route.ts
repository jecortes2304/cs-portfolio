import {requireAuth} from "@/lib/auth/sessionUtils";
import prisma from "@/lib/prisma";
import {NextRequest, NextResponse} from "next/server";

function parseCode(value: string) {
    const code = decodeURIComponent(value).trim();
    return code.length > 0 ? code : null;
}

async function parseBody(req: NextRequest) {
    const body = await req.json() as Partial<{labelEs: string; labelEn: string; icon: string; sortOrder: number; active: boolean}>;
    return {
        labelEs: body.labelEs?.trim(),
        labelEn: body.labelEn?.trim(),
        icon: body.icon?.trim() || null,
        sortOrder: Number(body.sortOrder ?? 0),
        active: body.active ?? true,
    };
}

export async function PUT(req: NextRequest, context: {params: Promise<{code: string}>}) {
    const {response} = await requireAuth();
    if (response) return response;

    const routeParams = await context.params;
    const code = parseCode(routeParams.code);
    if (!code) return NextResponse.json({success: false, message: "Código no válido"}, {status: 400});

    const data = await parseBody(req);
    if (!data.labelEs || !data.labelEn) {
        return NextResponse.json({success: false, message: "Etiqueta ES y etiqueta EN son obligatorias"}, {status: 400});
    }

    const option = await prisma.projectStatusOption.update({where: {code}, data});
    return NextResponse.json({success: true, message: "Project status updated successfully", option});
}

export async function DELETE(_req: NextRequest, context: {params: Promise<{code: string}>}) {
    const {response} = await requireAuth();
    if (response) return response;

    const routeParams = await context.params;
    const code = parseCode(routeParams.code);
    if (!code) return NextResponse.json({success: false, message: "Código no válido"}, {status: 400});

    const projects = await prisma.project.count({where: {status: code, deleted: false}});
    if (projects > 0) {
        const option = await prisma.projectStatusOption.update({where: {code}, data: {active: false}});
        return NextResponse.json({success: true, message: "Project status deactivated because it is in use", option});
    }

    const option = await prisma.projectStatusOption.update({where: {code}, data: {deleted: true, active: false}});
    return NextResponse.json({success: true, message: "Project status deleted successfully", option});
}
