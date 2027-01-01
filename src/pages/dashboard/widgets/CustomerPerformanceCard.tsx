import {
    useEffect,
    useState,
} from "react";


import {
    Box,
    Paper,
    Typography,
    Chip,
} from "@mui/material";



interface CustomerScore {

    customerName:string;

    finalScore:number;

    summary:string;

}



export default function CustomerPerformanceCard(){


    const [
        customers,
        setCustomers,
    ] =
        useState<CustomerScore[]>([]);



    useEffect(
        () => {


            const load =
                async () => {

                    try {

                        const result =
                            await window.api
                                .customers
                                .getPerformance();


                        setCustomers(
                            Array.isArray(result)
                            ?
                            result.slice(0,5)
                            :
                            []
                        );

                    }
                    catch(error){

                        console.error(
                            "Customer performance load error:",
                            error
                        );

                    }

                };


            void load();


        },
        []
    );




    const scoreLabel =
        (
            score:number
        ) => {

            if(score >= 4.5)
                return "Excellent";


            if(score >= 3.5)
                return "Good";


            if(score >= 2.5)
                return "Average";


            return "Risk";

        };




    return (

        <Paper
            sx={{
                p:2,
                mt:2,
                borderRadius:"16px",
            }}
        >

            <Typography
                fontWeight={900}
                sx={{
                    mb:1.5,
                }}
            >
                Customer Performance Intelligence
            </Typography>



            {
                customers.length === 0

                ?

                <Typography>
                    Customer performance intelligence will appear after customer transactions are recorded.
                </Typography>


                :


                customers.map(
                    (
                        customer,
                        index
                    ) => (

                        <Box
                            key={index}
                            sx={{
                                mb:1.5,
                                p:1,
                                borderRadius:"10px",
                                background:
                                    "rgba(255,255,255,.04)",
                            }}
                        >

                            <Box
                                sx={{
                                    display:"flex",
                                    justifyContent:"space-between",
                                    alignItems:"center",
                                }}
                            >

                                <Typography
                                    fontWeight={800}
                                >
                                    {index + 1}. {customer.customerName}
                                </Typography>


                                <Chip
                                    size="small"
                                    label={
                                        `${customer.finalScore}/5`
                                    }
                                />

                            </Box>


                            <Typography
                                variant="body2"
                                sx={{
                                    mt:.5,
                                    color:"#8FA1B5",
                                }}
                            >
                                {
                                    scoreLabel(
                                        customer.finalScore
                                    )
                                }

                                {" — "}

                                {
                                    customer.summary
                                }
                            </Typography>


                        </Box>

                    )
                )

            }


        </Paper>

    );

}
