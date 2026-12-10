/* The tables page, sort and search in the browser, so their lists load every record instead of the
   API's default 20. The API serves at most 2000 records per request (Spring's default); a hotel's
   tables stay well below this limit for years, and the README names it */
export const LIST_ALL_PARAMS = { size: 1000 } as const;
