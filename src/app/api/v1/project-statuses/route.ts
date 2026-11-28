import {requireAuth} from "@/lib/auth/sessionUtils";
import prisma from "@/lib/prisma";
import {NextRequest, NextResponse} from "next/server";

function activeWhere(req: NextRequest) {
    return req.nextUrl.searchParams.get("all") === "true" ? {deleted: false} : {active: true, deleted: false};
}

async function parseBody(req: NextRequest) {
    const body = await req.json() as Partial<{code: string; labelEs: string; labelEn: string; icon: string; sortOrder: number; active: boolean}>;
    return {
        code: body.code?.trim(),
        labelEs: body.labelEs?.trim(),
        labelEn: body.labelEn?.trim(),
        icon: body.icon?.trim() || null,
        sortOrder: Number(body.sortOrder ?? 0),
        active: body.active ?? true,
    };
}

export async function GET(req: NextRequest) {
    const {response} = await requireAuth();
    if (response) return response;

    const options = await prisma.projectStatusOption.findMany({
        where: activeWhere(req),
        orderBy: [{sortOrder: "asc"}, {labelEs: "asc"}],
    });

    return NextResponse.json({success: true, message: "Project statuses fetched successfully", options});
}

export async function POST(req: NextRequest) {
    const {response} = await requireAuth();
    if (response) return response;

    const data = await parseBody(req);
    if (!data.code || !data.labelEs || !data.labelEn) {
        return NextResponse.json({success: false, message: "Código, etiqueta ES y etiqueta EN son obligatorios"}, {status: 400});
    }

    const option = await prisma.projectStatusOption.create({data: {code: data.code, labelEs: data.labelEs, labelEn: data.labelEn, icon: data.icon, sortOrder: data.sortOrder, active: data.active}});
    return NextResponse.json({success: true, message: "Project status created successfully", option}, {status: 201});
}

