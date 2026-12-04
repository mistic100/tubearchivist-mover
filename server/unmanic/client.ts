import { config } from '../config';

export class UnmanicError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = "UnmanicError";
    }
}

export async function unmanicFetch<T>(url: string, method: "GET"): Promise<T>;
export async function unmanicFetch<T>(url: string, method: "POST", body: Record<string, unknown>): Promise<T>;
export async function unmanicFetch<T>(url: string, method: "GET" | "POST", body?: Record<string, unknown>): Promise<T> {
    if (!config.unmanicUrl) {
        throw new UnmanicError(`Unamnic is not configured`, 500);
    }

    const res = await fetch(
        `${config.unmanicUrl}/unmanic/api/v2/${url}`,
        {
            method: method,
            headers: {
                "Content-Type": "application/json",
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(5000),
        }
    );

    if (!res.ok) {
        throw new UnmanicError(
            `Unmanic fetch failed (${res.status}): ${await res.text()}`,
            res.status,
        );
    }

    try {
        return (await res.json()) as T;
    } catch {
        return null as T;
    }
}
