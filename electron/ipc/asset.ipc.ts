import { ipcMain } from "electron";

import { getAuthServiceInstance } from "./auth.ipc";
import { AssetService } from "../services/asset.service";


/* ===========================================================
   ASSET REGISTER IPC

   Every route verifies the main-process session. Mutations use
   the authenticated user ID; renderer-provided user IDs are never
   trusted. Assets are deactivated or disposed, never hard-deleted.
=========================================================== */

export function registerAssetIpc(): void {

    const assetService = new AssetService();

    const requireUser = () => {

        const user =
            getAuthServiceInstance()
                .currentUser();

        if (!user || !Number(user.id)) {
            throw new Error("Authenticated user required.");
        }

        return user;
    };


    ipcMain.handle(
        "assets:nextCode",
        async () => {
            requireUser();
            return assetService.nextCode();
        }
    );


    ipcMain.handle(
        "assets:categories",
        async () => {
            requireUser();
            return assetService.categories();
        }
    );


    ipcMain.handle(
        "assets:createCategory",
        async (_event, input) => {
            requireUser();
            return assetService.createCategory(input ?? {});
        }
    );


    ipcMain.handle(
        "assets:create",
        async (_event, asset) => {

            const user = requireUser();

            return assetService.create(
                asset ?? {},
                Number(user.id)
            );
        }
    );


    ipcMain.handle(
        "assets:update",
        async (_event, id: number, asset) => {

            const user = requireUser();

            return assetService.update(
                Number(id),
                asset ?? {},
                Number(user.id)
            );
        }
    );


    ipcMain.handle(
        "assets:deactivate",
        async (_event, id: number) => {

            const user = requireUser();

            return assetService.deactivate(
                Number(id),
                Number(user.id)
            );
        }
    );


    // Backward-compatible channel. It intentionally performs a
    // recoverable deactivation instead of a database DELETE.
    ipcMain.handle(
        "assets:delete",
        async (_event, id: number) => {

            const user = requireUser();

            return assetService.deactivate(
                Number(id),
                Number(user.id)
            );
        }
    );


    ipcMain.handle(
        "assets:dispose",
        async (_event, input) => {

            const user = requireUser();

            return assetService.dispose(
                input ?? {},
                Number(user.id)
            );
        }
    );


    ipcMain.handle(
        "assets:getById",
        async (_event, id: number) => {
            requireUser();
            return assetService.getById(Number(id));
        }
    );


    ipcMain.handle(
        "assets:list",
        async (_event, filters) => {
            requireUser();
            return assetService.list(filters ?? {});
        }
    );


    ipcMain.handle(
        "assets:search",
        async (_event, keyword: string) => {
            requireUser();
            return assetService.search(String(keyword ?? ""));
        }
    );


    ipcMain.handle(
        "assets:summary",
        async () => {
            requireUser();
            return assetService.summary();
        }
    );
}
