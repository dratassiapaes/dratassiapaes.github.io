/* Onde os dados são guardados. Os valores abaixo são identificadores públicos, não senhas: quem protege os dados é o login
   e as regras do servidor (RLS no Supabase, firestore.rules no Firebase).
   Para mudar de nuvem: preencha "firebase" e troque o tipo para 'firebase'. Mantenha "supabase" preenchido: cada aparelho
   busca lá o que faltar antes de mudar. */
const NUVEM = {
  tipo: 'firebase',
  supabase: { url: 'https://fkrlcsdjhxwwyvmrdvxr.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZrcmxjc2RqaHh3d3l2bXJkdnhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MDA3MzMsImV4cCI6MjEwODk3NjczM30.YEKePuzpJ2qX5yFxYz3qmnRKKArlAZU8dHb8SV6Gj78' },
  firebase: { apiKey: 'AIzaSyBGtfkusQhd7eymcnSZGJRnyuoNR4AjOzw', projectId: 'dra-tassia' },
};
