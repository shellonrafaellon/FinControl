
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

// OBS: Em produção, use variáveis de ambiente (import.meta.env.VITE_SUPABASE_URL)
// Usando as chaves fornecidas no prompt:
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://pxbdkvjskhnhqwdhefbs.supabase.co';
const supabaseKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4YmRrdmpza2huaHF3ZGhlZmJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM1MTQyODIsImV4cCI6MjA3OTA5MDI4Mn0.FmL4CLfky8LZD1HEfPbsqCc7ZW4W1ByuHOULO2pHIAo';

export const supabase = createClient(supabaseUrl, supabaseKey);
