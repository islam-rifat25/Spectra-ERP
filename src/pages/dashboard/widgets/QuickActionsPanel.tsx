import {
    Box,
    Button,
    Paper,
    Typography,
} from "@mui/material";


import {
    useNavigate,
} from "react-router-dom";



interface ActionItem {

    label:string;

    path:string;

}



const ACTIONS:Record<string,ActionItem[]> = {


    "Super Admin":[
        {
            label:"New Customer",
            path:"/customers",
        },
        {
            label:"New Job",
            path:"/work-orders",
        },
        {
            label:"Invoice",
            path:"/invoices",
        },

        {
            label:"Customer Review",
            path:"/customer-review",
        },


        {
            label:"Customer Complaint",
            path:"/customer-complaint",
        },

        {
            label:"Payment",
            path:"/payments",
        },
        {
            label:"Expense",
            path:"/expenses",
        },
        {
            label:"Reports",
            path:"/reports",
        },

        {
            label:"Settings",
            path:"/settings",
        },
    ],



    "Admin":[
        {
            label:"New Customer",
            path:"/customers",
        },
        {
            label:"New Job",
            path:"/work-orders",
        },
        {
            label:"Invoice",
            path:"/invoices",
        },

        {
            label:"Customer Review",
            path:"/customer-review",
        },


        {
            label:"Customer Complaint",
            path:"/customer-complaint",
        },

        {
            label:"Reports",
            path:"/reports",
        },

    ],



    "Manager":[
        {
            label:"New Customer",
            path:"/customers",
        },
        {
            label:"New Job",
            path:"/work-orders",
        },
        {
            label:"Invoice",
            path:"/invoices",
        },

        {
            label:"Customer Review",
            path:"/customer-review",
        },


        {
            label:"Customer Complaint",
            path:"/customer-complaint",
        },

    ],



    "Accounts":[
        {
            label:"Payment",
            path:"/payments",
        },
        {
            label:"Expense",
            path:"/expenses",
        },
        {
            label:"Reports",
            path:"/reports",
        },

        {
            label:"Customer Review",
            path:"/customer-review",
        },


        {
            label:"Customer Complaint",
            path:"/customer-complaint",
        },

    ],



    "Operator":[
        {
            label:"Work Orders",
            path:"/work-orders",
        },
    ],

};



export default function QuickActionsPanel(
    {
        role,
    }:{
        role:string;
    }
){


    const navigate =
        useNavigate();


    const configured = ACTIONS[role] ?? ACTIONS.User ?? [];
    // Enforce one button per destination, including legacy duplicate configurations.
    const actions = configured.filter((action, index, all) =>
        all.findIndex(item => item.path === action.path) === index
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
                fontWeight={800}
                sx={{
                    mb:1,
                }}
            >
                Quick Actions
            </Typography>


            <Box
                sx={{
                    display:"flex",
                    flexWrap:"wrap",
                    gap:1,
                }}
            >

                {
                    actions.map(
                        action =>
                        (
                            <Button
                                key={action.label}
                                variant="outlined"
                                size="small"
                                onClick={() =>
                                    navigate(
                                        action.path
                                    )
                                }
                            >
                                {
                                    action.label
                                }
                            </Button>
                        )
                    )
                }

            </Box>

        </Paper>

    );

}
