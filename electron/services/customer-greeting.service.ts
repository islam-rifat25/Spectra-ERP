/*
 * SPECTRA BENGALI CUSTOMER GREETINGS V2
 *
 * Customer-facing transactional messages.
 * Business modules create events only.
 * The Communication Engine remains responsible for sending.
 */

export class CustomerGreetingService {

    private static clean(
        value:
            unknown,

        fallback:
            string
    ):
        string {

        const result =
            String(
                value ??
                ""
            ).trim();

        return (
            result ||
            fallback
        );
    }


    private static fill(
        template:
            string,

        values:
            Record<
                string,
                unknown
            >
    ):
        string {

        let output =
            template;


        for (
            const [
                key,
                value
            ]
            of
            Object.entries(
                values
            )
        ) {

            output =
                output
                    .split(
                        "{"
                        +
                        key
                        +
                        "}"
                    )
                    .join(
                        String(
                            value ??
                            ""
                        )
                    );
        }


        return output;
    }


    private static money(
        value:
            unknown
    ):
        string {

        const amount =
            Number(
                value
            );


        const safe =
            Number.isFinite(
                amount
            )
                ? Math.max(
                    0,
                    amount
                )
                : 0;


        return new Intl.NumberFormat(
            "bn-BD",
            {
                minimumFractionDigits:
                    2,

                maximumFractionDigits:
                    2,
            }
        ).format(
            safe
        );
    }


    static invoiceCreated(
        customerName:
            unknown,

        invoiceNumber:
            unknown
    ):
        string {

        const name =
            this.clean(
                customerName,
                "\u0997\u09cd\u09b0\u09be\u09b9\u0995"
            );


        const invoice =
            this.clean(
                invoiceNumber,
                "-"
            );


        const template =
            "\u09aa\u09cd\u09b0\u09bf\u09df {name} \u09ad\u09be\u0987, \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u0989\u09aa\u09b0 \u0986\u09b8\u09cd\u09a5\u09be \u09b0\u09be\u0996\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u0986\u09aa\u09a8\u09be\u09b0 {invoice} \u09a8\u09ae\u09cd\u09ac\u09b0 \u0987\u09a8\u09ad\u09df\u09c7\u09b8\u099f\u09bf \u09a4\u09c8\u09b0\u09bf \u0995\u09b0\u09be \u09b9\u09df\u09c7\u099b\u09c7\u0964 \u0987\u09a8\u09ad\u09df\u09c7\u09b8\u09c7\u09b0 \u0995\u09aa\u09bf\u099f\u09bf \u098f\u0987 \u09ac\u09be\u09b0\u09cd\u09a4\u09be\u09b0 \u09b8\u09be\u09a5\u09c7 \u09b8\u0982\u09af\u09c1\u0995\u09cd\u09a4 \u0995\u09b0\u09be \u09b9\u09b2\u09cb\u0964 \u0995\u09cb\u09a8\u09cb \u09a4\u09a5\u09cd\u09af \u09ac\u09be \u09b8\u09b9\u09af\u09cb\u0997\u09bf\u09a4\u09be\u09b0 \u09aa\u09cd\u09b0\u09df\u09cb\u099c\u09a8 \u09b9\u09b2\u09c7 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09af\u09cb\u0997\u09be\u09af\u09cb\u0997 \u0995\u09b0\u09c1\u09a8\u0964 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09a5\u09be\u0995\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u2014 \u09b8\u09cd\u09aa\u09c7\u0995\u09cd\u099f\u09cd\u09b0\u09be \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u09a1 \u0989\u09a1\u0993\u09df\u09be\u09b0\u09cd\u0995\u09b8";


        return this.fill(
            template,
            {
                name,
                invoice,
            }
        );
    }


    static paymentReceived(
        customerName:
            unknown,

        invoiceNumber:
            unknown,

        receiptNumber:
            unknown,

        receivedAmount:
            unknown,

        remainingDue:
            unknown
    ):
        string {

        const name =
            this.clean(
                customerName,
                "\u0997\u09cd\u09b0\u09be\u09b9\u0995"
            );


        const invoice =
            this.clean(
                invoiceNumber,
                "-"
            );


        const receipt =
            this.clean(
                receiptNumber,
                "-"
            );


        const template =
            "\u09aa\u09cd\u09b0\u09bf\u09df {name} \u09ad\u09be\u0987, \u0986\u09aa\u09a8\u09be\u09b0 {invoice} \u09a8\u09ae\u09cd\u09ac\u09b0 \u0987\u09a8\u09ad\u09df\u09c7\u09b8\u09c7\u09b0 \u09ac\u09bf\u09aa\u09b0\u09c0\u09a4\u09c7 \u09f3{received} \u09aa\u09c7\u09ae\u09c7\u09a8\u09cd\u099f \u0986\u09ae\u09b0\u09be \u0997\u09cd\u09b0\u09b9\u09a3 \u0995\u09b0\u09c7\u099b\u09bf\u0964 \u0986\u09aa\u09a8\u09be\u09b0 \u09aa\u09c7\u09ae\u09c7\u09a8\u09cd\u099f \u09b0\u09b8\u09bf\u09a6 {receipt} \u098f\u0987 \u09ac\u09be\u09b0\u09cd\u09a4\u09be\u09b0 \u09b8\u09be\u09a5\u09c7 \u09b8\u0982\u09af\u09c1\u0995\u09cd\u09a4 \u0995\u09b0\u09be \u09b9\u09b2\u09cb\u0964 \u09ac\u09b0\u09cd\u09a4\u09ae\u09be\u09a8\u09c7 \u0986\u09aa\u09a8\u09be\u09b0 \u09ac\u0995\u09c7\u09df\u09be \u09f3{due}\u0964 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09a5\u09be\u0995\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u2014 \u09b8\u09cd\u09aa\u09c7\u0995\u09cd\u099f\u09cd\u09b0\u09be \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u09a1 \u0989\u09a1\u0993\u09df\u09be\u09b0\u09cd\u0995\u09b8";


        return this.fill(
            template,
            {
                name,
                invoice,
                receipt,

                received:
                    this.money(
                        receivedAmount
                    ),

                due:
                    this.money(
                        remainingDue
                    ),
            }
        );
    }


    static productionStatus(
        customerName:
            unknown,

        productName:
            unknown,

        invoiceNumber:
            unknown,

        status:
            unknown
    ):
        string {

        const name =
            this.clean(
                customerName,
                "\u0997\u09cd\u09b0\u09be\u09b9\u0995"
            );


        const product =
            this.clean(
                productName,
                "\u09aa\u09a3\u09cd\u09af"
            );


        const invoice =
            this.clean(
                invoiceNumber,
                "-"
            );


        const currentStatus =
            String(
                status ??
                ""
            ).trim();


        let template:
            string;


        if (
            currentStatus ===
            "Running"
        ) {

            template =
                "\u09aa\u09cd\u09b0\u09bf\u09df {name} \u09ad\u09be\u0987, \u0986\u09aa\u09a8\u09be\u09b0 {product} \u09aa\u09a3\u09cd\u09af\u09c7\u09b0 \u0995\u09be\u099c \u09b6\u09c1\u09b0\u09c1 \u09b9\u09df\u09c7\u099b\u09c7\u0964 \u0987\u09a8\u09ad\u09df\u09c7\u09b8 \u09a8\u09ae\u09cd\u09ac\u09b0: {invoice}\u0964 \u0986\u09aa\u09a8\u09be\u09b0 \u09aa\u09a3\u09cd\u09af\u09c7\u09b0 \u0995\u09be\u099c\u09c7\u09b0 \u0985\u0997\u09cd\u09b0\u0997\u09a4\u09bf \u09b8\u09ae\u09cd\u09aa\u09b0\u09cd\u0995\u09c7 \u0986\u09ae\u09b0\u09be \u0986\u09aa\u09a8\u09be\u0995\u09c7 \u099c\u09be\u09a8\u09bf\u09df\u09c7 \u09b0\u09be\u0996\u09ac\u0964 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09a5\u09be\u0995\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u2014 \u09b8\u09cd\u09aa\u09c7\u0995\u09cd\u099f\u09cd\u09b0\u09be \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u09a1 \u0989\u09a1\u0993\u09df\u09be\u09b0\u09cd\u0995\u09b8";
        }
        else if (
            currentStatus ===
            "Ready"
            ||
            currentStatus ===
            "Completed"
        ) {

            template =
                "\u09aa\u09cd\u09b0\u09bf\u09df {name} \u09ad\u09be\u0987, \u0986\u09aa\u09a8\u09be\u09b0 {product} \u09aa\u09a3\u09cd\u09af\u099f\u09bf\u09b0 \u09aa\u09cd\u09b0\u09b8\u09cd\u09a4\u09c1\u09a4\u0995\u09b0\u09a3 \u0995\u09be\u099c \u09b8\u09ae\u09cd\u09aa\u09a8\u09cd\u09a8 \u09b9\u09df\u09c7\u099b\u09c7\u0964 \u0987\u09a8\u09ad\u09df\u09c7\u09b8 \u09a8\u09ae\u09cd\u09ac\u09b0: {invoice}\u0964 \u0986\u09aa\u09a8\u09be\u09b0 \u09aa\u09a3\u09cd\u09af\u099f\u09bf \u098f\u0996\u09a8 \u09a1\u09c7\u09b2\u09bf\u09ad\u09be\u09b0\u09bf\u09b0 \u099c\u09a8\u09cd\u09af \u09aa\u09cd\u09b0\u09b8\u09cd\u09a4\u09c1\u09a4 \u0986\u099b\u09c7\u0964 \u0986\u09aa\u09a8\u09bf \u099a\u09be\u0987\u09b2\u09c7 \u09b8\u09c1\u09ac\u09bf\u09a7\u09be\u099c\u09a8\u0995 \u09b8\u09ae\u09df\u09c7 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09af\u09cb\u0997\u09be\u09af\u09cb\u0997 \u0995\u09b0\u09c7 \u09aa\u09a3\u09cd\u09af\u099f\u09bf \u09a1\u09c7\u09b2\u09bf\u09ad\u09be\u09b0\u09bf \u09a8\u09bf\u09a4\u09c7 \u09aa\u09be\u09b0\u09c7\u09a8\u0964 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09a5\u09be\u0995\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u2014 \u09b8\u09cd\u09aa\u09c7\u0995\u09cd\u099f\u09cd\u09b0\u09be \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u09a1 \u0989\u09a1\u0993\u09df\u09be\u09b0\u09cd\u0995\u09b8";
        }
        else if (
            currentStatus ===
            "Delivered"
        ) {

            template =
                "\u09aa\u09cd\u09b0\u09bf\u09df {name} \u09ad\u09be\u0987, \u0986\u09aa\u09a8\u09be\u09b0 {product} \u09aa\u09a3\u09cd\u09af\u099f\u09bf \u09b8\u09ab\u09b2\u09ad\u09be\u09ac\u09c7 \u09a1\u09c7\u09b2\u09bf\u09ad\u09be\u09b0\u09bf \u09b8\u09ae\u09cd\u09aa\u09a8\u09cd\u09a8 \u09b9\u09df\u09c7\u099b\u09c7\u0964 \u0987\u09a8\u09ad\u09df\u09c7\u09b8 \u09a8\u09ae\u09cd\u09ac\u09b0: {invoice}\u0964 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09aa\u09a3\u09cd\u09af \u0993 \u09b8\u09c7\u09ac\u09be \u0997\u09cd\u09b0\u09b9\u09a3 \u0995\u09b0\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09aa\u09a8\u09be\u0995\u09c7 \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u09ad\u09ac\u09bf\u09b7\u09cd\u09af\u09a4\u09c7\u0993 \u0986\u09aa\u09a8\u09be\u09b0 \u09aa\u09be\u09b6\u09c7 \u09a5\u09be\u0995\u09a4\u09c7 \u09aa\u09be\u09b0\u09b2\u09c7 \u0986\u09ae\u09b0\u09be \u0986\u09a8\u09a8\u09cd\u09a6\u09bf\u09a4 \u09b9\u09ac\u0964 \u2014 \u09b8\u09cd\u09aa\u09c7\u0995\u09cd\u099f\u09cd\u09b0\u09be \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u09a1 \u0989\u09a1\u0993\u09df\u09be\u09b0\u09cd\u0995\u09b8";
        }
        else {

            template =
                "\u09aa\u09cd\u09b0\u09bf\u09df {name} \u09ad\u09be\u0987, \u0986\u09aa\u09a8\u09be\u09b0 {product} \u09aa\u09a3\u09cd\u09af\u09c7\u09b0 \u09ac\u09b0\u09cd\u09a4\u09ae\u09be\u09a8 \u0985\u09ac\u09b8\u09cd\u09a5\u09be \u09b9\u09be\u09b2\u09a8\u09be\u0997\u09be\u09a6 \u0995\u09b0\u09be \u09b9\u09df\u09c7\u099b\u09c7\u0964 \u0987\u09a8\u09ad\u09df\u09c7\u09b8 \u09a8\u09ae\u09cd\u09ac\u09b0: {invoice}\u0964 \u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09b8\u09be\u09a5\u09c7 \u09a5\u09be\u0995\u09be\u09b0 \u099c\u09a8\u09cd\u09af \u0986\u09a8\u09cd\u09a4\u09b0\u09bf\u0995 \u09a7\u09a8\u09cd\u09af\u09ac\u09be\u09a6\u0964 \u2014 \u09b8\u09cd\u09aa\u09c7\u0995\u09cd\u099f\u09cd\u09b0\u09be \u09a1\u09bf\u099c\u09be\u0987\u09a8 \u0985\u09cd\u09af\u09be\u09a8\u09cd\u09a1 \u0989\u09a1\u0993\u09df\u09be\u09b0\u09cd\u0995\u09b8";
        }


        return this.fill(
            template,
            {
                name,
                product,
                invoice,
            }
        );
    }
}


export default CustomerGreetingService;
