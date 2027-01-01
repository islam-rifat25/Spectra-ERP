import {
    useEffect,
    useState,
} from "react";


import {
    Box,
    Button,
    MenuItem,
    Paper,
    Rating,
    TextField,
    Typography,
    Alert,
} from "@mui/material";


import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";



export default function CustomerReviewPage(){


    const [
        customers,
        setCustomers,
    ] =
        useState<any[]>([]);



    const [
        customerId,
        setCustomerId,
    ] =
        useState<number | "">("");



    const [
        rating,
        setRating,
    ] =
        useState<number | null>(5);



    const [
        productQuality,
        setProductQuality,
    ] =
        useState<number | null>(5);



    const [
        serviceQuality,
        setServiceQuality,
    ] =
        useState<number | null>(5);



    const [
        deliveryRating,
        setDeliveryRating,
    ] =
        useState<number | null>(5);



    const [
        communicationRating,
        setCommunicationRating,
    ] =
        useState<number | null>(5);



    const [
        feedback,
        setFeedback,
    ] =
        useState("");



    const [
        followupRequired,
        setFollowupRequired,
    ] =
        useState(false);



    const [
        message,
        setMessage,
    ] =
        useState("");



    useEffect(
        () => {

            const loadCustomers =
                async () => {

                    try {

                        const result =
                            await window.api
                                .customer
                                .getAll();


                        const list = Array.isArray(result)
                            ? result
                            : Array.isArray(result?.customers)
                                ? result.customers
                                : Array.isArray(result?.rows)
                                    ? result.rows
                                    : Array.isArray(result?.data)
                                        ? result.data : [];
                        setCustomers(list.filter((item: any) => Number(item?.id) > 0));
                        if (list.length === 0) setMessage("No customers available for this company.");

                    }
                    catch(error){

                        console.error("Customer loading error:", error);
                        setMessage("Could not load customers. Please reopen this page or check database connection.");

                    }

                };


            void loadCustomers();


        },
        []
    );



    const saveReview =
        async () => {


            if(!customerId){

                setMessage(
                    "Please select customer."
                );

                return;

            }



            await window.api
                .customers
                .createReview({

                    customerId:
                        Number(customerId),

                    rating:
                        rating || 0,

                    productQuality:
                        productQuality || 0,

                    serviceQuality:
                        serviceQuality || 0,

                    deliveryRating:
                        deliveryRating || 0,

                    communicationRating:
                        communicationRating || 0,

                    recommendationScore:
                        rating || 0,

                    feedback,

                    followupRequired,

                });



            setMessage(
                "Customer review saved successfully."
            );


        };




    const ratingField =
        (
            label:string,
            value:number | null,
            setter:(v:number | null)=>void
        ) => (

            <Box
                sx={{
                    mb:2,
                }}
            >

                <Typography>
                    {label}
                </Typography>


                <Rating
                    value={value}
                    onChange={
                        (
                            _,
                            newValue
                        ) =>
                            setter(newValue)
                    }
                />

            </Box>

        );



    return (

        <DashboardLayout
            sidebar={
                <DashboardSidebar />
            }
            header={
                <DashboardHeader />
            }
        >

            <Paper
                sx={{
                    p:3,
                    m:2,
                    borderRadius:"16px",
                }}
            >

                <Typography
                    variant="h5"
                    fontWeight={800}
                    mb={3}
                >
                    Customer Review
                </Typography>


                {
                    message
                    &&
                    <Alert
                        severity="info"
                    >
                        {message}
                    </Alert>
                }



                <TextField
                    select
                    fullWidth
                    label="Customer"
                    value={customerId}
                    onChange={
                        e =>
                            setCustomerId(
                                Number(
                                    e.target.value
                                )
                            )
                    }
                    sx={{
                        mb:3,
                    }}
                >

                    <MenuItem value="">
                        Select Customer
                    </MenuItem>


                    {
                        customers.map(
                            customer =>
                            (
                                <MenuItem
                                    key={
                                        customer.id
                                    }
                                    value={
                                        customer.id
                                    }
                                >

                                    {
                                        customer.name
                                        ||
                                        customer.company_name
                                    }


                                    {
                                        customer.mobile
                                        &&
                                        ` - ${customer.mobile}`
                                    }

                                </MenuItem>
                            )
                        )
                    }


                </TextField>



                {ratingField(
                    "Overall Rating",
                    rating,
                    setRating
                )}


                {ratingField(
                    "Product Quality",
                    productQuality,
                    setProductQuality
                )}


                {ratingField(
                    "Service Quality",
                    serviceQuality,
                    setServiceQuality
                )}


                {ratingField(
                    "Delivery",
                    deliveryRating,
                    setDeliveryRating
                )}


                {ratingField(
                    "Communication",
                    communicationRating,
                    setCommunicationRating
                )}



                <TextField
                    fullWidth
                    multiline
                    rows={4}
                    label="Customer Feedback"
                    value={feedback}
                    onChange={
                        e =>
                            setFeedback(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                />


                <Button
                    variant="contained"
                    onClick={
                        saveReview
                    }
                >
                    Save Review
                </Button>


            </Paper>

        </DashboardLayout>

    );

}
