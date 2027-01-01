import {
    app,
    ipcMain,
    shell,
} from "electron";

import fs from "node:fs";
import path from "node:path";

import {
    getAuthServiceInstance,
} from "./auth.ipc";

import PartnerService
    from "../services/partner.service";

import type {
    PartnerDocumentKind,
} from "../services/partner.service";

import { getDb } from "../db/database";
import {
    readProfilePhotoDataUrl,
    saveProfilePhoto,
} from "../utils/profile-photo";


const maxDocumentBytes =
    10 * 1024 * 1024;

const allowedExtensions =
    new Set([
        ".pdf",
        ".png",
        ".jpg",
        ".jpeg",
        ".webp",
        ".doc",
        ".docx",
        ".xls",
        ".xlsx",
    ]);


function requireDocumentKind(
    value: unknown
): PartnerDocumentKind {

    if (
        value === "nid"
        ||
        value === "deed"
        ||
        value === "other"
    ) {
        return value;
    }


    throw new Error(
        "Invalid partner document type."
    );
}


export function registerPartnerIPC(): void {

    PartnerService
        .ensureSchema();

    const requireUser =
        () => {

            const user =
                getAuthServiceInstance()
                    .currentUser();


            if (!user) {
                throw new Error(
                    "Authentication is required."
                );
            }


            return user;
        };


    ipcMain.handle(
        "partners:list",
        () => {

            requireUser();
            return PartnerService.list();
        }
    );


    ipcMain.handle(
        "partners:create",
        (
            _event,
            input
        ) => {

            requireUser();
            return PartnerService.create(
                input
                ??
                {}
            );
        }
    );


    ipcMain.handle(
        "partners:update",
        (
            _event,
            id: number,
            input
        ) => {

            requireUser();
            return PartnerService.update(
                id,
                input
                ??
                {}
            );
        }
    );


    ipcMain.handle(
        "partners:uploadDocument",
        (
            _event,
            partnerId: number,
            kindValue: unknown,
            fileName: string,
            data: Uint8Array
        ) => {

            requireUser();

            const kind =
                requireDocumentKind(
                    kindValue
                );

            const id =
                Number(partnerId);


            if (!id || !PartnerService.exists(id)) {
                throw new Error(
                    "Partner not found."
                );
            }


            const bytes =
                Buffer.from(data);


            if (!bytes.byteLength) {
                throw new Error(
                    "The selected document is empty."
                );
            }


            if (bytes.byteLength > maxDocumentBytes) {
                throw new Error(
                    "Partner documents must be 10 MB or smaller."
                );
            }


            const safeName =
                path
                    .basename(
                        String(
                            fileName
                            ||
                            "document"
                        )
                    )
                    .replace(
                        /[^a-zA-Z0-9._ -]/g,
                        "_"
                    );

            const extension =
                path.extname(safeName)
                    .toLowerCase();


            if (!allowedExtensions.has(extension)) {
                throw new Error(
                    "Unsupported document type. Use PDF, image, Word or Excel files."
                );
            }


            const directory =
                path.join(
                    app.getPath("userData"),
                    "partner-documents",
                    String(id),
                    kind
                );


            fs.mkdirSync(
                directory,
                {
                    recursive:
                        true,
                }
            );


            const target =
                path.join(
                    directory,
                    `${Date.now()}-${safeName}`
                );


            fs.writeFileSync(
                target,
                bytes
            );


            PartnerService.attachDocument(
                id,
                kind,
                safeName,
                target
            );


            return {
                name:
                    safeName,
            };
        }
    );


    ipcMain.handle(
        "partners:openDocument",
        async (
            _event,
            partnerId: number,
            kindValue: unknown
        ) => {

            requireUser();

            const kind =
                requireDocumentKind(
                    kindValue
                );

            const filePath =
                PartnerService.documentPath(
                    Number(partnerId),
                    kind
                );


            if (!filePath) {
                throw new Error(
                    "No document has been uploaded for this item."
                );
            }


            const documentRoot =
                path.resolve(
                    app.getPath("userData"),
                    "partner-documents"
                );

            const resolved =
                path.resolve(filePath);


            if (
                resolved !== documentRoot
                &&
                !resolved.startsWith(
                    `${documentRoot}${path.sep}`
                )
            ) {
                throw new Error(
                    "The stored document path is not trusted."
                );
            }


            if (!fs.existsSync(resolved)) {
                throw new Error(
                    "The uploaded document file could not be found."
                );
            }


            const openError =
                await shell.openPath(
                    resolved
                );


            if (openError) {
                throw new Error(openError);
            }


            return true;
        }
    );


    ipcMain.handle(
        "partners:uploadPhoto",
        (
            _event,
            partnerId: number,
            fileName: string,
            data: Uint8Array
        ) => {
            requireUser();

            const id = Number(partnerId);

            if (!id || !PartnerService.exists(id)) {
                throw new Error("Partner not found.");
            }

            const target = saveProfilePhoto(
                "partners",
                id,
                fileName,
                data
            );

            getDb().prepare(`
                UPDATE partners
                SET profile_photo = ?,
                    updated_at = datetime('now')
                WHERE id = ?
            `).run(target, id);

            return {
                success: true,
                data_url: readProfilePhotoDataUrl(target),
            };
        }
    );


    ipcMain.handle(
        "partners:readPhoto",
        (_event, partnerId: number) => {
            requireUser();

            const row = getDb().prepare(`
                SELECT profile_photo
                FROM partners
                WHERE id = ?
                LIMIT 1
            `).get(Number(partnerId)) as {
                profile_photo?: string | null;
            } | undefined;

            return {
                data_url:
                    readProfilePhotoDataUrl(
                        row?.profile_photo
                    ),
            };
        }
    );
}


export default registerPartnerIPC;
