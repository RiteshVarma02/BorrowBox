import { TransactionTypes } from "../../../lib/constants";

export default function TypeBadge({ type }) {
    const lent = type === TransactionTypes.LEND;
    return (
        <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${lent ? "text-amber-700" : "text-violet-700"}`}
        >
            <span aria-hidden="true">{lent ? "↗" : "↙"}</span>
            {lent ? "Lent" : "Borrowed"}
        </span>
    );
}
