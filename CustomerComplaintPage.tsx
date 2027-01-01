import {
    useEffect,
    useState,
    useRef,
} from "react";


import {
    Alert,
    Box,
    Button,
    MenuItem,
    Paper,
    TextField,
    Typography,
} from "@mui/material";


import DashboardLayout
    from "../../components/layout/DashboardLayout";

import DashboardHeader
    from "../dashboard/DashboardHeader";

import DashboardSidebar
    from "../dashboard/DashboardSidebar";



export default function CustomerComplaintPage(){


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
        products,
        setProducts,
    ] =
        useState<any[]>([]);


    const [
        productId,
        setProductId,
    ] =
        useState<number | "">("");



    const [
        complaintType,
        setComplaintType,
    ] =
        useState("Quality");



    const [
        problemCategory,
        setProblemCategory,
    ] =
        useState("");



    const [
        description,
        setDescription,
    ] =
        useState("");



    const [
        responsiblePerson,
        setResponsiblePerson,
    ] =
        useState("");



    const [
        location,
        setLocation,
    ] =
        useState("");



    const [
        priority,
        setPriority,
    ] =
        useState("MEDIUM");



    const [
        imagePath,
        setImagePath,
    ] =
        useState("");


    const fileInputRef =
        useRef<HTMLInputElement | null>(null);



    const [
        message,
        setMessage,
    ] =
        useState("");




    useEffect(
        () => {

            const loadCustomers =
                async () => {

                    const result =
                        await window.api
                            .customers
                            .list();


                    if(
                        Array.isArray(result)
                    ){

                        setCustomers(
                            result
                        );

                    }

                };


            void loadCustomers();


        },
        []
    );





    const handleImageSelect =
        (
            event:
                React.ChangeEvent<HTMLInputElement>
        ) => {


            const file =
                event.target.files?.[0];


            if(file){

                setImagePath(
                    file.name
                );

            }

        };





    const loadProducts =
        async (
            id:number
        ) => {

            const result =
                await window.api
                    .customers
                    .getComplaintProducts(
                        id
                    );


            if(
                Array.isArray(result)
            ){

                setProducts(
                    result
                );

            }

        };




    const saveComplaint =
        async () => {


            if(!customerId){

                setMessage(
                    "Please select customer."
                );

                return;

            }



            await window.api
                .customers
                .createComplaint({

                    customerId:
                        Number(customerId),


                    productId:
                        productId
                        ?
                        Number(productId)
                        :
                        null,


                    complaintType,


                    problemCategory,


                    description,


                    responsiblePerson,


                    location,


                    priority,


                    imagePath,

                });



            setMessage(
                "Complaint saved successfully."
            );


        };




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
                    fontWeight={900}
                    mb={3}
                >
                    Customer Complaint
                </Typography>



                {
                    message
                    &&
                    <Alert severity="info">
                        {message}
                    </Alert>
                }



                <TextField
                    select
                    fullWidth
                    label="Customer"
                    value={customerId}
                    onChange={
                        e => {

                            const id =
                                Number(
                                    e.target.value
                                );


                            setCustomerId(
                                id
                            );


                            setProductId(
                                ""
                            );


                            void loadProducts(
                                id
                            );

                        }
                    }
                    sx={{
                        mb:2,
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
                                    }

                                </MenuItem>

                            )
                        )
                    }


                </TextField>





                <TextField

                    select

                    fullWidth

                    label="Product"

                    value={
                        productId
                    }

                    onChange={
                        e =>
                            setProductId(
                                Number(
                                    e.target.value
                                )
                            )
                    }

                    sx={{
                        mb:2,
                    }}

                >

                    <MenuItem value="">
                        Select Product
                    </MenuItem>


                    {
                        products.map(
                            product =>
                            (

                                <MenuItem

                                    key={
                                        product.id
                                    }

                                    value={
                                        product.id
                                    }

                                >

                                    {
                                        product.product_name
                                        ||
                                        product.description
                                    }

                                </MenuItem>

                            )
                        )
                    }


                </TextField>




                <TextField
                    select
                    fullWidth
                    label="Complaint Type"
                    value={complaintType}
                    onChange={
                        e =>
                            setComplaintType(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                >

                    {
                        [
                            "Quality",
                            "Delivery",
                            "Damage",
                            "Other",
                        ]
                        .map(
                            item =>
                            (
                                <MenuItem
                                    key={item}
                                    value={item}
                                >
                                    {item}
                                </MenuItem>
                            )
                        )
                    }

                </TextField>




                <TextField
                    fullWidth
                    label="Problem Category"
                    value={problemCategory}
                    onChange={
                        e =>
                            setProblemCategory(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                />




                <TextField
                    fullWidth
                    multiline
                    rows={4}
                    label="Description"
                    value={description}
                    onChange={
                        e =>
                            setDescription(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                />



                <TextField
                    fullWidth
                    label="Responsible Person"
                    value={responsiblePerson}
                    onChange={
                        e =>
                            setResponsiblePerson(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                />



                <TextField
                    fullWidth
                    label="Location"
                    value={location}
                    onChange={
                        e =>
                            setLocation(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                />



                <TextField
                    select
                    fullWidth
                    label="Priority"
                    value={priority}
                    onChange={
                        e =>
                            setPriority(
                                e.target.value
                            )
                    }
                    sx={{
                        mb:2,
                    }}
                >

                    {
                        [
                            "LOW",
                            "MEDIUM",
                            "HIGH",
                        ]
                        .map(
                            item =>
                            (
                                <MenuItem
                                    key={item}
                                    value={item}
                                >
                                    {item}
                                </MenuItem>
                            )
                        )
                    }

                </TextField>





                <Box
                    sx={{
                        mb:2,
                    }}
                >

                    <Typography
                        fontWeight={700}
                    >
                        Upload Complaint Image
                    </Typography>


                    <input

                        ref={
                            fileInputRef
                        }

                        type="file"

                        accept="image/*"

                        onChange={
                            handleImageSelect
                        }

                    />


                    {
                        imagePath
                        &&
                        <Typography
                            variant="body2"
                        >
                            Selected:
                            {imagePath}
                        </Typography>
                    }


                </Box>



                <Button
                    variant="contained"
                    onClick={
                        saveComplaint
                    }
                >
                    Save Complaint
                </Button>



            </Paper>


        </DashboardLayout>

    );

}
