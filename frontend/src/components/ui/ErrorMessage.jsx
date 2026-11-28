import { getErrorMessage } from "../../lib/errors";
import Button from "./Button";

export default function ErrorMessage({ error, onRetry, className = "" }) {
    return (
        <div
            role="alert"
            className={`flex flex-col items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between ${className}`}
        >
            <p>{typeof error === "string" ? error : getErrorMessage(error)}</p>
            {onRetry && (
                <Button variant="secondary" size="sm" onClick={() => onRetry()}>
                    Try again
                </Button>
            )}
        </div>
    );
}
