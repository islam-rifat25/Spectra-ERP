import {
    Fragment,
} from "react";


type TakaSymbolProps = {

    compact?:
        boolean;
};


type TakaTextProps = {

    text:
        unknown;
};


export function TakaSymbol({
    compact =
        false,
}: TakaSymbolProps) {

    return (

        <span
            className={
                compact
                    ? "spectra-taka-symbol spectra-taka-symbol-compact"
                    : "spectra-taka-symbol"
            }
            aria-hidden="true"
        >
            {"\u09F3"}
        </span>
    );
}


export function TakaText({
    text,
}: TakaTextProps) {

    const source =
        String(
            text
            ??
            ""
        );


    if (
        !source.includes(
            "\u09F3"
        )
    ) {

        return (
            <>
                {source}
            </>
        );
    }


    const parts =
        source.split(
            "\u09F3"
        );


    return (

        <span className="spectra-taka-text">

            {
                parts.map(
                    (
                        part,
                        index
                    ) => (

                        <Fragment
                            key={
                                index
                            }
                        >

                            {
                                index >
                                0
                                    ? (
                                        <TakaSymbol
                                            compact
                                        />
                                    )
                                    : null
                            }

                            {part}

                        </Fragment>
                    )
                )
            }

        </span>
    );
}


export function takaNode(
    text:
        unknown
) {

    return (
        <TakaText
            text={
                text
            }
        />
    );
}


export default TakaSymbol;