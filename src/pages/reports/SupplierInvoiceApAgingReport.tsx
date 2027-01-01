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


import {
    SupplierInvoiceApAgingService,
} from "../../services/SupplierInvoiceApAgingService";



const today =
    () =>
        new Date()
            .toISOString()
            .slice(
                0,
                10
            );


const money =
    (
        value:any
    ) =>
        Number(
            value ?? 0
        )
        .toLocaleString(
            "en-BD",
            {
                minimumFractionDigits:2,
                maximumFractionDigits:2,
            }
        );



export default function SupplierInvoiceApAgingReport(){


    const [
        suppliers,
        setSuppliers,
    ] =
        useState<any[]>([]);


    const [
        rows,
        setRows,
    ] =
        useState<any[]>([]);


    const [
        summary,
        setSummary,
    ] =
        useState<any>({});


    const [
        bucketTotals,
        setBucketTotals,
    ] =
        useState<any>({});


    const [
        supplierId,
        setSupplierId,
    ] =
        useState("");


    const [
        asOfDate,
        setAsOfDate,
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




    useEffect(
        () => {

            loadLookups();

        },
        []
    );



    async function loadLookups(){

        try{

            const result =
                await SupplierInvoiceApAgingService
                    .lookups();


            setSuppliers(
                result?.suppliers ?? []
            );

        }
        catch(error){

            setError(
                "Unable to load suppliers."
            );

        }

    }




    async function generate(){

        setLoading(true);

        setError("");


        try{

            const result =
                await SupplierInvoiceApAgingService
                    .report(
                        {
                            supplier_id:
                                supplierId
                                ||
                                null,

                            as_of_date:
                                asOfDate,
                        }
                    );


            setRows(
                result?.rows ?? []
            );


            setSummary(
                result?.summary ?? {}
            );


            setBucketTotals(
                result?.bucket_totals ?? {}
            );


        }
        catch(error){

            setError(
                "Unable to generate AP Aging report."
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
                            "Supplier Invoice AP Aging",

                        title:
                            "Supplier Invoice AP Aging",

                        columns:[
                            {
                                key:"company_name",
                                header:"Supplier",
                            },
                            {
                                key:"invoice_number",
                                header:"Invoice",
                            },
                            {
                                key:"invoice_date",
                                header:"Invoice Date",
                            },
                            {
                                key:"due_date",
                                header:"Due Date",
                            },
                            {
                                key:"bucket",
                                header:"Aging Bucket",
                            },
                            {
                                key:"ap_outstanding",
                                header:"Outstanding",
                            },
                            {
                                key:"days_overdue",
                                header:"Overdue Days",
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
                            "Supplier Invoice AP Aging",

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


    function reset(){

        setSupplierId("");

        setAsOfDate(
            today()
        );

        setRows([]);

        setSummary({});

        setBucketTotals({});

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
                Supplier Invoice AP Aging
            </Typography>


            <Typography
                sx={{
                    color:"#94A3B8",
                    mb:3,
                }}
            >
                Supplier outstanding, payment due and aging analysis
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
                            "Invoices",
                            summary.invoice_count
                        ],
                        [
                            "Outstanding",
                            money(summary.total_ap_outstanding)
                        ],
                        [
                            "Overdue AP",
                            money(summary.overdue_ap)
                        ],
                        [
                            "Due 7 Days",
                            money(summary.due_7_days)
                        ],
                        [
                            "Authorized",
                            money(summary.authorized_pending)
                        ],
                        [
                            "Variance Hold",
                            money(summary.variance_hold)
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
                    label="Supplier"
                    value={supplierId}
                    onChange={
                        e =>
                            setSupplierId(
                                e.target.value
                            )
                    }
                    sx={{
                        minWidth:240,
                    }}
                >

                    <MenuItem value="">
                        All Suppliers
                    </MenuItem>


                    {
                        suppliers.map(
                            supplier =>
                            (
                                <MenuItem
                                    key={
                                        supplier.id
                                    }
                                    value={
                                        supplier.id
                                    }
                                >
                                    {
                                        supplier.company_name
                                        ||
                                        supplier.name
                                    }
                                </MenuItem>
                            )
                        )
                    }


                </TextField>



                <TextField
                    type="date"
                    label="As Of Date"
                    value={asOfDate}
                    onChange={
                        e =>
                            setAsOfDate(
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
                    onClick={reset}
                >
                    Reset
                </Button>


            </Paper>



            <Paper
                sx={{
                    p:2,
                    mb:3,
                }}
            >

                <Typography
                    fontWeight={700}
                    mb={2}
                >
                    Aging Summary
                </Typography>


                <Box
                    sx={{
                        display:"flex",
                        gap:1,
                        flexWrap:"wrap",
                    }}
                >

                    {
                        Object.entries(
                            bucketTotals
                        )
                        .map(
                            (
                                item:any
                            ) =>
                            (
                                <Box
                                    key={
                                        item[0]
                                    }
                                    sx={{
                                        px:2,
                                        py:1,
                                        borderRadius:2,
                                        bgcolor:
                                            "rgba(249,115,22,.12)",
                                    }}
                                >
                                    {item[0]} :
                                    {" "}
                                    {money(item[1])}
                                </Box>
                            )
                        )
                    }

                </Box>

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

                            <TableCell>Supplier</TableCell>
                            <TableCell>Invoice</TableCell>
                            <TableCell>Invoice Date</TableCell>
                            <TableCell>Due Date</TableCell>
                            <TableCell>Bucket</TableCell>
                            <TableCell align="right">Outstanding</TableCell>
                            <TableCell align="right">Overdue Days</TableCell>

                        </TableRow>

                    </TableHead>


                    <TableBody>

                        {
                            rows.length === 0
                            ?

                            <TableRow>

                                <TableCell
                                    colSpan={7}
                                    align="center"
                                >
                                    No outstanding supplier invoices found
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
                                            {
                                                row.company_name
                                                ||
                                                row.supplier_name
                                                ||
                                                ""
                                            }
                                        </TableCell>


                                        <TableCell>
                                            {
                                                row.invoice_number
                                            }
                                        </TableCell>


                                        <TableCell>
                                            {
                                                row.invoice_date
                                            }
                                        </TableCell>


                                        <TableCell>
                                            {
                                                row.due_date
                                            }
                                        </TableCell>


                                        <TableCell>
                                            {
                                                row.bucket
                                                ||
                                                row.aging_bucket
                                            }
                                        </TableCell>


                                        <TableCell align="right">
                                            {
                                                money(
                                                    row.ap_outstanding
                                                )
                                            }
                                        </TableCell>


                                        <TableCell align="right">
                                            {
                                                row.days_overdue
                                                ??
                                                0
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
