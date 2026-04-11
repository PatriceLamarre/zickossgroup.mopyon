/*import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = url && key ? createClient(url, key) : null;*/
//SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsbmN1aXZvZWtkZHVpZGJjanBnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Mzc3NjgwOCwiZXhwIjoyMDg5MzUyODA4fQ.qIcljXr1B8HeaS_SJ9yKXuZLm8v6H3JeriFtIlD_0v0

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key =process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = url && key ? createClient(url, key) : null;