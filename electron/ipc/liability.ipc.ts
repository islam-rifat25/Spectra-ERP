import {
    ipcMain,
} from "electron";

import LiabilityService
    from "../services/liability.service";

import {
    TransactionBackupService,
} from "../services/transaction-backup.service";

import ReportExportService
    from "../services/report-export.service";

import {
    getAuthenticatedUser,
} from "./auth.ipc";


function currentUserId():
    number |
    null {

    const user =
        getAuthenticatedUser();


    const id =
        Number(
            user?.id
            ??
            0
        );


    return Number.isInteger(
        id
    )
    &&
    id >
    0
        ? id
        : null;
}


export function registerLiabilityIPC():
    void {

    LiabilityService
        .ensureSchema();


    ipcMain.handle(
        "liabilities:summary",
        () =>
            LiabilityService
                .summary()
    );


    ipcMain.handle(
        "liabilities:list",
        (
            _event,
            filters?:
                any
        ) =>
            LiabilityService
                .list(
                    filters
                    ??
                    {}
                )
    );


    ipcMain.handle(
        "liabilities:detail",
        (
            _event,
            id:
                number
        ) =>
            LiabilityService
                .detail(
                    Number(
                        id
                    )
                )
    );


    ipcMain.handle(
        "liabilities:ledger",
        (
            _event,
            input?:
                any
        ) =>
            LiabilityService
                .ledger(
                    input
                    ??
                    {}
                )
    );

    ipcMain.handle(
        "liabilities:saveLedger",
        (
            _event,
            input?:
                any
        ) =>
            ReportExportService
                .saveLiabilityLedger(
                    input
                    ??
                    {}
                )
    );

    ipcMain.handle(
        "liabilities:financeAccounts",
        () =>
            LiabilityService
                .financeAccounts()
    );


    ipcMain.handle(
        "liabilities:create",
        async (
            _event,
            data:
                any
        ) => {

            const result =
                await LiabilityService
                    .create(
                        data,
                        currentUserId()
                    );


            TransactionBackupService.enqueue(
                "LIABILITY_UPDATED"
            );


            return result;

        }
    );


    ipcMain.handle(
        "liabilities:add",
        async (
            _event,
            data:
                any
        ) => {

            const result =
                await LiabilityService
                    .addLiability(
                        data,
                        currentUserId()
                    );


            TransactionBackupService.enqueue(
                "LIABILITY_UPDATED"
            );


            return result;

        }
    );


    ipcMain.handle(
        "liabilities:repay",
        async (
            _event,
            data:
                any
        ) => {

            const result =
                await LiabilityService
                    .repay(
                        data,
                        currentUserId()
                    );


            TransactionBackupService.enqueue(
                "LIABILITY_UPDATED"
            );


            return result;

        }
    );


    ipcMain.handle(
        "liabilities:update",
        async (
            _event,
            id:
                number,
            data:
                any
        ) => {

            const result =
                await LiabilityService
                    .update(
                        Number(
                            id
                        ),
                        data,
                        currentUserId()
                    );


            TransactionBackupService.enqueue(
                "LIABILITY_UPDATED"
            );


            return result;

        }
    );


    ipcMain.handle(
        "liabilities:close",
        async (
            _event,
            id:
                number
        ) => {

            const result =
                await LiabilityService
                    .close(
                        Number(
                            id
                        ),
                        currentUserId()
                    );


            TransactionBackupService.enqueue(
                "LIABILITY_UPDATED"
            );


            return result;

        }
    );
}


export default registerLiabilityIPC;
