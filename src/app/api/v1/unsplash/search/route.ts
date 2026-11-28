import {requireAuth} from "@/lib/auth/sessionUtils";
import {NextRequest, NextResponse} from "next/server";

type UnsplashPhoto = {
    id: string;
    alt_description: string | null;
    urls: {
        small: string;
        regular: string;
    };
    user: {
        name: string;
    };
};

export async function GET(req: NextRequest) {
    const {response} = await requireAuth();
    if (response) return response;

    const accessKey = process.env.UNSPLASH_ACCESS_KEY;
    if (!accessKey) {
        return NextResponse.json({
            success: true,
            message: "Unsplash is not configured",
            photos: [],
            configured: false,
        });
    }

    const query = new URL(req.url).searchParams.get("query")?.trim();
    if (!query) {
        return NextResponse.json({
            success: true,
            message: "Empty query",
            photos: [],
            configured: true,
        });
    }

    const res = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=12`, {
        headers: {
            Authorization: `Client-ID ${accessKey}`,
        },
        cache: "no-store",
    });

    if (!res.ok) {
        return NextResponse.json({
            success: false,
            message: "Unable to fetch Unsplash photos",
            photos: [],
            configured: true,
        }, {status: 502});
    }

    const data = await res.json() as {results: UnsplashPhoto[]};
    const photos = data.results.map((photo) => ({
        id: photo.id,
        description: photo.alt_description ?? "Unsplash image",
        smallUrl: photo.urls.small,
        regularUrl: photo.urls.regular,
        authorName: photo.user.name,
    }));

    return NextResponse.json({
        success: true,
        message: "Unsplash photos fetched successfully",
        photos,
        configured: true,
    });
}
