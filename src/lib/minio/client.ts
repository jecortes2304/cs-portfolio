import {Client} from "minio";

function normalizeEndpoint(value: string) {
    return value.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

const endPoint = normalizeEndpoint(process.env.MINIO_ENDPOINT || "");
const port = Number(process.env.MINIO_PORT || 9000);
const useSSL = process.env.MINIO_USE_SSL === "true";
const accessKey = process.env.MINIO_ACCESS_KEY || "";
const secretKey = process.env.MINIO_SECRET_KEY || "";

export const minioClient = new Client({
    endPoint,
    port,
    useSSL,
    accessKey,
    secretKey,
});
