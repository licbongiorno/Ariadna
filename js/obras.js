// ============================================================
// Obras sociales y prepagas habituales en la provincia de Córdoba (lista orientativa:
// cada profesional puede escribir cualquier otra).
// Sirve para sugerir mientras se escribe y para unificar cómo se muestran
// ("apross", "Apross" y "A.P.R.O.S.S." quedan todas como "APROSS").
// n: nombre que se guarda y se muestra · d: descripción · a: otras formas de escribirla
// ============================================================

export const OBRAS = [
  // Sin cobertura / formas de pago
  { n: "Particular", d: "Pago directo, sin obra social", a: ["particulares", "privado", "sin obra social"] },
  { n: "Reintegro", d: "Con factura para pedir reintegro a la obra social", a: ["reintegros", "con reintegro"] },

  // Estatales y provinciales
  { n: "APROSS", d: "Administración Provincial del Seguro de Salud (Córdoba)", a: ["apross", "ipam", "obra social provincial"] },
  { n: "PAMI", d: "Jubilados y pensionados (INSSJP)", a: ["inssjp", "jubilados"] },
  { n: "IOSFA", d: "Fuerzas Armadas y de Seguridad", a: ["iosfa", "dibpfa", "osfa", "dosuba ejercito"] },
  { n: "Incluir Salud", d: "Ex PROFE: pensiones no contributivas", a: ["profe", "incluir"] },
  { n: "OSPJN", d: "Poder Judicial de la Nación", a: ["poder judicial de la nacion"] },
  { n: "DASPU", d: "Universidad Nacional de Córdoba", a: ["daspu unc", "unc"] },
  { n: "Policía Federal", d: "Obra social de la Policía Federal Argentina", a: ["pfa", "policia federal argentina"] },

  // Prepagas y empresas de medicina privada
  { n: "OSDE", d: "Prepaga", a: ["osde binario", "binario"] },
  { n: "Swiss Medical", d: "Prepaga", a: ["swiss", "smg", "swiss medical group"] },
  { n: "Galeno", d: "Prepaga", a: [] },
  { n: "Medifé", d: "Prepaga", a: ["medife"] },
  { n: "Sancor Salud", d: "Prepaga", a: ["sancor", "sancor seguros"] },
  { n: "Prevención Salud", d: "Prepaga (Grupo Sancor Seguros)", a: ["prevencion", "prevencion salud"] },
  { n: "OMINT", d: "Prepaga", a: [] },
  { n: "Medicus", d: "Prepaga", a: [] },
  { n: "Hospital Italiano", d: "Plan de Salud del Hospital Italiano", a: ["plan de salud hospital italiano", "italiano"] },
  { n: "Avalian", d: "Prepaga (ex ACA Salud)", a: ["aca salud", "aca"] },
  { n: "Jerárquicos Salud", d: "Prepaga", a: ["jerarquicos"] },
  { n: "Federada Salud", d: "Mutual Federada 25 de Junio", a: ["federada", "mutual federada"] },
  { n: "Premedic", d: "Prepaga", a: [] },
  { n: "Hominis", d: "Prepaga", a: [] },
  { n: "Accord Salud", d: "Prepaga (UPCN)", a: ["accord"] },
  { n: "Boreal", d: "Prepaga", a: ["boreal salud"] },
  { n: "Nobis", d: "Prepaga (Córdoba)", a: ["nobis salud"] },
  { n: "Docthos", d: "Prepaga (Córdoba)", a: [] },
  { n: "Luis Pasteur", d: "Prepaga", a: ["pasteur"] },
  { n: "Hospital Alemán", d: "Plan médico del Hospital Alemán", a: ["aleman"] },
  { n: "Hospital Británico", d: "Plan de salud del Hospital Británico", a: ["britanico"] },
  { n: "CEMIC", d: "Plan de salud CEMIC", a: [] },
  { n: "Andar", d: "Obra social de viajantes vendedores", a: ["andar salud"] },
  { n: "A.S.E.", d: "Acción Social de Empresarios", a: ["ase", "accion social de empresarios"] },
  { n: "SADAIC", d: "Obra social de autores y compositores", a: [] },

  // Sindicales nacionales (las más frecuentes)
  { n: "OSECAC", d: "Empleados de comercio", a: ["comercio", "empleados de comercio"] },
  { n: "OSPRERA", d: "Trabajadores rurales", a: ["rurales", "uatre"] },
  { n: "OSUOMRA", d: "Metalúrgicos (UOM)", a: ["uom", "metalurgicos"] },
  { n: "OSPECON", d: "Construcción (UOCRA)", a: ["uocra", "construccion"] },
  { n: "OSMATA", d: "Mecánicos (SMATA)", a: ["smata", "mecanicos"] },
  { n: "OSCHOCA", d: "Camioneros", a: ["camioneros"] },
  { n: "OSFATLYF", d: "Luz y Fuerza", a: ["luz y fuerza", "oslyf"] },
  { n: "OSPLAD", d: "Docentes (CTERA)", a: ["docentes"] },
  { n: "Unión Personal", d: "Personal civil de la Nación (UPCN)", a: ["union personal", "upcn"] },
  { n: "OSPIA", d: "Industria de la alimentación", a: ["alimentacion"] },
  { n: "OSPIM", d: "Industria maderera", a: ["madera", "madereros"] },
  { n: "OSUTHGRA", d: "Gastronómicos y hoteleros", a: ["gastronomicos", "uthgra"] },
  { n: "OSBA", d: "Bancarios", a: ["bancarios", "bancaria"] },
  { n: "OSSEG", d: "Personal de seguros", a: ["seguros"] },
  { n: "OSPEDYC", d: "Entidades deportivas y civiles", a: ["utedyc"] },
  { n: "OSPIP", d: "Industria del plástico", a: ["plasticos"] },
  { n: "OSDEPYM", d: "Dirección de empresas pymes", a: [] },
  { n: "OSPE", d: "Petroleros", a: ["petroleros"] },
  { n: "OSPACP", d: "Personal auxiliar de casas particulares", a: ["casas particulares", "servicio domestico"] },
  { n: "OSPERYH", d: "Encargados de edificios (renta y horizontal)", a: ["encargados de edificio"] },
  { n: "OSPIQYP", d: "Industria química y petroquímica", a: ["quimicos"] },
  { n: "OSPSA", d: "Sanidad (ATSA)", a: ["sanidad", "atsa"] },
  { n: "OSFE", d: "Ferroviarios", a: ["ferroviarios", "ferroviaria"] },
  { n: "OSCTCP", d: "Conductores de transporte colectivo (UTA)", a: ["uta", "colectiveros"] },
  { n: "OSPSIP", d: "Seguridad e investigaciones privadas", a: ["vigiladores", "seguridad privada"] },
  { n: "OSMITA", d: "Supervisores de la industria metalmecánica (ASIMRA)", a: ["asimra"] },
  { n: "OSPICAL", d: "Industria del calzado", a: ["calzado"] },
  { n: "OSPAV", d: "Personal de la actividad vial", a: ["vialidad"] },
  { n: "OSPECOR", d: "Obra social (Córdoba)", a: [] },
  { n: "OSPCRA", d: "Obra social sindical", a: [] },
  { n: "OPDEA", d: "Personal de dirección de empresas de la alimentación", a: [] },
  { n: "OSPOCE", d: "Personal de organismos de control externo", a: [] },
  { n: "OSAPM", d: "Agentes de propaganda médica", a: ["propaganda medica", "visitadores medicos"] },
  { n: "OSDOP", d: "Docentes particulares", a: ["sadop"] },
  // Obras sociales con sede en Córdoba
  { n: "Luz y Fuerza Córdoba", d: "Personal de Luz y Fuerza de Córdoba", a: ["luz y fuerza de cordoba"] },
  { n: "Petroleros de Córdoba", d: "Obra social de petroleros de Córdoba", a: [] },
  { n: "Prensa de Córdoba", d: "Empleados de prensa de Córdoba", a: ["prensa cordoba"] },
  { n: "Taxis Córdoba", d: "Conductores de taxis de Córdoba", a: ["taxistas"] },
  { n: "Gráficos Córdoba", d: "Personal de la industria gráfica de Córdoba", a: ["graficos"] },
  { n: "OSCOEMA", d: "Obreros y empleados municipales", a: ["municipales"] }
];
