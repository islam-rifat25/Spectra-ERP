/* SPECTRA_CUSTOMER_ADVANCE_RECEIPT_V1 -- source-only staged integration */
import { getDb } from "../db/database";
import { JournalPostingService } from "./journal-posting.service";

export class CustomerAdvanceReceiptService {
    static ensureSchema(): void {
        getDb().exec(`
            CREATE TABLE IF NOT EXISTS customer_advance_receipts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
                payment_group_id TEXT NOT NULL UNIQUE,
                payment_date TEXT NOT NULL,
                amount REAL NOT NULL CHECK (amount > 0),
                payment_method TEXT NOT NULL CHECK(payment_method IN ('Cash','Bank','Mobile Banking','Cheque')),
                bank_account_id INTEGER,
                mobile_banking_account_id INTEGER,
                reference TEXT,
                notes TEXT,
                created_by INTEGER,
                receipt_number TEXT UNIQUE,
                receipt_path TEXT,
                receipt_archive_path TEXT,
                receipt_generated_at TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_customer_advance_receipts_customer_date
              ON customer_advance_receipts(customer_id,payment_date,id);
            CREATE TABLE IF NOT EXISTS customer_payment_request_log (
              request_key TEXT PRIMARY KEY,
              customer_id INTEGER NOT NULL,
              amount REAL NOT NULL,
              payment_date TEXT NOT NULL,
              payment_method TEXT NOT NULL,
              result_json TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        `);
    }

    static record(input: any): { id:number; amount:number } {
        const db = getDb();
        const cents = Math.round(Number(input.amount) * 100);
        const customerId = Number(input.customer_id);
        if (!Number.isSafeInteger(cents) || cents <= 0 ||
            !Number.isSafeInteger(customerId) || customerId <= 0) {
            throw new Error('Invalid customer advance amount or customer.');
        }
        const id = Number(db.prepare(`
          INSERT INTO customer_advance_receipts
          (customer_id,payment_group_id,payment_date,amount,payment_method,
           bank_account_id,mobile_banking_account_id,reference,notes,created_by)
          VALUES(?,?,?,?,?,?,?,?,?,?)
        `).run(customerId, String(input.payment_group_id), String(input.payment_date),
          cents/100, String(input.payment_method), input.bank_account_id ?? null,
          input.mobile_banking_account_id ?? null, input.reference ?? null,
          input.notes ?? null, input.created_by ?? null).lastInsertRowid);
        const method = String(input.payment_method);
        const debitAccount = method === 'Cheque' ? 'CHEQUES_RECEIVABLE'
          : method === 'Bank' ? 'BANK'
          : method === 'Mobile Banking' ? 'MOBILE' : 'CASH';
        // This call runs inside the caller's SQLite transaction; exception rolls ALL changes back.
        JournalPostingService.postSource(db, {
          source_type: 'CUSTOMER_ADVANCE_RECEIPT',
          source_id: id,
          entry_date: String(input.payment_date),
          memo: 'Customer advance receipt',
          reference: input.reference ?? null,
          created_by: input.created_by ?? null,
          lines: [
            { system_key: debitAccount, debit: cents/100 },
            { system_key: 'CUSTOMER_ADVANCES', credit: cents/100, party_type:'Customer', party_id: customerId },
          ],
        });
        return { id, amount: cents/100 };
    }
}
export default CustomerAdvanceReceiptService;
