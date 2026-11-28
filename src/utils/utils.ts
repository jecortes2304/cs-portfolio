import {createHash} from "node:crypto";

export const hashPassword = (string: string) => {
    return createHash("sha256").update(string).digest("hex");
};
