import {
    getDb,
} from "../db/database";


export type CustomerRiskLevel =
    | "LOW"
    | "MEDIUM"
    | "HIGH";



export class CustomerIntelligenceService {



    static analyzeCustomers(){


        const db =
            getDb();



        const customers =
            db.prepare(`
                SELECT

                    id,

                    name,

                    mobile AS phone

                FROM customers

            `)
            .all();



        const results =
            customers.map(
                (
                    customer:any
                ) => {


                    const invoice =
                        db.prepare(`
                            SELECT

                                MAX(invoice_date) AS last_date

                            FROM invoices

                            WHERE customer_id = ?

                        `)
                        .get(
                            customer.id
                        ) as any;



                    const due =
                        db.prepare(`
                            SELECT

                                COALESCE(
                                    SUM(due_amount),
                                    0
                                ) AS amount

                            FROM invoices

                            WHERE customer_id = ?
                              AND LOWER(COALESCE(status, '')) <> 'cancelled'

                        `)
                        .get(
                            customer.id
                        ) as any;



                    const lastDate =
                        invoice?.last_date
                        ??
                        null;



                    const dueAmount =
                        Number(
                            due?.amount
                            ||
                            0
                        );



                    const daysInactive =
                        lastDate
                        ?

                        Math.floor(
                            (
                                Date.now()
                                -
                                new Date(
                                    lastDate
                                ).getTime()
                            )
                            /
                            86400000
                        )

                        :

                        999;



                    let risk:
                        CustomerRiskLevel =
                        "LOW";



                    if(
                        daysInactive > 60
                        ||
                        dueAmount > 100000
                    ){

                        risk =
                            "HIGH";

                    }

                    else if(
                        daysInactive > 30
                    ){

                        risk =
                            "MEDIUM";

                    }



                    return {

                        customerId:
                            customer.id,

                        customerName:
                            customer.name,

                        phone:
                            customer.phone,

                        lastOrderDate:
                            lastDate,

                        dueAmount,

                        inactiveDays:
                            daysInactive,

                        riskLevel:
                            risk,

                    };


                }
            );



        return results;

    }




    static generateFollowups(){

        const db =
            getDb();


        const customers =
            this.analyzeCustomers();



        const insert =
            db.prepare(`
                INSERT INTO customer_followup_alerts

                (
                    customer_id,
                    customer_name,
                    phone,
                    last_order_date,
                    due_amount,
                    risk_level,
                    status
                )

                VALUES
                (?,?,?,?,?,?,?)
            `);



        customers
            .filter(
                item =>
                    item.riskLevel !== "LOW"
            )
            .forEach(
                item => {

                    insert.run(

                        item.customerId,

                        item.customerName,

                        item.phone,

                        item.lastOrderDate,

                        item.dueAmount,

                        item.riskLevel,

                        "OPEN"

                    );

                }
            );



        return customers;

    }




    static getCustomerHealth(){

        return this
            .analyzeCustomers();

    }


}


export default CustomerIntelligenceService;
