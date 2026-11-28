export function getErrorMessage(
    error,
    fallback = "Something went wrong. Please try again.",
) {
    if (!error) return fallback;
    if (error.response?.data?.message) return error.response.data.message;
    if (error.code === "ERR_NETWORK")
        return "Can't reach the server. Is the backend running?";
    return error.message ?? fallback;
}

export function getFieldErrors(error) {
    const list = error?.response?.data?.errors;
    return Array.isArray(list) ? Object.assign({}, ...list) : {};
}
