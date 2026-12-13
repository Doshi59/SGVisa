import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const db = url && key ? createClient(url, key) : null;
export const knowledgeFields = 'id,country_code,purpose,module,title,content,source_url,status,checked_on,verified_at';

export async function result(request) {
  const { data, error } = await request;
  if (error) throw new Error(error.message);
  return data;
}
