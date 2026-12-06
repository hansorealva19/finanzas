/* Plantilla VACÍA (es lo único que se publica). Tus datos reales NO van aquí: se cargan una sola vez desde
   datos-privados/mis-datos.json (botón 'Cargar mis datos') y desde ahí viven en Supabase. */
window.DATOS_INICIALES = {
 "config": {
  "version": 2,
  "personas": {
   "p1": "Persona 1",
   "p2": "Persona 2"
  },
  "mesSel": "",
  "fondo": {
   "meses": 6,
   "metaUSD": 0
  },
  "pareja": {
   "cuentaDepa": "",
   "cuentaHipoteca": ""
  },
  "planSaldos": "",
  "hipoteca": {
   "valor": 450000,
   "inicial": 90000,
   "tea": 0.08,
   "plazoAnios": 20,
   "desgravamenMensual": 0.0005,
   "seguroInmuebleAnual": 0.003,
   "primeraCuota": "2027-03-15",
   "extraMensual": 0,
   "prepagos": []
  }
 },
 "categorias": {
  "gasto": [
   {
    "nombre": "Alquiler",
    "grupo": "Vivienda",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Mantenimiento del edificio",
    "grupo": "Vivienda",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Arbitrios y predial",
    "grupo": "Vivienda",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Hogar y reparaciones",
    "grupo": "Vivienda",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Luz",
    "grupo": "Servicios",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Agua",
    "grupo": "Servicios",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Gas",
    "grupo": "Servicios",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Internet y cable",
    "grupo": "Servicios",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Celular",
    "grupo": "Servicios",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Supermercado",
    "grupo": "Alimentación",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Mercado",
    "grupo": "Alimentación",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Restaurantes",
    "grupo": "Alimentación",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Delivery",
    "grupo": "Alimentación",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Café y antojos",
    "grupo": "Alimentación",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Taxi / apps",
    "grupo": "Transporte",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Transporte público",
    "grupo": "Transporte",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Combustible",
    "grupo": "Transporte",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Auto: mantenimiento, SOAT, cochera",
    "grupo": "Transporte",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Seguro de salud / EPS",
    "grupo": "Salud",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Médico y farmacia",
    "grupo": "Salud",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Intereses y seguros de préstamos",
    "grupo": "Deudas y comisiones",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Comisiones y membresía de tarjeta",
    "grupo": "Deudas y comisiones",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Comisiones bancarias e ITF",
    "grupo": "Deudas y comisiones",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Ropa y calzado",
    "grupo": "Personal",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Cuidado personal",
    "grupo": "Personal",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Gimnasio y deporte",
    "grupo": "Personal",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Educación y cursos",
    "grupo": "Personal",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Salidas y entretenimiento",
    "grupo": "Ocio",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Viajes",
    "grupo": "Ocio",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Suscripciones",
    "grupo": "Ocio",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Apoyo familiar",
    "grupo": "Familia",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Regalos",
    "grupo": "Familia",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Pareja (sin detalle)",
    "grupo": "Familia",
    "esencial": false,
    "noPresupuesto": true,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Mascotas",
    "grupo": "Familia",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Impuestos",
    "grupo": "Otros",
    "esencial": true,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Otros gastos",
    "grupo": "Otros",
    "esencial": false,
    "noPresupuesto": false,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   },
   {
    "nombre": "Ajuste de saldo (-)",
    "grupo": "Otros",
    "esencial": false,
    "noPresupuesto": true,
    "presupuesto": {
     "comp": 0,
     "p1": 0,
     "p2": 0
    }
   }
  ],
  "ingreso": [
   {
    "nombre": "Sueldo",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Gratificación",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "CTS",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Bonos y utilidades",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Honorarios (4ta categoría)",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Intereses y dividendos",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Alquiler recibido",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Reembolsos",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "De la pareja (sin detalle)",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Regalos recibidos",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Otros ingresos",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   },
   {
    "nombre": "Ajuste de saldo (+)",
    "esperadoPEN": 0,
    "esperadoUSD": 0
   }
  ],
  "transferencia": [
   "Entre cuentas",
   "Cambio de moneda",
   "Pago de tarjeta",
   "Pago a capital (préstamo)",
   "Aporte a inversión / ahorro",
   "Retiro de inversión / ahorro",
   "Aporte al departamento",
   "Liquidación pareja"
  ],
  "grupos": [
   "Vivienda",
   "Servicios",
   "Alimentación",
   "Transporte",
   "Salud",
   "Deudas y comisiones",
   "Personal",
   "Ocio",
   "Familia",
   "Otros"
  ]
 },
 "tiposCuenta": [
  "Banco",
  "Ahorro / DPF",
  "Billetera",
  "Efectivo",
  "Tarjeta de crédito",
  "Préstamo",
  "Inversión",
  "Inmueble",
  "Otro"
 ],
 "usos": [
  "Uso diario",
  "Sueldo",
  "Ahorro",
  "Ahorro para un proyecto",
  "CTS",
  "Inversión",
  "Tarjeta",
  "Deuda",
  "Inmueble",
  "Otro"
 ],
 "cuentas": [],
 "movimientos": [],
 "reglasReparto": [
  {
   "desde": "2026-01-01",
   "regla": "50/50",
   "pctP1": null,
   "nota": "Cámbiala si acuerdan otra regla"
  }
 ],
 "gastosFijos": [],
 "planes": [],
 "planPagos": [],
 "metas": [],
 "valorizaciones": [],
 "tasas": [],
 "inversiones": [],
 "tarjetas": [],
 "prestamos": [],
 "hipotecas": []
};
