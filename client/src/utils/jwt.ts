export type DecodedToken = {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    iat: number;
    exp: number;
};

export function decodeJWT(token: string): DecodedToken | null {
    try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        return payload as DecodedToken;
    } catch (error) {
        console.error("Error decoding JWT:", error);
        return null;
    }
}

export function isTokenExpired(token: string | null): boolean {
    if (!token) return true;

    try {
        const payload = JSON.parse(atob(token.split(".")[1]));
        const expirationTime = payload.exp * 1000 * 24 * 60 * 60; // ms
        return Date.now() >= expirationTime;
    } catch (error) {
        console.error("Error checking token expiration:", error);
        return true;
    }
}
