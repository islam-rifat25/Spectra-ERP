export class NovaVoiceAlertService {


    static speak(
        message:string
    ){

        try {

            if(
                typeof window !== "undefined"
            ){

                return;

            }


            console.log(
                "NOVA VOICE:",
                message
            );


        }
        catch(error){

            console.error(
                "Nova voice error:",
                error
            );

        }


    }


}


export default NovaVoiceAlertService;
