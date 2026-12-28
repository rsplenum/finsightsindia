// The list the search box reads, fetched once when a reader first opens the search.
import { guideIndex, searchIndex } from '../kit/search-index';
export const GET = () => new Response(JSON.stringify([...searchIndex(), ...guideIndex()]), { headers: { 'content-type': 'application/json; charset=utf-8' } });
