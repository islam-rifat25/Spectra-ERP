import {
    getDb,
} from "../db/database";



export class NovaComplaintIntelligenceService {



    static generateAlert(
        complaintId:number,
        customerId:number,
        type:string,
        severity:string,
        message:string
    ): boolean {

        const db = getDb();

        const existing = db.prepare(`

            SELECT id

            FROM nova_complaint_alerts

            WHERE complaint_id = ?

              AND alert_type = ?

            LIMIT 1

        `).get(
            complaintId,
            type
        ) as { id?: number } | undefined;

        if (existing?.id) {
            return false;
        }

        db
            .prepare(`

                INSERT INTO nova_complaint_alerts

                (
                    complaint_id,
                    customer_id,
                    alert_type,
                    severity,
                    message
                )

                VALUES

                (?,?,?,?,?)

            `)
            .run(

                complaintId,

                customerId,

                type,

                severity,

                message

            );

        return true;

    }





    static analyzeComplaints(){


        const db =
            getDb();



        const complaints =
            db.prepare(`

                SELECT *

                FROM customer_complaints

                WHERE status != 'CLOSED'

            `)
            .all() as any[];




        const alerts:any[] = [];



        for(
            const complaint
            of complaints
        ){


            if(
                complaint.priority === "HIGH"
            ){

                const created = this.generateAlert(

                    complaint.id,

                    complaint.customer_id,

                    "HIGH_PRIORITY",

                    "HIGH",

                    "High priority customer complaint requires attention."

                );


                if (created) {
                    alerts.push(
                        complaint.id
                    );
                }

            }




            const createdAtMs = complaint.created_at
                ? new Date(complaint.created_at).getTime()
                : NaN;

            const days = Number.isFinite(createdAtMs)
                ? Math.floor((Date.now() - createdAtMs) / 86400000)
                : 0;



            if(
                days > 3
                &&
                complaint.status === "OPEN"
            ){

                const created = this.generateAlert(

                    complaint.id,

                    complaint.customer_id,

                    "OLD_PENDING",

                    "MEDIUM",

                    "Customer complaint has been pending for more than 3 days."

                );


                if (created) {
                    alerts.push(
                        complaint.id
                    );
                }

            }


        }



        return {

            generated:
                alerts.length,

            alerts

        };

    }





    static getAlerts(){

        return getDb()
            .prepare(`

                SELECT *

                FROM nova_complaint_alerts

                WHERE is_read = 0

                ORDER BY created_at DESC

            `)
            .all();

    }





    static markAlertRead(
        id:number
    ){

        getDb()
            .prepare(`

                UPDATE nova_complaint_alerts

                SET is_read = 1

                WHERE id = ?

            `)
            .run(
                id
            );


        return {
            success:true
        };

    }



}


export default NovaComplaintIntelligenceService;
