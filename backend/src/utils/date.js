// Day boundaries use the server's timezone. Set TZ=Asia/Kolkata in production
// so "today" matches the users' calendar day.
export const startOfToday = () => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
};

export const endOfToday = () => {
    const date = new Date();
    date.setHours(23, 59, 59, 999);
    return date;
};
