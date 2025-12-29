// Defines an asynchronous function named apiFetch thst returns a Promise of type T

export async function apiFetch<T>(
    url: string, // the API endpoint to call (e.g. "/tasks")
    options: RequestInit = {} //optional fetch configuration (method , headers, body,etc..)
) : Promise<T> {

    // Retrieves the stored access token from localStorage (used for authentication)
    const token = localStorage.getItem("accessToken");

    // sends an http request to the backend using the Fetch API
    const response = await fetch(`/api${url}`, {
        ...options, //spreads any custom fetch options provided by the caller
        headers: {
            "Content-Type": "application/json", // ensure the request body is a JSON
            ...(token ? { Authorization: `Bearer ${token}` } : {} ),
            // if a token exists , add an Authorization header with a Bearer token
            ...options.headers, // Allows the caller to override or add additional headers
        }
    });

    // check if the response status is Not in the 200-299 range
    if (!response.ok) {
        const text = await response.text(); // reads the error message from the response body
        throw new Error(text || "API error "); // throws a descriptive errors for the caller
    }

    // Parses and returns the JSOn response body as type T
    return response.json();
}