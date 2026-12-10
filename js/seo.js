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
    intro: "La terapia ocupacional ayuda a recuperar o construir autonomía en las actividades de todos los días: el cuidado personal, el juego, el estudio, el trabajo y la vida en comunidad."
  },
  {
    slug: "arteterapeutas", value: "Arteterapeuta", plural: "Arteterapeutas", singular: "arteterapeuta", area: "arteterapia",
    intro: "La arteterapia usa el dibujo, la pintura, el modelado, la música o el movimiento como forma de expresar y elaborar lo que cuesta poner en palabras. No hace falta saber de arte."
  },
  {
    slug: "dai", value: "DAI", plural: "DAI (docentes de apoyo a la inclusión)", singular: "DAI (docente de apoyo a la inclusión)", area: "apoyo a la inclusión escolar",
    intro: "La DAI (docente de apoyo a la inclusión, también llamada maestra integradora) acompaña a niñas, niños y adolescentes con discapacidad o dificultades en su escolaridad, junto con la escuela y la familia."
  },
  {
    slug: "salud-mental", value: "", plural: "Profesionales de salud mental", singular: "profesional de salud mental", area: "salud mental",
    intro: "Psicología, psiquiatría, acompañamiento terapéutico, psicopedagogía, terapia ocupacional, arteterapia, apoyo a la inclusión y otras disciplinas afines: profesionales que atienden en el Valle de Paravachasca y online."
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
