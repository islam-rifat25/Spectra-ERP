export function spectraConfirm(message: string): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        const existing = document.querySelector(
            '[data-spectra-confirm-dialog="true"]'
        );

        if (existing) {
            resolve(false);
            return;
        }

        const previousFocus =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;

        const overlay = document.createElement("div");
        overlay.dataset.spectraConfirmDialog = "true";

        Object.assign(overlay.style, {
            position: "fixed",
            inset: "0",
            zIndex: "2147483647",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "rgba(3, 8, 15, 0.76)",
            backdropFilter: "blur(7px)",
            WebkitBackdropFilter: "blur(7px)",
            fontFamily: '"Raleway", "Segoe UI", sans-serif',
        });

        const modal = document.createElement("div");

        modal.setAttribute("role", "alertdialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute(
            "aria-label",
            "Switch Company Confirmation"
        );

        Object.assign(modal.style, {
            position: "relative",
            width: "min(520px, calc(100vw - 48px))",
            boxSizing: "border-box",
            overflow: "hidden",
            borderRadius: "18px",
            border: "1px solid rgba(255, 122, 0, 0.48)",
            background:
                "linear-gradient(145deg, #111b27 0%, #0b1520 55%, #09131d 100%)",
            boxShadow:
                "0 26px 80px rgba(0,0,0,.58), 0 0 0 1px rgba(255,122,0,.05)",
            color: "#f5f7fb",
            transform: "translateY(8px) scale(.985)",
            opacity: "0",
            transition:
                "opacity 160ms ease, transform 160ms ease",
        });

        const accent = document.createElement("div");

        Object.assign(accent.style, {
            height: "2px",
            width: "100%",
            background:
                "linear-gradient(90deg, transparent, #ff7a00, #ff9a2f, transparent)",
            opacity: ".9",
        });

        const content = document.createElement("div");

        Object.assign(content.style, {
            padding: "24px 24px 22px",
        });

        const header = document.createElement("div");

        Object.assign(header.style, {
            display: "flex",
            alignItems: "flex-start",
            gap: "15px",
        });

        const icon = document.createElement("div");
        icon.textContent = "⇄";

        Object.assign(icon.style, {
            width: "46px",
            height: "46px",
            minWidth: "46px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "13px",
            border: "1px solid rgba(255,122,0,.32)",
            background: "rgba(255,122,0,.11)",
            color: "#ff8413",
            fontSize: "24px",
            fontWeight: "700",
            lineHeight: "1",
            boxShadow: "inset 0 0 18px rgba(255,122,0,.04)",
        });

        const textArea = document.createElement("div");

        Object.assign(textArea.style, {
            flex: "1",
            minWidth: "0",
            paddingTop: "1px",
        });

        const title = document.createElement("div");
        title.textContent = "Switch Company";

        Object.assign(title.style, {
            margin: "0",
            color: "#f7f9fc",
            fontSize: "19px",
            fontWeight: "800",
            letterSpacing: "-0.25px",
            lineHeight: "1.3",
        });

        const subtitle = document.createElement("div");
        subtitle.textContent =
            "Confirm before changing the active company.";

        Object.assign(subtitle.style, {
            marginTop: "4px",
            color: "#7f91a6",
            fontSize: "12px",
            fontWeight: "500",
            lineHeight: "1.5",
        });

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = "×";
        closeButton.setAttribute("aria-label", "Close");

        Object.assign(closeButton.style, {
            position: "absolute",
            top: "16px",
            right: "17px",
            width: "34px",
            height: "34px",
            padding: "0",
            border: "0",
            borderRadius: "9px",
            background: "transparent",
            color: "#9cadbd",
            cursor: "pointer",
            fontSize: "25px",
            fontFamily: '"Segoe UI", sans-serif',
            lineHeight: "30px",
            transition: "all 140ms ease",
        });

        closeButton.onmouseenter = () => {
            closeButton.style.background =
                "rgba(255,255,255,.055)";
            closeButton.style.color = "#ffffff";
        };

        closeButton.onmouseleave = () => {
            closeButton.style.background = "transparent";
            closeButton.style.color = "#9cadbd";
        };

        const messageBox = document.createElement("div");
        messageBox.textContent = message;

        Object.assign(messageBox.style, {
            marginTop: "20px",
            padding: "15px 16px",
            borderRadius: "12px",
            border: "1px solid rgba(139,157,178,.14)",
            background: "rgba(4, 11, 19, .34)",
            color: "#a9b8c8",
            fontSize: "13.5px",
            fontWeight: "500",
            lineHeight: "1.65",
        });

        const separator = document.createElement("div");

        Object.assign(separator.style, {
            height: "1px",
            margin: "22px 0 18px",
            background:
                "linear-gradient(90deg, transparent, rgba(151,169,190,.16), transparent)",
        });

        const actions = document.createElement("div");

        Object.assign(actions.style, {
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "11px",
        });

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.textContent = "Cancel";

        Object.assign(cancelButton.style, {
            minWidth: "100px",
            height: "42px",
            padding: "0 18px",
            borderRadius: "11px",
            border: "1px solid rgba(255,122,0,.36)",
            background: "rgba(255,122,0,.025)",
            color: "#ff8a1d",
            fontFamily: "inherit",
            fontSize: "13px",
            fontWeight: "750",
            cursor: "pointer",
            outline: "none",
            transition: "all 140ms ease",
        });

        cancelButton.onmouseenter = () => {
            cancelButton.style.background =
                "rgba(255,122,0,.09)";
            cancelButton.style.borderColor =
                "rgba(255,122,0,.58)";
        };

        cancelButton.onmouseleave = () => {
            cancelButton.style.background =
                "rgba(255,122,0,.025)";
            cancelButton.style.borderColor =
                "rgba(255,122,0,.36)";
        };

        const confirmButton = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.textContent = "⇄  Switch Company";

        Object.assign(confirmButton.style, {
            minWidth: "158px",
            height: "42px",
            padding: "0 19px",
            borderRadius: "11px",
            border: "1px solid #ff8618",
            background:
                "linear-gradient(180deg, #ff8618 0%, #ff7300 100%)",
            color: "#111820",
            fontFamily: "inherit",
            fontSize: "13px",
            fontWeight: "850",
            cursor: "pointer",
            outline: "none",
            boxShadow:
                "0 8px 22px rgba(255,122,0,.20), inset 0 1px rgba(255,255,255,.22)",
            transition:
                "transform 120ms ease, filter 120ms ease, box-shadow 120ms ease",
        });

        confirmButton.onmouseenter = () => {
            confirmButton.style.filter = "brightness(1.08)";
            confirmButton.style.boxShadow =
                "0 10px 27px rgba(255,122,0,.28), inset 0 1px rgba(255,255,255,.25)";
        };

        confirmButton.onmouseleave = () => {
            confirmButton.style.filter = "none";
            confirmButton.style.boxShadow =
                "0 8px 22px rgba(255,122,0,.20), inset 0 1px rgba(255,255,255,.22)";
        };

        confirmButton.onmousedown = () => {
            confirmButton.style.transform = "scale(.98)";
        };

        confirmButton.onmouseup = () => {
            confirmButton.style.transform = "scale(1)";
        };

        textArea.appendChild(title);
        textArea.appendChild(subtitle);

        header.appendChild(icon);
        header.appendChild(textArea);

        actions.appendChild(cancelButton);
        actions.appendChild(confirmButton);

        content.appendChild(header);
        content.appendChild(messageBox);
        content.appendChild(separator);
        content.appendChild(actions);

        modal.appendChild(accent);
        modal.appendChild(content);
        modal.appendChild(closeButton);

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        let completed = false;

        const finish = (result: boolean) => {
            if (completed) {
                return;
            }

            completed = true;

            document.removeEventListener(
                "keydown",
                handleKeyDown,
                true
            );

            modal.style.opacity = "0";
            modal.style.transform =
                "translateY(7px) scale(.985)";
            overlay.style.opacity = "0";

            window.setTimeout(() => {
                overlay.remove();

                try {
                    previousFocus?.focus();
                }
                catch {}

                resolve(result);
            }, 130);
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                finish(false);
                return;
            }

            if (event.key === "Enter") {
                event.preventDefault();
                finish(true);
            }
        };

        cancelButton.addEventListener(
            "click",
            () => finish(false)
        );

        closeButton.addEventListener(
            "click",
            () => finish(false)
        );

        confirmButton.addEventListener(
            "click",
            () => finish(true)
        );

        overlay.addEventListener(
            "mousedown",
            (event) => {
                if (event.target === overlay) {
                    finish(false);
                }
            }
        );

        document.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

        requestAnimationFrame(() => {
            overlay.style.transition =
                "opacity 150ms ease";

            modal.style.opacity = "1";
            modal.style.transform =
                "translateY(0) scale(1)";

            confirmButton.focus();
        });
    });
}
