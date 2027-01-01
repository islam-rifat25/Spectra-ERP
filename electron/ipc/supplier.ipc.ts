/* SPECTRA SUPPLIER MANAGEMENT V1 */

import {
    ipcMain,
} from "electron";

import {
    SupplierService,
} from "../services/supplier.service";

import {
    getAuthServiceInstance,
} from "./auth.ipc";


export function registerSupplierIPC():
    void {

    const actorId =
        () => {

            const current =
                getAuthServiceInstance()
                    .currentUser();


            const value =
                Number(
                    current?.id
                    ??
                    0
                );


            return value >
                0
                    ? value
                    : null;
        };


    ipcMain.handle(
        "suppliers:list",
        async (
            _event,
            filters
        ) => {

            return SupplierService
                .search(
                    filters ??
                    {}
                );
        }
    );


    ipcMain.handle(
        "suppliers:getById",
        async (
            _event,
            id:
                number
        ) => {

            return SupplierService
                .getById(
                    Number(
                        id
                    )
                );
        }
    );


    ipcMain.handle(
        "suppliers:create",
        async (
            _event,
            payload
        ) => {

            const id =
                SupplierService
                    .create(
                        payload,
                        actorId()
                    );


            return {
                success:
                    true,

                id,

                message:
                    "Supplier created successfully.",
            };
        }
    );


    ipcMain.handle(
        "suppliers:update",
        async (
            _event,
            id:
                number,
            payload
        ) => {

            const success =
                SupplierService
                    .update(
                        Number(
                            id
                        ),
                        payload,
                        actorId()
                    );


            return {
                success,

                message:
                    success
                        ? "Supplier updated successfully."
                        : "Supplier was not changed.",
            };
        }
    );


    ipcMain.handle(
        "suppliers:deactivate",
        async (
            _event,
            id:
                number
        ) => {

            const success =
                SupplierService
                    .deactivate(
                        Number(
                            id
                        ),
                        actorId()
                    );


            return {
                success,

                message:
                    success
                        ? "Supplier deactivated successfully."
                        : "Supplier could not be deactivated.",
            };
        }
    );


    ipcMain.handle(
        "suppliers:reactivate",
        async (
            _event,
            id:
                number
        ) => {

            const success =
                SupplierService
                    .reactivate(
                        Number(
                            id
                        ),
                        actorId()
                    );


            return {
                success,

                message:
                    success
                        ? "Supplier activated successfully."
                        : "Supplier could not be activated.",
            };
        }
    );
}