/** A client may complete or cancel a request only while the firm has not taken it in charge. */
export const OPEN_FOR_CLIENT = "à qualifier";
export const CANCELLED = "annulé";
export const clientCanChange = (status: string) => status === OPEN_FOR_CLIENT;
