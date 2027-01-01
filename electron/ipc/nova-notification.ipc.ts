import {
    ipcMain,
} from "electron";


import {
    NovaNotificationService,
} from "../services/nova-notification.service";



export function registerNovaNotificationIPC():
void {


    ipcMain.handle(
        "nova:notifyComplaintAlerts",
        async () => {


            return NovaNotificationService
                .notifyComplaintAlerts();


        }
    );


}
