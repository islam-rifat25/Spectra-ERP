export type NovaEventCategory =
    | "RELIGIOUS"
    | "NATIONAL"
    | "INTERNATIONAL"
    | "CULTURAL";


export interface NovaCalendarEvent {

    date:string;

    title:string;

    category:
        NovaEventCategory;

    significance:string;

    greeting:string;

}



const EVENTS_2026:
    NovaCalendarEvent[] = [


    {
        date:"2026-02-21",
        title:
            "International Mother Language Day",

        category:
            "NATIONAL",

        significance:
            "ভাষাশহীদদের স্মরণ ও মাতৃভাষার মর্যাদা রক্ষার দিন।",

        greeting:
            "মহান শহীদ দিবস ও আন্তর্জাতিক মাতৃভাষা দিবসে গভীর শ্রদ্ধা।",
    },


    {
        date:"2026-03-26",

        title:
            "Independence Day",

        category:
            "NATIONAL",

        significance:
            "বাংলাদেশের স্বাধীনতা অর্জনের ঐতিহাসিক দিন।",

        greeting:
            "মহান স্বাধীনতা ও জাতীয় দিবসের শুভেচ্ছা।",
    },


    {
        date:"2026-12-16",

        title:
            "Victory Day",

        category:
            "NATIONAL",

        significance:
            "বাংলাদেশের বিজয় অর্জনের স্মরণীয় দিন।",

        greeting:
            "মহান বিজয় দিবসের শুভেচ্ছা।",
    },


    {
        date:"2026-12-25",

        title:
            "Christmas Day",

        category:
            "RELIGIOUS",

        significance:
            "খ্রিস্টান সম্প্রদায়ের একটি গুরুত্বপূর্ণ ধর্মীয় উৎসব।",

        greeting:
            "শুভ বড়দিন। শান্তি ও আনন্দের শুভেচ্ছা।",
    },

];



export class SpectraNovaCalendarService {



    static getTodayEvent(
        date = new Date()
    ){

        const key =
            date
                .toISOString()
                .slice(0,10);


        return EVENTS_2026.find(
            event =>
                event.date === key
        )
        ??
        null;

    }




    static getMonthEvents(
        date = new Date()
    ){

        const month =
            date.getMonth()+1;


        return EVENTS_2026.filter(
            event =>
                Number(
                    event.date.slice(5,7)
                )
                ===
                month
        );

    }




    static getMonthlyGreeting(){

        const date =
            new Date();


        return {
            english:
                `Welcome to a new month. Wishing you success and happiness.`,


            bangla:
                `নতুন মাসের শুভেচ্ছা। আপনার জীবন ও কাজে সফলতা কামনা করছি।`,


            arabic:
                `নতুন হিজরি মাস কল্যাণময় হোক।`,
        };

    }




    static getNovaAnnouncement(){

        const events =
            this.getMonthEvents();


        let text =
            this.getMonthlyGreeting()
                .bangla;


        if(events.length){

            text +=
                " এই মাসের গুরুত্বপূর্ণ দিনগুলো হলো: ";


            events.forEach(
                event => {

                    text +=
                        `${event.title}. ${event.significance}. `;

                }
            );

        }


        return text;

    }

}

export default SpectraNovaCalendarService;
