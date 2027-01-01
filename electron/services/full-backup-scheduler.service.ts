import {
    BackupManagerService,
} from "./backup-manager.service";


let timer: NodeJS.Timeout | null = null;

let lastBackupDate = "";


function todayKey(): string {

    return new Date()
        .toISOString()
        .slice(0, 10);

}



function isMidnight(): boolean {

    const now =
        new Date();

    return (
        now.getHours() === 0
        &&
        now.getMinutes() === 0
    );

}



export function startFullBackupScheduler(): void {


    if (timer) {
        return;
    }


    timer =
        setInterval(
            async () => {


                if (!isMidnight()) {
                    return;
                }


                const today =
                    todayKey();


                if (
                    lastBackupDate === today
                ) {
                    return;
                }


                try {

                    await BackupManagerService
                        .createFullBackup();


                    lastBackupDate =
                        today;


                    console.log(
                        "MIDNIGHT FULL BACKUP CREATED"
                    );

                }
                catch(error) {

                    console.error(
                        "MIDNIGHT BACKUP FAILED",
                        error
                    );

                }


            },
            60 * 1000
        );


    console.log(
        "FULL BACKUP SCHEDULER STARTED"
    );

}
