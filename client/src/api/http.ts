export async function apiFetch<T>(
    url: string,
    options: RequestInit = {}
): Promise<T> {
    const token = localStorage.getItem("accessToken");

    const response = await fetch(`/api${url}`, { // fehler war erstmal hier
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: token } : {}),
            ...(options.headers ?? {}),
        },
    });

    if (response.status === 204) {
        return {} as T;
    }

    if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "API error");
    }


    return response.json();
}