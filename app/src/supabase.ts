import { createClient } from '@supabase/supabase-js';

// Chave publishable: pode ficar no código do navegador (o acesso aos dados é protegido no banco).
export const supabase = createClient(
  'https://ctjcnnjacjqarmkijdcj.supabase.co',
  'sb_publishable_0bUa7OCfLAFopIUi3R5LUQ_zpT6r-Rf',
);

export const PLANOS_URL = '../#planos';
