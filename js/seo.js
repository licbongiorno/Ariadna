// ============================================================
// Páginas por profesión y zona (/psicologos/alta-gracia, etc.)
// Las usa el servidor (api/listado.js, sitemap) y el sitio (links "Explorá").
// ============================================================
import { LOCALIDADES } from "./config.js";
import { slugify, fold, obraKey } from "./utils.js";

export const PROFESIONES = [
  {
    slug: "psicologos", value: "Psicólogo/a", plural: "Psicólogos y psicólogas", singular: "psicólogo/a", area: "psicología",
    intro: "La psicología acompaña situaciones como ansiedad, angustia, duelos, problemas de pareja o familia, crianza, estrés o momentos de cambio, a través de la palabra y distintos enfoques terapéuticos."
  },
  {
    slug: "psiquiatras", value: "Psiquiatra", plural: "Psiquiatras", singular: "psiquiatra", area: "psiquiatría",
    intro: "La psiquiatría es la especialidad médica que diagnostica y trata los padecimientos de salud mental, y es quien puede indicar y controlar medicación. Suele trabajar junto con la psicoterapia."
  },
  {
    slug: "acompanantes-terapeuticos", value: "Acompañante Terapéutico", plural: "Acompañantes terapéuticos", singular: "acompañante terapéutico/a", area: "acompañamiento terapéutico",
    intro: "El acompañamiento terapéutico brinda apoyo en la vida cotidiana (en la casa, la escuela o la comunidad), como parte de un tratamiento indicado por un equipo de salud."
  },
  {
    slug: "psicopedagogos", value: "Psicopedagogo/a", plural: "Psicopedagogos y psicopedagogas", singular: "psicopedagogo/a", area: "psicopedagogía",
    intro: "La psicopedagogía aborda las dificultades en el aprendizaje, la atención y la escolaridad, en niñas, niños, adolescentes y personas adultas."
  },
  {
    slug: "terapistas-ocupacionales", value: "Terapista Ocupacional", plural: "Terapistas ocupacionales", singular: "terapista ocupacional", area: "terapia ocupacional",
    intro: "La terapia ocupacional trabaja sobre las ocupaciones significativas de cada persona (vestirse, comer, jugar, escribir, organizarse) para que pueda realizarlas con la mayor autonomía posible.",
    mas: "En las infancias suele abordar el procesamiento sensorial, la motricidad fina y el juego; en personas adultas, la recuperación de habilidades para la vida diaria. Trabaja en articulación con psicomotricidad, kinesiología, psicología y la escuela.",
    cuando: [
      "Dificultades para vestirse, alimentarse o higienizarse de forma independiente.",
      "Hipersensibilidad o poca respuesta a ruidos, texturas, luces o movimientos.",
      "Dificultades en la motricidad fina: agarrar el lápiz, recortar, abrochar.",
      "Torpeza, poca tolerancia a la frustración en el juego o dificultad para organizarse.",
      "Necesidad de adaptaciones en la escuela o en el hogar.",
      "Recuperación de habilidades cotidianas en personas adultas."
    ],
    como: [
      "Evaluación inicial del desempeño en las actividades diarias.",
      "Plan de intervención con objetivos funcionales y medibles.",
      "Sesiones a través del juego y de actividades significativas.",
      "Orientación a la familia y sugerencias de adaptaciones para la casa y la escuela."
    ]
  },
  {
    slug: "arteterapeutas", value: "Arteterapeuta", plural: "Arteterapeutas", singular: "arteterapeuta", area: "arteterapia",
    intro: "La arteterapia usa el dibujo, la pintura, el modelado, la música o el movimiento como forma de expresar y elaborar lo que cuesta poner en palabras. No hace falta saber de arte.",
    mas: "Puede ser un espacio individual o grupal, para infancias, adolescencias y personas adultas. Muchas veces se suma a un tratamiento psicológico o psiquiátrico, en coordinación con el equipo tratante.",
    cuando: [
      "Cuesta poner en palabras lo que te pasa.",
      "Atravesás una situación de angustia, estrés, duelo o un cambio importante.",
      "En niñas y niños, para expresar emociones a través del juego y la creación.",
      "Como complemento de un tratamiento psicológico o psiquiátrico.",
      "Para fortalecer la autoestima, la creatividad o los vínculos en un espacio grupal."
    ]
  },
  {
    slug: "fonoaudiologos", value: "Fonoaudiólogo/a", plural: "Fonoaudiólogos y fonoaudiólogas", singular: "fonoaudiólogo/a", area: "fonoaudiología",
    intro: "La fonoaudiología evalúa y trata la comunicación humana: el lenguaje, el habla, la voz, la audición y también la deglución, en infancias, adolescencias y personas adultas.",
    mas: "En las infancias suele acompañar el desarrollo del lenguaje y la pronunciación; en personas adultas, los problemas de voz o la recuperación del lenguaje después de un ACV. Trabaja en articulación con psicopedagogía, psicología, terapia ocupacional y la escuela.",
    cuando: [
      "Un niño o niña que habla poco, tarde o cuesta entenderle.",
      "Dificultades para pronunciar algunos sonidos.",
      "Tartamudez o bloqueos al hablar.",
      "Disfonía, ronquera o cansancio de la voz.",
      "Dudas sobre cómo oye o si entiende lo que se le dice.",
      "Dificultades para tragar o recuperar el lenguaje en personas adultas."
    ]
  },
  {
    slug: "psicomotricistas", value: "Psicomotricista", plural: "Psicomotricistas", singular: "psicomotricista", area: "psicomotricidad",
    intro: "La psicomotricidad trabaja con el cuerpo, el movimiento y el juego como forma de acompañar el desarrollo y la manera en que cada persona se relaciona con su entorno.",
    mas: "Atiende sobre todo infancias, pero también personas adultas y mayores. Trabaja en articulación con terapia ocupacional, fonoaudiología, psicología y la escuela.",
    cuando: [
      "Torpeza, caídas frecuentes o dificultad para coordinar movimientos.",
      "Retrasos en el desarrollo motor (sentarse, gatear, caminar).",
      "Inquietud motriz o dificultad para quedarse quieto/a.",
      "Inhibición: le cuesta moverse, jugar o explorar.",
      "Dudas sobre el desarrollo en la primera infancia.",
      "Mantener la movilidad y la autonomía en personas mayores."
    ]
  },
  {
    slug: "dai", value: "DAI", plural: "DAI (docentes de apoyo a la inclusión)", pluralMin: "DAI (docentes de apoyo a la inclusión)", sobre: "Sobre el apoyo a la inclusión escolar", singular: "DAI (docente de apoyo a la inclusión)", area: "apoyo a la inclusión escolar",
    intro: "La inclusión escolar acompaña a estudiantes con discapacidad o con necesidades específicas de apoyo para que puedan aprender y participar plenamente en la escuela común.",
    mas: "En Córdoba, el apoyo dentro del aula lo brinda la figura del Docente de Apoyo a la Inclusión (DAI). En otras provincias, como Buenos Aires, se la conoce como MAI o maestra integradora: es el mismo tipo de acompañamiento. Trabaja junto a docentes, equipos directivos y familias, en coordinación con los profesionales tratantes del estudiante.",
    cuando: [
      "Tu hijo o hija tiene CUD y necesita apoyos en la escuela.",
      "La escuela sugiere sumar un/a docente de apoyo a la inclusión (DAI).",
      "Hacen falta adecuaciones curriculares o de acceso.",
      "Querés orientación sobre cómo iniciar el trámite."
    ]
  },
  {
    slug: "salud-mental", value: "", plural: "Profesionales de salud mental", singular: "profesional de salud mental", area: "salud mental",
    intro: "Psicología, psiquiatría, acompañamiento terapéutico, psicopedagogía, terapia ocupacional, arteterapia, fonoaudiología, psicomotricidad, apoyo a la inclusión y otras disciplinas afines: profesionales que atienden en el Valle de Paravachasca y online."
  }
];

export const ONLINE = { slug: "online", nombre: "Online" };

export const ZONAS = LOCALIDADES.map((nombre) => ({ slug: slugify(nombre), nombre }));

export const profesionBySlug = (s) => PROFESIONES.find((p) => p.slug === s) || null;
export const zonaBySlug = (s) => (s === ONLINE.slug ? ONLINE : ZONAS.find((z) => z.slug === s) || null);

export function listadoPath(profSlug, zonaSlug = "") {
  return `/${profSlug}${zonaSlug ? "/" + zonaSlug : ""}`;
}

/** Profesionales activos que corresponden a una profesión (o todas) y a una zona (o todas / online). */
export function matchListado(profs, prof, zona) {
  return profs.filter((p) => p.activo
    && (!prof?.value || p.categoria === prof.value)
    && (!zona || (zona.slug === ONLINE.slug ? !!p.modalidades?.online : p.localidades.some((l) => slugify(l) === zona.slug))));
}

/** Todas las combinaciones con al menos un profesional (para el sitemap y los links internos). */
export function combinaciones(profs) {
  const out = [];
  for (const prof of PROFESIONES) {
    const base = matchListado(profs, prof, null);
    if (!base.length) continue;
    out.push({ prof, zona: null, n: base.length });
    for (const zona of [...ZONAS, ONLINE]) {
      const n = matchListado(base, null, zona).length;
      if (n) out.push({ prof, zona, n });
    }
  }
  return out;
}

export function listadoTitulo(prof, zona) {
  if (!zona) return `${prof.plural} en el Valle de Paravachasca`;
  if (zona.slug === ONLINE.slug) return `${prof.plural} con atención online`;
  return `${prof.plural} en ${zona.nombre}`;
}

// ============================================================
// Páginas por temática (/tema/ansiedad, /tema/duelo/alta-gracia) y por cobertura
// (/obra-social/apross, /obra-social/reintegro). Se arman con lo que cada profesional
// cargó en su ficha: temáticas, enfoque, "sobre mí" y obras sociales.
// ============================================================
export const TEMAS = [
  { slug: "ansiedad", nombre: "Ansiedad y ataques de pánico", re: /\b(ansiedad|ansios|angustia|panico|fobia)/,
    intro: "La ansiedad es una respuesta normal del cuerpo, pero cuando aparece seguido, sin un motivo claro o con ataques de pánico, empieza a ocupar mucho lugar en la vida diaria. Tiene tratamiento y suele responder bien a la psicoterapia." },
  { slug: "depresion", nombre: "Depresión y estados de ánimo", re: /\b(depres|desanimo|tristeza|estados? de(l)? animo|trastornos? del animo)/,
    intro: "La tristeza que dura semanas, la falta de ganas o de energía y la sensación de que nada vale la pena son motivos para consultar. Psicología y psiquiatría pueden trabajar juntas." },
  { slug: "duelo", nombre: "Duelo", re: /\bduelo/,
    intro: "Un duelo no es sólo por una muerte: también una separación, una mudanza o una pérdida de salud. Un espacio de acompañamiento ayuda cuando el dolor se vuelve difícil de sostener." },
  { slug: "adicciones", nombre: "Adicciones y consumos problemáticos", re: /\b(adiccion|consumo|sustancia|alcohol)/,
    intro: "El consumo problemático de alcohol u otras sustancias se trabaja con psicología y, a veces, con psiquiatría y acompañamiento terapéutico. Pedir ayuda es un primer paso valioso." },
  { slug: "pareja", nombre: "Pareja", re: /\bpareja/,
    intro: "Profesionales que atienden consultas de pareja: conflictos, crisis, separaciones o el deseo de mejorar la comunicación." },
  { slug: "familia-y-crianza", nombre: "Familia y crianza", re: /\b(familia|crianza|orientacion a padres|parentalidad|perinatal)/,
    intro: "Consultas sobre la dinámica familiar, la crianza, la llegada de un hijo o hija, la orientación a madres y padres y los vínculos entre generaciones." },
  { slug: "tea", nombre: "TEA y neurodivergencias", re: /\b(tea|autis\w*|espectro autista|neurodiverg\w*|trastornos? del desarrollo)\b/,
    intro: "Acompañamiento a personas con trastorno del espectro autista (TEA) y otras neurodivergencias, y orientación a sus familias, en la infancia y en la adultez." },
  { slug: "tdah", nombre: "TDAH", re: /\b(tdah|tdha|tdh|deficit de atencion|hiperactiv\w*)\b/,
    intro: "Evaluación y acompañamiento del trastorno por déficit de atención con o sin hiperactividad (TDAH), en niñas, niños, adolescentes y personas adultas." },
  { slug: "trastornos-alimentarios", nombre: "Trastornos de la conducta alimentaria", re: /\b(tca|alimentari\w*|alimenticio\w*|anorexia|bulimia|atracon\w*)\b/,
    intro: "Anorexia, bulimia, atracones y otras dificultades con la comida y la imagen corporal (TCA). Suelen requerir un abordaje en equipo." },
  { slug: "violencia", nombre: "Violencias", re: /\b(violencia\w*|maltrato|abuso\w*)\b/,
    intro: "Profesionales que acompañan situaciones de violencia de género, familiar o sexual. Ante una urgencia, la Línea 144 atiende gratis las 24 horas." },
  { slug: "estres", nombre: "Estrés y burnout", re: /\b(estres|burnout|agotamiento|autoexigencia)/,
    intro: "El estrés sostenido, el agotamiento laboral (burnout) y la autoexigencia afectan el sueño, el cuerpo y los vínculos. Se pueden trabajar en terapia." },
  { slug: "trauma", nombre: "Trauma", re: /\b(trauma\w*|tept|postraumatic\w*)\b/,
    intro: "Acompañamiento después de experiencias traumáticas, incluido el estrés postraumático (TEPT) y el trauma complejo." },
  { slug: "autoestima", nombre: "Autoestima", re: /\bautoestima/,
    intro: "Consultas sobre la forma de verse y valorarse, la inseguridad, la autocrítica y el autoconocimiento." },
  { slug: "orientacion-vocacional", nombre: "Orientación vocacional", re: /\borientacion vocacional/,
    intro: "Para adolescentes y personas adultas que están eligiendo una carrera, un oficio o un cambio de rumbo laboral." },
  { slug: "discapacidad", nombre: "Discapacidad", re: /\b(discapacidad|cud)\b/,
    intro: "Profesionales con experiencia en discapacidad y en el acompañamiento a personas con certificado único de discapacidad (CUD) y sus familias." }
];
export const temaBySlug = (s) => TEMAS.find((t) => t.slug === s) || null;
const temaTexto = (p) => fold([p.sintomas, p.terapia, p.sobreMi].join(" "));
export const matchTema = (profs, tema) => profs.filter((p) => p.activo && tema.re.test(temaTexto(p)));

// Coberturas: las obras sociales que de verdad cargaron los profesionales, más "reintegro".
const NO_COBERTURA = new Set(["particular", "reintegro", "otra", "otras", "consultar", "obrassocialessoloconcud"].map(obraKey));
export const REINTEGRO = { slug: "reintegro", nombre: "Factura para reintegro", reintegro: true };
export function coberturas(profs) {
  const map = new Map();
  for (const p of profs) if (p.activo) for (const o of p.obras) {
    const k = obraKey(o);
    if (!k || NO_COBERTURA.has(k)) continue;
    if (!map.has(k)) map.set(k, { slug: slugify(o), nombre: o, key: k });
  }
  return [...map.values()];
}
export function matchCobertura(profs, cob) {
  return profs.filter((p) => p.activo && (cob.reintegro
    ? (p.extras.factura || p.obras.some((o) => obraKey(o) === "reintegro"))
    : p.obras.some((o) => obraKey(o) === cob.key)));
}
export function coberturaBySlug(profs, s) {
  if (s === REINTEGRO.slug) return REINTEGRO;
  return coberturas(profs).find((c) => c.slug === s) || null;
}

// Páginas por condición de acceso (/valor-social, /consultorio-accesible…): lo que cada
// profesional marcó en "extras" de su ficha.
export const ACCESOS = [
  { slug: "valor-social", extra: "valorSocial", nombre: "Valor social",
    titulo: "Profesionales con valor social", frase: "con valor social u honorarios accesibles",
    intro: "Valor social quiere decir que el profesional ofrece honorarios más bajos a quien no puede pagar el arancel completo. Cada quien define sus condiciones y sus cupos: consultalo con confianza en el primer mensaje. Si no podés pagar nada, mirá también la atención pública y las líneas gratuitas en Ayuda gratuita." },
  { slug: "primera-consulta-sin-cargo", extra: "primeraSinCargo", nombre: "Primera consulta sin cargo",
    titulo: "Profesionales con primera consulta sin cargo", frase: "con primera consulta sin cargo",
    intro: "Una primera entrevista sin costo sirve para conocerse, contar qué te pasa y ver si es el espacio que buscás, sin compromiso de seguir." },
  { slug: "consultorio-accesible", extra: "accesible", nombre: "Consultorio accesible",
    titulo: "Profesionales con consultorio accesible", frase: "con consultorio accesible",
    intro: "Consultorios sin escaleras o con rampa, pensados para personas que usan silla de ruedas o tienen movilidad reducida. Si necesitás algo puntual (estacionamiento, baño adaptado), consultalo antes del primer turno." },
  { slug: "lengua-de-senas", extra: "lsa", nombre: "Lengua de señas",
    titulo: "Profesionales que atienden en lengua de señas", frase: "que atienden en lengua de señas argentina (LSA)",
    intro: "Profesionales que pueden atender en lengua de señas argentina (LSA), para personas sordas o hipoacúsicas." }
];
export const accesoBySlug = (s) => ACCESOS.find((a) => a.slug === s) || null;
export const matchAcceso = (profs, a) => profs.filter((p) => p.activo && p.extras?.[a.extra]);
export const accesoPath = (slug, zonaSlug = "") => `/${slug}${zonaSlug ? "/" + zonaSlug : ""}`;

/** Filtra por zona (localidad u online) una lista ya filtrada. */
export const enZona = (profs, zona) => zona ? matchListado(profs, null, zona) : profs;

export const temaPath = (slug, zonaSlug = "") => `/tema/${slug}${zonaSlug ? "/" + zonaSlug : ""}`;
export const coberturaPath = (slug, zonaSlug = "") => `/obra-social/${slug}${zonaSlug ? "/" + zonaSlug : ""}`;

/** Páginas por temática y por cobertura con al menos una persona (sitemap y links internos). */
export function colecciones(profs) {
  const out = [];
  const add = (tipo, item, base, path) => {
    if (!base.length) return;
    out.push({ tipo, item, zona: null, n: base.length, path: path(item.slug) });
    for (const zona of [...ZONAS, ONLINE]) {
      const n = enZona(base, zona).length;
      if (n) out.push({ tipo, item, zona, n, path: path(item.slug, zona.slug) });
    }
  };
  for (const t of TEMAS) add("tema", t, matchTema(profs, t), temaPath);
  for (const c of [REINTEGRO, ...coberturas(profs)]) add("obra", c, matchCobertura(profs, c), coberturaPath);
  for (const a of ACCESOS) add("acceso", a, matchAcceso(profs, a), accesoPath);
  return out;
}
