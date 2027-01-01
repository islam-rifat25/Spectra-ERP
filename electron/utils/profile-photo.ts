import { app } from "electron";
import fs from "node:fs";
import path from "node:path";


const MAX_PHOTO_BYTES =
    2 * 1024 * 1024;


const MIME_BY_EXTENSION:
    Record<string, string> = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
    };


function matchesImageSignature(
    extension: string,
    bytes: Buffer
): boolean {
    if (
        extension === ".jpg"
        || extension === ".jpeg"
    ) {
        return (
            bytes.length >= 3
            && bytes[0] === 0xff
            && bytes[1] === 0xd8
            && bytes[2] === 0xff
        );
    }

    if (extension === ".png") {
        return (
            bytes.length >= 8
            && bytes.subarray(0, 8).equals(
                Buffer.from([
                    0x89, 0x50, 0x4e, 0x47,
                    0x0d, 0x0a, 0x1a, 0x0a,
                ])
            )
        );
    }

    if (extension === ".webp") {
        return (
            bytes.length >= 12
            && bytes.subarray(0, 4).toString("ascii") === "RIFF"
            && bytes.subarray(8, 12).toString("ascii") === "WEBP"
        );
    }

    return false;
}


function photoRoot(): string {
    return path.resolve(
        app.getPath("userData"),
        "profile-photos"
    );
}


function trustedPhotoPath(
    filePath: string
): string {
    const root = photoRoot();
    const resolved = path.resolve(filePath);

    if (
        resolved !== root
        && !resolved.startsWith(
            `${root}${path.sep}`
        )
    ) {
        throw new Error(
            "The stored profile-photo path is not trusted."
        );
    }

    return resolved;
}


export function saveProfilePhoto(
    owner: "users" | "employees" | "partners",
    ownerId: number,
    fileName: string,
    data: Uint8Array
): string {
    const id = Number(ownerId);

    if (!Number.isInteger(id) || id <= 0) {
        throw new Error("Invalid profile-photo owner.");
    }

    const bytes = Buffer.from(data);

    if (!bytes.byteLength) {
        throw new Error("The selected photo is empty.");
    }

    if (bytes.byteLength > MAX_PHOTO_BYTES) {
        throw new Error(
            "Profile photos must be 2 MB or smaller."
        );
    }

    const extension = path
        .extname(String(fileName || ""))
        .toLowerCase();

    if (!MIME_BY_EXTENSION[extension]) {
        throw new Error(
            "Use a PNG, JPG, JPEG or WEBP profile photo."
        );
    }

    if (!matchesImageSignature(extension, bytes)) {
        throw new Error(
            "The selected file is not a valid PNG, JPG or WEBP image."
        );
    }

    const directory = path.join(
        photoRoot(),
        owner,
        String(id)
    );

    fs.mkdirSync(directory, { recursive: true });

    for (const entry of fs.readdirSync(directory)) {
        const existing = path.join(directory, entry);

        try {
            if (fs.statSync(existing).isFile()) {
                fs.unlinkSync(existing);
            }
        }
        catch {
            // A stale photo never blocks the new upload.
        }
    }

    const target = path.join(
        directory,
        `profile-${Date.now()}${extension}`
    );

    fs.writeFileSync(target, bytes, {
        flag: "wx",
        mode: 0o600,
    });

    return target;
}


export function readProfilePhotoDataUrl(
    storedPath: unknown
): string | null {
    const filePath = String(storedPath ?? "").trim();

    if (!filePath) {
        return null;
    }

    try {
        const resolved = trustedPhotoPath(filePath);
        const extension = path
            .extname(resolved)
            .toLowerCase();
        const mime = MIME_BY_EXTENSION[extension];

        if (!mime || !fs.existsSync(resolved)) {
            return null;
        }

        const stat = fs.statSync(resolved);

        if (
            !stat.isFile()
            || stat.size <= 0
            || stat.size > MAX_PHOTO_BYTES
        ) {
            return null;
        }

        return `data:${mime};base64,${fs
            .readFileSync(resolved)
            .toString("base64")}`;
    }
    catch {
        return null;
    }
}
