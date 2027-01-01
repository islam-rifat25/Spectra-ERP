import {
    getDb,
} from "../db/database";



export class CustomerComplaintProductService {


    static getProductsByCustomer(
        customerId:number
    ){


        return getDb()
            .prepare(`

                SELECT

                    ji.id,

                    ji.product_name,

                    ji.description,

                    ji.job_id,


                    j.job_number


                FROM job_items ji


                INNER JOIN jobs j

                    ON j.id = ji.job_id


                WHERE

                    j.customer_id = ?


                ORDER BY

                    ji.id DESC


            `)
            .all(
                customerId
            );


    }


}



export default CustomerComplaintProductService;
