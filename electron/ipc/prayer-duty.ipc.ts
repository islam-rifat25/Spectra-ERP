import {
    ipcMain,
} from "electron";

import PrayerDutyService, {
    PrayerName,
} from "../services/prayer-duty.service";

import {
    getCurrentAuthenticatedUser,
} from "./auth.ipc";


function currentUser() {

    const user =
        getCurrentAuthenticatedUser();

    if (!user) {
        throw new Error(
            "Authentication is required."
        );
    }

    return user;
}


export function registerPrayerDutyIPC():
    void {

    PrayerDutyService
        .ensureSchema();


    ipcMain.handle(
        "prayer-duty:today",
        async () => {

            return PrayerDutyService
                .getToday();
        }
    );


    ipcMain.handle(
        "prayer-duty:context",
        async () => {

            return PrayerDutyService
                .context(
                    currentUser()
                );
        }
    );


    ipcMain.handle(
        "prayer-duty:clockIn",
        async () => {

            return PrayerDutyService
                .clockIn(
                    currentUser()
                );
        }
    );


    ipcMain.handle(
        "prayer-duty:clockOut",
        async () => {

            return PrayerDutyService
                .clockOut(
                    currentUser()
                );
        }
    );


    ipcMain.handle(
        "prayer-duty:confirmPrayer",
        async (
            _event,
            prayerName:
                PrayerName
        ) => {

            return PrayerDutyService
                .confirmPrayer(
                    currentUser(),
                    prayerName
                );
        }
    );
}
