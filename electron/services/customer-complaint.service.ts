import {
    getDb,
} from "../db/database";


export interface CustomerComplaintInput {

    customerId:number;

    productId?:number;

    complaintType:string;

    problemCategory?:string;

    description?:string;

    responsiblePerson?:string;

    location?:string;

    imagePath?:string;

    priority?:
        | "LOW"
        | "MEDIUM"
        | "HIGH";

    createdBy?:number;

}



export class CustomerComplaintService {



    static createComplaint(
        input:CustomerComplaintInput
    ){

        const db =
            getDb();



        const result =
            db.prepare(`

                INSERT INTO customer_complaints

                (

                    customer_id,

                    product_id,

                    complaint_type,

                    problem_category,

                    description,

                    responsible_person,

                    location,

                    image_path,

                    priority,

                    status,

                    created_by

                )

                VALUES

                (?,?,?,?,?,?,?,?,?,?,?)

            `)
            .run(

                input.customerId,

                input.productId || null,

                input.complaintType,

                input.problemCategory || "",

                input.description || "",

                input.responsiblePerson || "",

                input.location || "",

                input.imagePath || "",

                input.priority || "MEDIUM",

                "OPEN",

                input.createdBy || null

            );



        return {

            success:true,

            id:
                result.lastInsertRowid,

        };

    }





    static getComplaints(){


        return getDb()
            .prepare(`

                SELECT *

                FROM customer_complaints

                ORDER BY created_at DESC

            `)
            .all();

    }





    static getCustomerComplaints(
        customerId:number
    ){


        return getDb()
            .prepare(`

                SELECT *

                FROM customer_complaints

                WHERE customer_id = ?

                ORDER BY created_at DESC

            `)
            .all(
                customerId
            );

    }





    static updateComplaintStatus(
        id:number,
        status:string,
        solution?:string
    ){


        const closed =
            status === "CLOSED"
            ?
            new Date().toISOString()
            :
            null;



        getDb()
            .prepare(`

                UPDATE customer_complaints

                SET

                    status = ?,

                    solution = ?,

                    updated_at = datetime('now'),

                    closed_at = ?

                WHERE id = ?

            `)
            .run(

                status,

                solution || "",

                closed,

                id

            );



        return {

            success:true,

        };

    }





    static getOpenComplaints(){


        return getDb()
            .prepare(`

                SELECT *

                FROM customer_complaints

                WHERE status != 'CLOSED'

                ORDER BY

                    priority DESC,

                    created_at DESC

            `)
            .all();

    }





    static getComplaintSummary(){


        return getDb()
            .prepare(`

                SELECT


                    COUNT(*) AS total,


                    SUM(
                        CASE
                            WHEN status != 'CLOSED'
                            THEN 1
                            ELSE 0
                        END
                    ) AS open_count,


                    SUM(
                        CASE
                            WHEN priority = 'HIGH'
                            THEN 1
                            ELSE 0
                        END
                    ) AS high_priority



                FROM customer_complaints


            `)
            .get();

    }


}


export default CustomerComplaintService;
