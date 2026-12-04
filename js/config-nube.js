/* ============================================================
   CONEXIÓN CON SUPABASE — se edita UNA sola vez (lo hace Hans).
   Copia estos dos datos de Supabase → Project Settings → API Keys
   (o el botón "Connect" del proyecto):
     url     → Project URL   (https://xxxxxxxx.supabase.co)
     anonKey → Publishable key (sb_publishable_…) o la "anon public" (eyJ…)
   Es seguro que estén aquí: esa clave es pública por diseño. Lo que
   protege los datos son los permisos (RLS) del archivo supabase/setup.sql:
   solo los correos que pongas ahí pueden leer o escribir.
   NUNCA pongas aquí la clave "service_role" ni la "secret".
   Si los dejas vacíos, la app funciona solo en este navegador.
   ============================================================ */
window.NUBE = {
  url: "https://iptkbwjdvuknqrygwmak.supabase.co",
  anonKey: "sb_publishable_e70jIDMjNaqa1PTsep9z-g_skVK5O5n",
};
