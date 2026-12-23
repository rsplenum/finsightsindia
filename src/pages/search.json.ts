// The list the search box reads, fetched once when a reader first opens the search.
import { searchIndex } from '../kit/search-index';
export const GET = () => new Response(JSON.stringify(searchIndex()), { headers: { 'content-type': 'application/json; charset=utf-8' } });
