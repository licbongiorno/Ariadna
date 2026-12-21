// ============================================================
// Configuración general de Ariadna
// ============================================================

// La configuración web de Firebase es pública por diseño: la seguridad real
// la dan las reglas de Firestore (ver firestore.rules en la raíz del repo).
export const firebaseConfig = {
  apiKey: "AIzaSyCseHHQbDaBcn9rjlZ_GuwvC4fPQgXe9UU",
  authDomain: "salud-mental-b6c3d.firebaseapp.com",
  projectId: "salud-mental-b6c3d",
  storageBucket: "salud-mental-b6c3d.firebasestorage.app",
  messagingSenderId: "904568929609",
  appId: "1:904568929609:web:dee38a40f81f4ad4dd2e98"
};

export const FIREBASE_VERSION = "10.8.1";

// Los administradores se definen en Firestore: un documento en la colección
// "admins" cuyo ID sea el UID del usuario (se crea desde la consola de Firebase).
// Así no hay correos ni secretos en el código.

// Centro del Valle de Paravachasca (Alta Gracia)
export const MAP_CENTER = [-31.6586, -64.4302];
export const MAP_ZOOM = 11;

export const CATEGORIAS = [
  { value: "Psicólogo/a", label: "Psicología", short: "Psicólogo/a" },
  { value: "Psiquiatra", label: "Psiquiatría", short: "Psiquiatra" },
  { value: "Acompañante Terapéutico", label: "Acompañamiento terapéutico", short: "Acompañante terapéutico" },
  { value: "Psicopedagogo/a", label: "Psicopedagogía", short: "Psicopedagogo/a" },
  { value: "Terapista Ocupacional", label: "Terapia ocupacional", short: "Terapista ocupacional", kw: "terapia ocupacional to integracion sensorial procesamiento sensorial motricidad fina autonomia vida diaria" },
  { value: "Arteterapeuta", label: "Arteterapia", short: "Arteterapeuta", kw: "arteterapia arte terapia expresion artistica pintura dibujo musica" },
  { value: "Fonoaudiólogo/a", label: "Fonoaudiología", short: "Fonoaudiólogo/a", kw: "fonoaudiologia fono lenguaje habla voz audicion tartamudez deglucion comunicacion pronunciacion retraso del lenguaje" },
  { value: "Psicomotricista", label: "Psicomotricidad", short: "Psicomotricista", kw: "psicomotricidad psicomotricista motricidad gruesa coordinacion equilibrio cuerpo juego esquema corporal desarrollo motor" },
  { value: "DAI", label: "DAI · Apoyo a la inclusión", short: "DAI (docente de apoyo a la inclusión)", kw: "docente de apoyo a la inclusion mai maestra integradora maestro integrador inclusion escolar integracion escolar cud discapacidad" },
  { value: "Afín a la salud mental", label: "Otras disciplinas afines", short: "Profesional afín" }
];

// Fichas que salen primeras en el orden por defecto (aleatorio) y en las páginas por zona.
// Va el ID del documento de Firestore (es lo que está al final del link del perfil).
export const DESTACADOS = ["WZnSc5R5DU0sIKDfJJRl"]; // Lic. Nicolás Bongiorno

export const LOCALIDADES = [
  "Alta Gracia", "Anisacate", "Bouwer", "Despeñaderos", "Dique Chico",
  "Falda del Carmen", "La Bolsa", "La Paisanita", "La Rancherita", "La Serranita",
  "Los Aromos", "Los Cedros", "Potrero de Garay", "Rafael García", "San Clemente",
  "Valle Alegre", "Valle de Anisacate", "Villa Ciudad de América", "Villa del Prado",
  "Villa La Bolsa", "Villa Los Aromos", "Villa Parque Santa Ana", "Córdoba Capital"
];

export const LS = {
  cache: "ariadna:cache:v2",
  saved: "ariadna:guardados",
  prefs: "ariadna:prefs",
  seed: "ariadna:seed"
};
