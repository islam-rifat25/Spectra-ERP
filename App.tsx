import { Box, Typography } from "@mui/material";


export default function App(){

    return (
        <Box
            sx={{
                height:"100vh",
                display:"flex",
                alignItems:"center",
                justifyContent:"center",
                flexDirection:"column"
            }}
        >

            <Typography
                variant="h2"
                sx={{
                    fontFamily:"Rajdhani"
                }}
            >
                Spectra ERP
            </Typography>


            <Typography
                sx={{
                    mt:2,
                    color:"text.secondary"
                }}
            >
                Application Core Ready
            </Typography>

        </Box>
    );
}