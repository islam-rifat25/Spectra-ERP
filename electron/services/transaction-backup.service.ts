import {
    BackupManagerService,
} from "./backup-manager.service";


type BackupEvent =
    | "INVOICE_CREATED"
    | "PAYMENT_RECEIVED"
    | "EXPENSE_CREATED"
    | "EXPENSE_UPDATED"
    | "PURCHASE_CREATED"
    | "PAYROLL_FINALIZED"
    | "LIABILITY_UPDATED"
    | "JOURNAL_POSTED";


let queue: BackupEvent[] = [];

let processing = false;

let lastBackupAt = 0;



export class TransactionBackupService {



    static enqueue(
        event: BackupEvent
    ): void {


        queue.push(event);


        console.log(
            "TRANSACTION BACKUP QUEUED:",
            event
        );


        void this.process();

    }




    private static async process(): Promise<void> {


        if (processing) {
            return;
        }


        if (!queue.length) {
            return;
        }


        processing = true;


        try {


            const event =
                queue.shift();


            if (!event) {
                return;
            }


            const now =
                Date.now();



            /*
             * Avoid multiple backups
             * within 30 seconds
             */

            if (
                now - lastBackupAt
                <
                30000
            ) {

                console.log(
                    "TRANSACTION BACKUP SKIPPED:",
                    event
                );

                return;

            }



            await BackupManagerService
                .createFullBackup();



            lastBackupAt =
                now;



            console.log(
                "TRANSACTION BACKUP CREATED:",
                event
            );


        }
        catch(error) {


            console.error(
                "TRANSACTION BACKUP FAILED",
                error
            );


        }
        finally {


            processing = false;


            if (queue.length) {

                void this.process();

            }

        }

    }



}
