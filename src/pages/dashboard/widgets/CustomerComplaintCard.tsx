import {
    useEffect,
    useState,
} from "react";


import {
    Box,
    Chip,
    Paper,
    Typography,
} from "@mui/material";



export default function CustomerComplaintCard(){


    const [
        summary,
        setSummary,
    ] =
        useState<any>(null);



    const [
        complaints,
        setComplaints,
    ] =
        useState<any[]>([]);



    useEffect(
        () => {

            const load =
                async () => {

                    try {


                        const summaryResult =
                            await window.api
                                .customers
                                .getComplaintSummary();



                        const openResult =
                            await window.api
                                .customers
                                .getOpenComplaints();



                        setSummary(
                            summaryResult
                        );


                        if(
                            Array.isArray(openResult)
                        ){

                            setComplaints(
                                openResult.slice(0,5)
                            );

                        }


                    }
                    catch(error){

                        console.error(
                            "Complaint widget error:",
                            error
                        );

                    }

                };


            void load();


        },
        []
    );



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
                mb={2}
            >
                ⚠ Customer Complaints
            </Typography>



            <Box
                sx={{
                    display:"flex",
                    gap:2,
                    mb:2,
                    flexWrap:"wrap",
                }}
            >

                <Chip
                    label={
                        `Total: ${
                            summary?.total || 0
                        }`
                    }
                />


                <Chip
                    label={
                        `Open: ${
                            summary?.open_count || 0
                        }`
                    }
                />


                <Chip
                    label={
                        `High Priority: ${
                            summary?.high_priority || 0
                        }`
                    }
                />


            </Box>



            {
                complaints.map(
                    complaint =>
                    (

                        <Box
                            key={
                                complaint.id
                            }
                            sx={{
                                mb:1,
                                p:1,
                                borderRadius:"10px",
                                background:
                                "rgba(255,255,255,.04)",
                            }}
                        >

                            <Typography
                                fontWeight={800}
                            >
                                {
                                    complaint.complaint_type
                                }

                            </Typography>


                            <Typography
                                variant="body2"
                            >
                                {
                                    complaint.description
                                }
                            </Typography>


                            <Chip
                                size="small"
                                label={
                                    complaint.status
                                }
                            />


                        </Box>

                    )
                )
            }


        </Paper>

    );

}
