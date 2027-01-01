import {
    getDb,
} from "../db/database";


export interface CustomerReviewInput {

    customerId:number;

    rating:number;

    productQuality:number;

    serviceQuality:number;

    deliveryRating:number;

    communicationRating:number;

    recommendationScore:number;

    feedback?:string;

    followupRequired?:boolean;

    followupNote?:string;

    createdBy?:number;

}



export class CustomerReviewService {



    static createReview(
        input:CustomerReviewInput
    ){


        const db =
            getDb();



        const result =
            db.prepare(`

                INSERT INTO customer_reviews

                (

                    customer_id,

                    rating,

                    product_quality,

                    service_quality,

                    delivery_rating,

                    communication_rating,

                    recommendation_score,

                    feedback,

                    review_status,

                    followup_required,

                    followup_note,

                    created_by

                )

                VALUES

                (?,?,?,?,?,?,?,?,?,?,?,?)

            `)
            .run(

                input.customerId,

                input.rating,

                input.productQuality,

                input.serviceQuality,

                input.deliveryRating,

                input.communicationRating,

                input.recommendationScore,

                input.feedback || "",

                "OPEN",

                input.followupRequired ? 1 : 0,

                input.followupNote || "",

                input.createdBy || null

            );



        return {

            success:true,

            id:
                result.lastInsertRowid,

        };

    }





    static getReviews(
        customerId:number
    ){


        return getDb()
            .prepare(`

                SELECT *

                FROM customer_reviews

                WHERE customer_id = ?

                ORDER BY created_at DESC

            `)
            .all(
                customerId
            );

    }





    static getReviewSummary(
        customerId:number
    ){


        const result =
            getDb()
            .prepare(`

                SELECT


                    COUNT(*) AS total_reviews,


                    AVG(rating) AS avg_rating,


                    AVG(product_quality)
                        AS avg_product_quality,


                    AVG(service_quality)
                        AS avg_service_quality,


                    AVG(delivery_rating)
                        AS avg_delivery,


                    AVG(communication_rating)
                        AS avg_communication


                FROM customer_reviews


                WHERE customer_id = ?


            `)
            .get(
                customerId
            ) as any;



        return {

            totalReviews:
                Number(
                    result?.total_reviews || 0
                ),


            averageRating:
                Number(
                    result?.avg_rating || 0
                )
                .toFixed(2),


            productQuality:
                Number(
                    result?.avg_product_quality || 0
                )
                .toFixed(2),


            serviceQuality:
                Number(
                    result?.avg_service_quality || 0
                )
                .toFixed(2),


            delivery:
                Number(
                    result?.avg_delivery || 0
                )
                .toFixed(2),


            communication:
                Number(
                    result?.avg_communication || 0
                )
                .toFixed(2),

        };

    }





    static getLowRatingReviews(){

        return getDb()
            .prepare(`

                SELECT *

                FROM customer_reviews


                WHERE

                    rating <= 2

                    OR

                    followup_required = 1


                ORDER BY created_at DESC


            `)
            .all();

    }



}


export default CustomerReviewService;
