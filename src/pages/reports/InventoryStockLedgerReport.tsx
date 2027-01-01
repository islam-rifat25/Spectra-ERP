import {
    useEffect,
    useState,
} from "react";

import {
    Alert,
    Box,
    Button,
    MenuItem,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";


const today =
    () =>
        new Date()
            .toISOString()
            .slice(
                0,
                10
            );


const number =
    (
        value:any
    ) =>
        Number(
            value ?? 0
        )
        .toLocaleString(
            "en-BD",
            {
                maximumFractionDigits:4,
            }
        );



export default function InventoryStockLedgerReport(){


    const [
        materials,
        setMaterials,
    ] =
        useState<any[]>([]);


    const [
        rows,
        setRows,
    ] =
        useState<any[]>([]);


    const [
        materialId,
        setMaterialId,
    ] =
        useState("");


    const [
        movementType,
        setMovementType,
    ] =
        useState("");


    const [
        fromDate,
        setFromDate,
    ] =
        useState(
            today()
        );


    const [
        toDate,
        setToDate,
    ] =
        useState(
            today()
        );


    const [
        loading,
        setLoading,
    ] =
        useState(false);


    const [
        error,
        setError,
    ] =
        useState("");


    const [
        exporting,
        setExporting,
    ] =
        useState(false);



    const [
        exportMessage,
        setExportMessage,
    ] =
        useState("");



    const [
        exportPath,
        setExportPath,
    ] =
        useState("");




    const totalMovements =
        rows.length;


    const totalQtyIn =
        rows.reduce(
            (
                sum,
                row
            ) =>
                sum +
                Number(
                    row.quantity_in ?? 0
                ),
            0
        );


    const totalQtyOut =
        rows.reduce(
            (
                sum,
                row
            ) =>
                sum +
                Number(
                    row.quantity_out ?? 0
                ),
            0
        );


    const currentBalance =
        rows.length
        ?
        rows[
            rows.length - 1
        ]?.balance_qty ?? 0
        :
        0;


    const inventoryValue =
        rows.reduce(
            (
                sum,
                row
            ) =>
                sum +
                Number(
                    row.total_value ?? 0
                ),
            0
        );



    useEffect(
        () => {

            loadLookups();

        },
        []
    );



    async function loadLookups(){

        try{

            const result =
                await window.api
                    .inventoryStockReport
                    .lookups();


            setMaterials(
                result?.materials ?? []
            );

        }
        catch(error){

            setError(
                "Unable to load materials."
            );

        }

    }




    async function generate(){


        setLoading(true);

        setError("");


        try{

            const result =
                await window.api
                    .inventoryStockReport
                    .report(
                        {
                            material_id:
                                materialId
                                ||
                                null,

                            from_date:
                                fromDate,

                            to_date:
                                toDate,

                            movement_type:
                                movementType
                                ||
                                null,
                        }
                    );


            setRows(
                result?.rows ?? []
            );


        }
        catch(error){

            setError(
                "Unable to generate inventory report."
            );

        }
        finally{

            setLoading(false);

        }

    }






    async function exportPdfReport(){

        setExporting(true);

        setExportMessage("");

        try{

            const result =
                await window.api
                    .reports
                    .exportPdf(
                    {
                        report_name:
                            "Inventory Stock Ledger",

                        title:
                            "Inventory Stock Ledger",

                        columns:[
                            {
                                key:"movement_date",
                                header:"Date",
                            },
                            {
                                key:"reference",
                                header:"Reference",
                            },
                            {
                                key:"material_name",
                                header:"Material",
                            },
                            {
                                key:"movement_type",
                                header:"Movement",
                            },
                            {
                                key:"quantity_in",
                                header:"Qty In",
                            },
                            {
                                key:"quantity_out",
                                header:"Qty Out",
                            },
                            {
                                key:"balance_qty",
                                header:"Balance",
                            },
                            {
                                key:"total_value",
                                header:"Value",
                            },
                        ],

                        rows,

                    }
                );


            setExportPath(
                result?.file_path
                ??
                ""
            );


            setExportMessage(
                "PDF Export Completed"
            );

        }
        finally{

            setExporting(false);

        }

    }



    async function exportCsvReport(){

        setExporting(true);

        setExportMessage("");

        try{

            const result =
                await window.api
                    .reports
                    .exportCsv(
                    {
                        report_name:
                            "Inventory Stock Ledger",

                        rows,

                    }
                );


            setExportPath(
                result?.file_path
                ??
                ""
            );


            setExportMessage(
                "CSV Export Completed"
            );

        }
        finally{

            setExporting(false);

        }

    }


    function resetFilters(){

        setMaterialId("");

        setMovementType("");

        setFromDate(
            today()
        );

        setToDate(
            today()
        );

        setRows([]);

    }





    return (

        <Box
            sx={{
                p:3,
            }}
        >

            <Typography
                variant="h5"
                fontWeight={700}
            >
                Inventory Stock Ledger
            </Typography>


            <Typography
                sx={{
                    color:"#94A3B8",
                    mb:3,
                }}
            >
                Track inventory movement, quantity and valuation
            </Typography>



            <Box
                sx={{
                    display:"grid",
                    gridTemplateColumns:
                        "repeat(auto-fit,minmax(190px,1fr))",
                    gap:2,
                    mb:3,
                }}
            >

                {
                    [
                        [
                            "Movements",
                            totalMovements
                        ],
                        [
                            "Qty In",
                            number(totalQtyIn)
                        ],
                        [
                            "Qty Out",
                            number(totalQtyOut)
                        ],
                        [
                            "Balance",
                            number(currentBalance)
                        ],
                        [
                            "Value",
                            number(inventoryValue)
                        ],
                    ]
                    .map(
                        item =>
                        (
                            <Paper
                                key={item[0]}
                                sx={{
                                    p:2,
                                    borderRadius:3,
                                    border:
                                        "1px solid rgba(249,115,22,.25)",
                                }}
                            >

                                <Typography
                                    fontSize={12}
                                    color="text.secondary"
                                >
                                    {item[0]}
                                </Typography>


                                <Typography
                                    fontWeight={700}
                                    fontSize={22}
                                >
                                    {item[1]}
                                </Typography>

                            </Paper>
                        )
                    )

                }

            </Box>




            <Paper
                sx={{
                    p:2,
                    mb:3,
                    display:"flex",
                    gap:2,
                    flexWrap:"wrap",
                }}
            >

                <TextField
                    select
                    label="Material"
                    value={materialId}
                    onChange={
                        e =>
                            setMaterialId(
                                e.target.value
                            )
                    }
                    sx={{
                        minWidth:220,
                    }}
                >

                    <MenuItem value="">
                        All Materials
                    </MenuItem>


                    {
                        materials.map(
                            material =>
                            (
                                <MenuItem
                                    key={
                                        material.id
                                    }
                                    value={
                                        material.id
                                    }
                                >
                                    {
                                        material.material_name
                                    }
                                </MenuItem>
                            )
                        )
                    }

                </TextField>



                <TextField
                    select
                    label="Movement Type"
                    value={movementType}
                    onChange={
                        e =>
                            setMovementType(
                                e.target.value
                            )
                    }
                    sx={{
                        minWidth:180,
                    }}
                >

                    <MenuItem value="">
                        All
                    </MenuItem>

                    <MenuItem value="Opening">
                        Opening
                    </MenuItem>

                    <MenuItem value="Purchase">
                        Purchase
                    </MenuItem>

                    <MenuItem value="Consumption">
                        Consumption
                    </MenuItem>

                    <MenuItem value="Adjustment">
                        Adjustment
                    </MenuItem>

                </TextField>



                <TextField
                    type="date"
                    label="From"
                    value={fromDate}
                    onChange={
                        e =>
                            setFromDate(
                                e.target.value
                            )
                    }
                    InputLabelProps={{
                        shrink:true,
                    }}
                />


                <TextField
                    type="date"
                    label="To"
                    value={toDate}
                    onChange={
                        e =>
                            setToDate(
                                e.target.value
                            )
                    }
                    InputLabelProps={{
                        shrink:true,
                    }}
                />



                <Button
                    variant="contained"
                    onClick={generate}
                >
                    {
                        loading
                        ?
                        "Loading..."
                        :
                        "Generate"
                    }
                </Button>



                <Button
                    variant="outlined"
                    onClick={exportPdfReport}
                    disabled={exporting}
                >
                    {
                        exporting
                        ?
                        "Exporting..."
                        :
                        "Export PDF"
                    }
                </Button>


                <Button
                    variant="outlined"
                    onClick={exportCsvReport}
                    disabled={exporting}
                >
                    {
                        exporting
                        ?
                        "Exporting..."
                        :
                        "Export CSV"
                    }
                </Button>




                {
                    exportPath &&
                    <Button
                        variant="outlined"
                        onClick={
                            () =>
                                window.api
                                    .reports
                                    .openFolder(
                                        exportPath
                                    )
                        }
                    >
                        Open Folder
                    </Button>
                }



                <Button
                    variant="outlined"
                    onClick={resetFilters}
                >
                    Reset
                </Button>


            </Paper>




            {
                exportMessage &&
                <Alert
                    severity="success"
                    sx={{
                        mb:2,
                    }}
                >
                    {exportMessage}
                </Alert>
            }



            {
                error &&
                <Alert
                    severity="error"
                >
                    {error}
                </Alert>
            }




            <TableContainer
                component={Paper}
            >

                <Table>

                    <TableHead>

                        <TableRow>

                            <TableCell>Date</TableCell>
                            <TableCell>Reference</TableCell>
                            <TableCell>Material</TableCell>
                            <TableCell>Movement</TableCell>
                            <TableCell align="right">Qty In</TableCell>
                            <TableCell align="right">Qty Out</TableCell>
                            <TableCell align="right">Balance</TableCell>
                            <TableCell align="right">Value</TableCell>

                        </TableRow>

                    </TableHead>


                    <TableBody>


                        {
                            rows.length === 0
                            ?

                            <TableRow>

                                <TableCell
                                    colSpan={8}
                                    align="center"
                                >
                                    No inventory movement found
                                </TableCell>

                            </TableRow>

                            :

                            rows.map(
                                (
                                    row:any,
                                    index
                                ) =>
                                (

                                    <TableRow
                                        key={index}
                                    >

                                        <TableCell>
                                            {row.movement_date}
                                        </TableCell>


                                        <TableCell>
                                            {row.reference || "-"}
                                        </TableCell>


                                        <TableCell>
                                            {
                                                row.material_name
                                            }
                                        </TableCell>


                                        <TableCell>
                                            {
                                                row.movement_type
                                            }
                                        </TableCell>


                                        <TableCell align="right">
                                            {
                                                number(
                                                    row.quantity_in
                                                )
                                            }
                                        </TableCell>


                                        <TableCell align="right">
                                            {
                                                number(
                                                    row.quantity_out
                                                )
                                            }
                                        </TableCell>


                                        <TableCell align="right">
                                            {
                                                number(
                                                    row.balance_qty
                                                )
                                            }
                                        </TableCell>


                                        <TableCell align="right">
                                            {
                                                number(
                                                    row.total_value
                                                )
                                            }
                                        </TableCell>


                                    </TableRow>

                                )
                            )

                        }


                    </TableBody>

                </Table>

            </TableContainer>


        </Box>

    );

}
