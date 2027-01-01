import ExpenseDocumentService from "../services/expense-document.service";
import {
    ipcMain,
} from "electron";

import ExpenseService from "../services/expense.service";
import {
    TransactionBackupService,
} from "../services/transaction-backup.service";

import {
    getAuthServiceInstance,
} from "./auth.ipc";


export function registerExpenseIPC():
    void {

    ExpenseService
        .ensureSchema();


    const actorId =
        () => {

            const actor =
                getAuthServiceInstance()
                    .currentUser();

            if (!actor || !Number(actor.id)) {
                throw new Error(
                    "Authentication required."
                );
            }


            return Number(actor.id);
        };


    ipcMain.handle(
        "expenses:nextNumber",
        () => {

            return ExpenseService
                .nextNumber();
        }
    );


    ipcMain.handle(
        "expenses:categories",
        () => {

            return ExpenseService
                .categories();
        }
    );


    ipcMain.handle(
        "expenses:bankAccounts",
        () => {

            return ExpenseService
                .bankAccounts();
        }
    );


    ipcMain.handle(
        "expenses:mobileAccounts",
        () => {

            return ExpenseService
                .mobileAccounts();
        }
    );


    ipcMain.handle(
        "expenses:list",
        (
            _event,
            filters:
                any
        ) => {

            return ExpenseService
                .list(
                    filters
                    ||
                    {}
                );
        }
    );


    ipcMain.handle(
        "expenses:summary",
        () => {

            return ExpenseService
                .summary();
        }
    );


    ipcMain.handle(
        "expenses:create",
        async (
            _event,
            data:
                any
        ) => {

            const expense =
                ExpenseService
                    .create(
                        {
                            ...data,
                            created_by: actorId(),
                            updated_by: actorId(),
                        }
                    );

            const expenseId =
                Number(
                    (expense as any)?.id
                    ??
                    expense
                );

            await ExpenseDocumentService
                .save(
                    expenseId
                );


            TransactionBackupService.enqueue(
                "EXPENSE_CREATED"
            );


            return expense;
        }
    );


    ipcMain.handle(
        "expenses:update",
        async (
            _event,
            id:
                number,

            data:
                any
        ) => {

            const expense =
                ExpenseService
                    .update(
                        Number(
                            id
                        ),
                        {
                            ...data,
                            updated_by: actorId(),
                        }
                    );

            const expenseId =
                Number(
                    (expense as any)?.id
                    ??
                    id
                );

            await ExpenseDocumentService
                .save(
                    expenseId
                );


            TransactionBackupService.enqueue(
                "EXPENSE_UPDATED"
            );


            return expense;
        }
    );


    ipcMain.handle(
        "expenses:delete",
        (
            _event,
            id:
                number
        ) => {

            return ExpenseService
                .remove(
                    Number(
                        id
                    ),
                    actorId()
                );
        }
    );


    ipcMain.handle(
        "expenses:saveReceipt",
        (
            _event,
            data:
                any
        ) => {

            return ExpenseService
                .saveReceipt(
                    data
                );
        }
    );
}
