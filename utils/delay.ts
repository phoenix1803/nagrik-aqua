export const DELAYS = {
    auth: 3000,
    weather: 3000,
    drains: 4000,
    reports: 5500,
    simulate: 5000,
    retest: 4000,
    upload: 6000,
    manualRefresh: 3000,
};

export function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
