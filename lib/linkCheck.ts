/** True when the search box holds a link rather than a product name. Shared by the browser and the server. */
export const looksLikeLink = (s: string) => /^\s*(https?:\/\/|www\.|amzn\.to\/|a\.co\/)\S+\s*$/i.test(s);
