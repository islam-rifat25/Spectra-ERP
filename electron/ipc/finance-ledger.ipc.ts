import {
    ipcMain,
} from "electron";

import {
    ensureFinanceLedgerSchema,
    getFinanceLedgerSummary,
    listFinanceLedgerAccounts,
    listFinanceLedgerEntries,
} from "../services/finance-ledger.service";

/* ============================================================
   SPECTRA FINANCE LEDGER IPC V1
============================================================ */


export function registerFinanceLedgerIPC():
    void {

    /*
       Running this here means every active company database
       automatically receives the ledger schema when ERP starts.
    */

    ensureFinanceLedgerSchema();


    ipcMain.handle(
        "finance:ledger:summary",
        async () =>
            getFinanceLedgerSummary()
    );


    ipcMain.handle(
        "finance:ledger:accounts",
        async () =>
            listFinanceLedgerAccounts()
    );


    ipcMain.handle(
        "finance:ledger:entries",
        async (
            _event,
            payload
        ) =>
            listFinanceLedgerEntries(
                Number(
                    payload?.ledgerAccountId
                ),

                Number(
                    payload?.limit
                    ||
                    250
                )
            )
    );


    ipcMain.handle(
        "finance:ledger:reconcile",
        async () => {

            ensureFinanceLedgerSchema();

            return {
                success:
                    true,

                summary:
                    getFinanceLedgerSummary(),
            };
        }
    );


    console.log(
        "FINANCE LEDGER IPC REGISTERED"
    );
}