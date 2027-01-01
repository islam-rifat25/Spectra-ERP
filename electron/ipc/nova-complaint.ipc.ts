import {
    ipcMain,
} from "electron";


import {
    NovaComplaintIntelligenceService,
} from "../services/nova-complaint-intelligence.service";



export function registerNovaComplaintIPC():

void {


    ipcMain.handle(
        "nova:analyzeComplaints",
        async () => {


            return NovaComplaintIntelligenceService
                .analyzeComplaints();


        }
    );




    ipcMain.handle(
        "nova:getComplaintAlerts",
        async () => {


            return NovaComplaintIntelligenceService
                .getAlerts();


        }
    );




    ipcMain.handle(
        "nova:markComplaintAlertRead",
        async (
            _event,
            id:number
        ) => {


            return NovaComplaintIntelligenceService
                .markAlertRead(
                    Number(id)
                );


        }
    );


}
