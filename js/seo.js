// ============================================================
// Páginas por profesión y zona (/psicologos/alta-gracia, etc.)
// Las usa el servidor (api/listado.js, sitemap) y el sitio (links "Explorá").
// ============================================================
import { LOCALIDADES } from "./config.js";
import { slugify } from "./utils.js";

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
