import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Box,
    TextField,
    MenuItem
} from "@mui/material";

import {
    useState
} from "react";


import CustomerService from "../../services/CustomerService";
import Alert from "@mui/material/Alert";


type Props = {

    open:boolean;

    onClose:()=>void;

    onSaved?:()=>void;

};



type CustomerFormState = {

    name:string;

    company_name:string;

    contact_person:string;

    mobile:string;

    email:string;

    billing_address:string;

    customer_type:string;

    opening_balance:string;

    opening_balance_type:string;

    credit_limit:string;

    notes:string;

};



const emptyForm:CustomerFormState = {

    name:"",

    company_name:"",

    contact_person:"",

    mobile:"",

    email:"",

    billing_address:"",

    customer_type:"Factory",

    opening_balance:"0",

    opening_balance_type:"Due",

    credit_limit:"0",

    notes:"",

};



export default function CustomerFormDialog(
{
    open,
    onClose,
    onSaved
}:Props
){


const [form,setForm] =
useState<CustomerFormState>(emptyForm);


const [saving,setSaving] =
useState(false);
const [error,setError] = useState<string>("");



const update =
(
key:keyof CustomerFormState,
value:string
)=>
{

setForm({
    ...form,
    [key]:value
});

};



const handleSave = async () => {
    if (saving) return;

    const name = form.name.trim();
    const email = form.email.trim();

    if (!name) {
        setError("Customer name is required.");
        return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Please enter a valid email address.");
        return;
    }

    const openingBalance = Number(form.opening_balance || 0);
    const creditLimit = Number(form.credit_limit || 0);

    if (
        !Number.isFinite(openingBalance) ||
        !Number.isFinite(creditLimit) ||
        openingBalance < 0 ||
        creditLimit < 0
    ) {
        setError("Balance and credit limit must be valid non-negative numbers.");
        return;
    }

    setError("");
    setSaving(true);

    try {
        await CustomerService.create({
            name,
            company_name: form.company_name || null,
            contact_person: form.contact_person || null,
            mobile: form.mobile || null,
            email: email || null,
            billing_address: form.billing_address || null,
            customer_type: form.customer_type,
            opening_balance: openingBalance,
            opening_balance_type: form.opening_balance_type,
            credit_limit: creditLimit,
            notes: form.notes || null,
            is_active: 1,
        });
    }
    catch {
        setError("Unable to save customer. Please check the details and try again.");
        return;
    }
    finally {
        setSaving(false);
    }

    setForm(emptyForm);
    setError("");
    onSaved?.();
    onClose();
};



return (

<Dialog
open={open}
onClose={saving ? undefined : onClose}
fullWidth
maxWidth="md"
className="spectra-crm-dialog spectra-customer-form-dialog"
>


<DialogTitle>
Add Customer
</DialogTitle>


<DialogContent>
{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

<Box className="spectra-crm-form-grid">


<TextField
label="Customer Name"
required
value={form.name}
onChange={e=>update("name",e.target.value)}
/>


<TextField
label="Company Name"
value={form.company_name}
onChange={e=>update("company_name",e.target.value)}
/>


<TextField
label="Contact Person"
value={form.contact_person}
onChange={e=>update("contact_person",e.target.value)}
/>


<TextField
label="Mobile"
value={form.mobile}
onChange={e=>update("mobile",e.target.value)}
/>


<TextField
label="Email"
value={form.email}
onChange={e=>update("email",e.target.value)}
/>


<TextField
select
label="Customer Type"
value={form.customer_type}
onChange={e=>update("customer_type",e.target.value)}
>

<MenuItem value="Factory">Factory</MenuItem>

<MenuItem value="Corporate">Corporate</MenuItem>

<MenuItem value="Retail">Retail</MenuItem>

<MenuItem value="Individual">Individual</MenuItem>

</TextField>



<TextField
label="Opening Balance"
type="number"
value={form.opening_balance}
onChange={e=>update("opening_balance",e.target.value)}
/>


<TextField
select
label="Opening Balance Type"
value={form.opening_balance_type}
onChange={e=>update("opening_balance_type",e.target.value)}
>

<MenuItem value="Due">Due</MenuItem>

<MenuItem value="Advance">Advance</MenuItem>

</TextField>



<TextField
label="Credit Limit"
type="number"
value={form.credit_limit}
onChange={e=>update("credit_limit",e.target.value)}
/>


<TextField
label="Billing Address"
multiline
minRows={2}
className="spectra-crm-form-wide"
value={form.billing_address}
onChange={e=>update("billing_address",e.target.value)}
/>


<TextField
label="Notes"
multiline
minRows={2}
className="spectra-crm-form-wide"
value={form.notes}
onChange={e=>update("notes",e.target.value)}
/>


</Box>


</DialogContent>


<DialogActions>


<Button
onClick={onClose}
disabled={saving}
>
Cancel
</Button>


<Button
variant="contained"
disabled={saving}
onClick={()=>void handleSave()}
>
{
saving
?
"Saving..."
:
"Create Customer"
}

</Button>


</DialogActions>


</Dialog>

);


}

