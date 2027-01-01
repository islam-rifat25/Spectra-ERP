
import {
    NovaComplaintIntelligenceService,
} from "./nova-complaint-intelligence.service";


import {
    NovaNotificationService,
} from "./nova-notification.service";



export function startNovaComplaintAutoTrigger(){

    
    const run = () => {


        try {


            NovaComplaintIntelligenceService
                .analyzeComplaints();



            NovaNotificationService
                .notifyComplaintAlerts();


        }
        catch(error){

            console.error(
                "Nova complaint auto trigger error:",
                error
            );

        }


    };



    run();



    setInterval(
        run,
        30 * 60 * 1000
    );


}

