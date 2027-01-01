import {
    Notification,
} from "electron";


import {
    NovaComplaintIntelligenceService,
} from "./nova-complaint-intelligence.service";



export class NovaNotificationService {


    static notifyComplaintAlerts(){


        const alerts =
            NovaComplaintIntelligenceService
                .getAlerts();



        if(
            !alerts.length
        ){

            return {
                notified:0
            };

        }



        if(
            Notification.isSupported()
        ){

            alerts.forEach(
                (
                    alert:any
                ) => {


                    new Notification({

                        title:
                            "Spectra Nova",

                        body:
                            alert.message,

                    })
                    .show();


                }
            );

        }



        return {

            notified:
                alerts.length

        };


    }


}



export default NovaNotificationService;
