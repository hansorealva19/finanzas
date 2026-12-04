# Finanzas · Hans y Fiorella (app web)

App sin instalación (HTML + CSS + JavaScript), pensada primero para el celular. Mismos cálculos que el Excel.
Se publica gratis en GitHub Pages; Supabase guarda los datos y el login de los dos. Pasos en **GUIA.md** (viene en el zip).

Esta carpeta **no tiene datos personales**: `data/plantilla.js` es una plantilla vacía. Los datos se cargan una vez desde
`datos-privados/mis-datos.json` (botón en Inicio) y desde ahí viven en Supabase.

| Archivo | Qué hace |
|---|---|
| `index.html` | Página principal |
| `css/styles.css` | Estilos (celular primero, luego laptop) |
| `js/config-nube.js` | ← la URL y la clave pública de Supabase (lo único que se edita) |
| `js/calc.js` | Motor de cálculo (las fórmulas del Excel) |
| `js/store.js`, `js/merge.js`, `js/nube.js` | Guardado en el dispositivo, unión de cambios y sincronización |
| `js/ui.js`, `js/app.js` | Componentes, navegación |
| `js/views-*.js` | Pantallas |
| `js/excel.js` | Botón "Descargar Excel" |
| `js/vendor/` | Apache ECharts 5.6 (Apache 2.0), supabase-js 2.119 (MIT), SheetJS 0.18.5 (Apache 2.0, solo para escribir el Excel) |
| `sw.js`, `manifest.webmanifest`, íconos | Para instalarla en el celular y abrirla sin internet |

## Importar un lote de movimientos

Claude puede convertir capturas o estados de cuenta en un `lote.json`:

```json
[{"fecha": "2026-12-02", "tipo": "Gasto", "categoria": "Delivery", "descripcion": "PedidosYa",
  "cuenta": "Visa Interbank S/", "monto": 32.5, "para": "Compartido"}]
```

**Ajustes → Importar lote** → entran marcados "Por revisar" → se aprueban en Movimientos.
Campos: fecha, tipo, categoria, descripcion, cuenta, monto, cuotas, para (Hans/Fiorella/Compartido), pago, destino, recibido, pctP1, montoP1, notas.
