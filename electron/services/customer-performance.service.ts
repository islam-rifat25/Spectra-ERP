import {
    getDb,
} from "../db/database";
import { CustomerAdvanceReceiptService } from "./customer-advance-receipt.service";


export class CustomerPerformanceService {


    static scoreRange(
        value:number
    ){

        if(value >= 80){
            return 5;
        }

        if(value >= 60){
            return 4;
        }

        if(value >= 40){
            return 3;
        }

        if(value >= 20){
            return 2;
        }

        return 1;

    }



    static analyzeCustomer(
        customerId:number
    ){

        const db =
            getDb();



        const customer =
            db.prepare(`
                SELECT
                    id,
                    name
                FROM customers
                WHERE id = ?
            `)
            .get(
                customerId
            ) as any;



        if(!customer){

            throw new Error(
                "Customer not found."
            );

        }



        const invoiceData =
            db.prepare(`
                SELECT

                    COUNT(*) AS orders,

                    COALESCE(
                        SUM(total_amount),
                        0
                    ) AS amount

                FROM invoices

                WHERE customer_id = ?

            `)
            .get(
                customerId
            ) as any;




        CustomerAdvanceReceiptService.ensureSchema();

        const paymentData =
            db.prepare(`
                SELECT
                    COALESCE((
                        SELECT SUM(ip.amount)
                        FROM invoice_payments ip
                        JOIN invoices inv ON inv.id = ip.invoice_id
                        WHERE inv.customer_id = ?
                          AND LOWER(COALESCE(inv.status, '')) <> 'cancelled'
                    ), 0)
                    +
                    COALESCE((
                        SELECT SUM(car.amount)
                        FROM customer_advance_receipts car
                        WHERE car.customer_id = ?
                    ), 0) AS paid
            `)
            .get(
                customerId,
                customerId
            ) as any;



        const orders =
            Number(
                invoiceData?.orders || 0
            );


        const amount =
            Number(
                invoiceData?.amount || 0
            );


        const paid =
            Number(
                paymentData?.paid || 0
            );



        const workScore =
            this.scoreRange(
                orders * 10
            );


        const amountScore =
            this.scoreRange(
                amount / 1000
            );


        const frequencyScore =
            this.scoreRange(
                orders * 8
            );



        const paymentScore =
            amount > 0
            ?

            this.scoreRange(
                (paid / amount) * 100
            )

            :

            1;



        const growthScore =
            frequencyScore;



        const finalScore =
            Number(
                (
                    workScore * .25
                    +
                    amountScore * .25
                    +
                    frequencyScore * .20
                    +
                    paymentScore * .20
                    +
                    growthScore * .10
                )
                .toFixed(2)
            );



        const summary =
            `Customer ${customer.name} performance score is ${finalScore}/5.`;



        return {

            customerId,

            customerName:
                customer.name,


            workScore,

            amountScore,

            frequencyScore,

            paymentScore,

            growthScore,


            finalScore,


            summary,

        };

    }




    static saveScore(
        customerId:number
    ){

        const result =
            this.analyzeCustomer(
                customerId
            );


        const db =
            getDb();


        db.prepare(`
            INSERT INTO customer_performance_scores

            (
                customer_id,
                work_score,
                amount_score,
                frequency_score,
                payment_score,
                growth_score,
                final_score,
                analysis_summary
            )

            VALUES
            (?,?,?,?,?,?,?,?)

        `)
        .run(

            result.customerId,

            result.workScore,

            result.amountScore,

            result.frequencyScore,

            result.paymentScore,

            result.growthScore,

            result.finalScore,

            result.summary

        );


        return result;

    }




    static calculateAllCustomers(){

        const db =
            getDb();


        const customers =
            db.prepare(`
                SELECT id
                FROM customers
            `)
            .all() as Array<{
                id:number;
            }>;


        return customers.map(
            customer =>
                this.saveScore(
                    customer.id
                )
        );

    }



    static getRanking(){

        return getDb()
            .prepare(`
                SELECT *

                FROM customer_performance_scores

                ORDER BY final_score DESC

            `)
            .all();

    }

}


export default CustomerPerformanceService;
