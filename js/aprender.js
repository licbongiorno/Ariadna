// ============================================================
// Aprender · contenidos educativos de Red Ariadna
// Enfoque: enseñanza por indagación (inspirado en Melina Furman).
// Cada artículo: pregunta para pensar → Veo, pienso, me pregunto →
// lo esencial (menos es más) → ¿mito o evidencia? → probalo →
// para pensar con un filósofo → ¿cuándo consultar? → cierre 3-2-1.
// Información general: no reemplaza una consulta profesional.
// ============================================================

export const FILOSOFOS = [
  { autor: "Sócrates", cita: "Una vida sin examen no merece ser vivida.", fuente: "Platón, Apología de Sócrates",
    idea: "Detenerse a mirar la propia vida no es un lujo: es parte de vivirla." },
  { autor: "Epicteto", cita: "No son las cosas las que nos perturban, sino las opiniones que tenemos sobre ellas.", fuente: "Enquiridión, 5",
    idea: "Lo que pensamos sobre lo que pasa también forma parte de lo que sentimos. Esta idea inspiró, siglos después, a varias psicoterapias." },
  { autor: "Séneca", cita: "Sufrimos más a menudo en la imaginación que en la realidad.", fuente: "Cartas a Lucilio, XIII",
    idea: "La mente se adelanta y ensaya peligros que muchas veces nunca llegan." },
  { autor: "Marco Aurelio", cita: "El alma se tiñe del color de sus pensamientos.", fuente: "Meditaciones, V, 16",
    idea: "Lo que repetimos por dentro va dando color a cómo vivimos." },
  { autor: "Baruch Spinoza", cita: "No reír, no llorar, no detestar, sino comprender.", fuente: "Tratado político, I, 4",
    idea: "Antes de juzgar lo que nos pasa (o lo que le pasa a otro), intentar entenderlo." },
  { autor: "Søren Kierkegaard", cita: "La vida sólo puede ser comprendida mirando hacia atrás, pero ha de ser vivida mirando hacia adelante.", fuente: "Diarios, 1843",
    idea: "Revisar la historia propia sirve para poder seguir caminando." },
  { autor: "Simone Weil", cita: "La atención es la forma más rara y más pura de la generosidad.", fuente: "Carta a Joë Bousquet, 1942",
    idea: "Escuchar de verdad a alguien ya es una forma de cuidarlo." },
  { autor: "Viktor Frankl", cita: "Al hombre se le puede arrebatar todo salvo una cosa: la última de las libertades humanas, la elección de la actitud personal ante un conjunto de circunstancias.", fuente: "El hombre en busca de sentido",
    idea: "Psiquiatra y sobreviviente de los campos de concentración: aun en lo más duro, buscar sentido ayuda a seguir." }
];

const F = (autor) => FILOSOFOS.find((f) => f.autor === autor);

export const ARTICULOS = [
  {
    slug: "psicologo-psiquiatra-o-acompanante",
    titulo: "¿Psicólogo, psiquiatra o acompañante terapéutico?",
    bajada: "Tres profesiones que muchas veces trabajan juntas. Qué hace cada una y por dónde empezar.",
    minutos: 5,
    pregunta: "Si te duele una muela, sabés a quién ir. Pero si hace semanas que dormís mal, estás irritable y te cuesta concentrarte, ¿a quién le pedís ayuda primero? ¿Por qué creés que en este caso cuesta más decidirlo?",
    pista: "Pensá qué sabés de cada profesión y qué cosas suponés sin estar seguro/a.",
    escena: "Camila tiene 34 años. Hace dos meses que se despierta a las 4 de la mañana, perdió el apetito y dejó de ver a sus amigas. Cuando le preguntan, dice que “no le pasa nada grave”.",
    veo: ["¿Qué cambios concretos aparecen en la vida de Camila?", "¿Qué podría estar pasando? ¿Qué te hace pensar eso?", "¿Qué necesitarías saber para orientarla?"],
    esencial: [
      { t: "Psicólogo/a: trabaja con la palabra", d: "Hace psicoterapia: un espacio para entender lo que te pasa y encontrar nuevas formas de enfrentarlo. No receta medicación." },
      { t: "Psiquiatra: es médico/a", d: "Puede diagnosticar, indicar estudios y recetar medicación. Muchas veces trabaja en conjunto con un psicólogo/a." },
      { t: "Acompañante terapéutico: está en lo cotidiano", d: "Acompaña a la persona en su casa, en la calle o en la escuela, siempre como parte de un tratamiento indicado por un equipo." }
    ],
    mitos: [
      { a: "“Si voy al psiquiatra es porque estoy loco/a.”", v: "mito", r: "La psiquiatría es una especialidad médica como cualquier otra. Se consulta por insomnio, ansiedad, tristeza persistente y muchos otros motivos." },
      { a: "“La medicación sola lo resuelve todo.”", v: "depende", r: "Para muchos cuadros, los mejores resultados se logran combinando medicación y psicoterapia. Lo decide el profesional junto con vos, según cada caso." },
      { a: "“Tengo que saber exactamente qué me pasa antes de pedir un turno.”", v: "mito", r: "Ordenar lo que te pasa es justamente parte del trabajo de las primeras consultas." }
    ],
    probalo: {
      titulo: "Tu registro de 7 días",
      pasos: ["Cada noche, anotá del 1 al 5 cómo dormiste y cómo estuvo tu ánimo.", "Sumá una situación del día que te haya costado.", "Al final de la semana, mirá todo junto: ¿aparece algún patrón? ¿Qué te sorprende?"],
      nota: "Llevá el registro a la primera consulta: ayuda muchísimo a empezar."
    },
    filosofo: "Sócrates",
    puente: "Consultar no es rendirse: es animarse a examinar la propia vida con alguien que sabe acompañar.",
    cuando: ["Si dudás, empezá por un psicólogo/a o por tu médico/a de cabecera: te van a orientar si hace falta sumar a otro profesional.", "Si el malestar te impide trabajar, estudiar, dormir o comer, no esperes a que “se pase solo”."],
    buscar: { label: "Ver profesionales de la red", href: "/" }
  },
  {
    slug: "ansiedad",
    titulo: "Ansiedad: una alarma que suena de más",
    bajada: "Para qué sirve la ansiedad, cuándo se vuelve un problema y qué ayuda de verdad.",
    minutos: 6,
    pregunta: "¿Por qué el corazón se acelera igual frente a un perro que te ladra que la noche antes de un examen, si en el examen nadie te va a morder?",
    pista: "Pensá qué tienen en común las dos situaciones para tu cuerpo.",
    escena: "Martín siente una opresión en el pecho todos los domingos a la tarde. Se le cierra el estómago y no puede dejar de pensar en el lunes. El lunes, ya en el trabajo, se le pasa.",
    veo: ["¿Qué le pasa a Martín en el cuerpo y en la cabeza?", "¿Por qué creés que la sensación aparece el domingo y no el lunes?", "¿Qué te preguntarías si te pasara a vos?"],
    esencial: [
      { t: "La ansiedad es una alarma útil", d: "Prepara al cuerpo para actuar ante una amenaza: acelera el corazón, tensa los músculos, agudiza la atención." },
      { t: "Se vuelve un problema cuando suena de más", d: "Cuando aparece seguido, con mucha intensidad o sin un peligro real, y empieza a limitar lo que hacés." },
      { t: "Evitar alivia hoy y agranda mañana", d: "Escapar de lo que da miedo calma en el momento, pero el miedo suele crecer. Hay tratamientos con buena evidencia: psicoterapia y, en algunos casos, medicación." }
    ],
    mitos: [
      { a: "“La ansiedad es falta de voluntad.”", v: "mito", r: "Es una respuesta del cuerpo y de la mente, no un defecto de carácter. Con voluntad sola no alcanza, y no es culpa de nadie." },
      { a: "“Respirar lento ayuda a bajar la ansiedad.”", v: "evidencia", r: "Respirar lento y profundo ayuda a bajar la activación del cuerpo en el momento. Es útil, aunque si la ansiedad es frecuente conviene sumar un tratamiento." },
      { a: "“Si siento palpitaciones y falta de aire, seguro es ansiedad.”", v: "depende", r: "Muchas veces lo es, pero si es la primera vez o tenés dudas, consultá a un médico o a una guardia: siempre hay que descartar causas físicas." }
    ],
    probalo: {
      titulo: "El registro de la alarma",
      pasos: ["Durante una semana, cada vez que sientas ansiedad anotá: dónde estabas, qué pensaste y qué sentiste en el cuerpo (del 0 al 10).", "Anotá también qué hiciste: ¿enfrentaste la situación o la evitaste?", "Al final, preguntate: ¿la alarma avisaba un peligro real? ¿Qué pasó con el miedo cuando evitaste y cuando no?"],
      nota: "No es para juzgarte: es para conocer cómo funciona tu alarma."
    },
    filosofo: "Séneca",
    puente: "Hace casi dos mil años Séneca ya notaba algo que hoy estudia la psicología: la mente se anticipa y ensaya peligros que muchas veces no llegan.",
    cuando: ["Si la ansiedad dura semanas o aparece casi todos los días.", "Si dejaste de hacer cosas por miedo (salir, viajar, trabajar, ver gente).", "Si tenés ataques de pánico, o usás alcohol u otras sustancias para calmarte."],
    buscar: { label: "Profesionales que trabajan con ansiedad", href: "/?q=ansiedad" }
  },
  {
    slug: "como-saber-si-necesito-terapia",
    titulo: "¿Cómo sé si necesito terapia?",
    bajada: "No hace falta estar “muy mal” para consultar. Algunas señales para pensarlo.",
    minutos: 5,
    pregunta: "¿Hay que estar muy mal para ir al psicólogo? ¿Esperarías a no poder caminar para consultar por un dolor de rodilla?",
    pista: "Pensá en qué momento consultás cuando algo te duele en el cuerpo.",
    escena: "Lucía dice: “Estoy bien, sólo que no tengo ganas de nada desde que me mudé”. Duerme mucho más que antes, llora sin saber por qué y dejó de responder los mensajes de su familia.",
    veo: ["¿Qué cambió en la vida de Lucía?", "¿Por qué creés que dice que está bien?", "¿Qué te gustaría preguntarle?"],
    esencial: [
      { t: "No hace falta una crisis", d: "Se puede consultar para entender lo que te pasa, atravesar un cambio, tomar una decisión o mejorar un vínculo." },
      { t: "Una señal: el malestar que dura o crece", d: "Prestá atención si dura semanas, si aumenta o si empieza a afectar el sueño, la alimentación, el trabajo, el estudio o tus vínculos." },
      { t: "El vínculo importa", d: "Es válido hacer una primera entrevista y, si no te sentís cómodo/a, buscar a otra persona. Encontrar a alguien con quien hablar con confianza es parte del proceso." }
    ],
    mitos: [
      { a: "“Ir a terapia es para toda la vida.”", v: "mito", r: "Hay tratamientos breves y otros más largos. Los objetivos y el tiempo se conversan con el profesional." },
      { a: "“Hablar con amigos es lo mismo.”", v: "depende", r: "Los amigos ayudan muchísimo. Un profesional ofrece además un espacio formado, confidencial y sin juicio, pensado sólo para vos." },
      { a: "“Pedir ayuda es de débiles.”", v: "mito", r: "Pedir ayuda a tiempo es una forma de cuidarse, como ir al médico cuando algo duele." }
    ],
    probalo: {
      titulo: "La escalera de tres preguntas",
      pasos: ["¿Desde cuándo me siento así?", "¿Qué cosas dejé de hacer o de disfrutar?", "¿Qué me gustaría que cambie?"],
      nota: "Si alguna respuesta te inquieta, es una buena razón para pedir una primera entrevista."
    },
    filosofo: "Søren Kierkegaard",
    puente: "En terapia muchas veces se mira hacia atrás, pero no para quedarse ahí: es para poder vivir hacia adelante con más libertad.",
    cuando: ["Si el malestar dura más de dos o tres semanas.", "Si atravesás un cambio grande (una pérdida, una mudanza, una separación, un diagnóstico).", "Si alguien cercano te dice que te nota distinto/a."],
    buscar: { label: "Buscar un profesional", href: "/" }
  },
  {
    slug: "duelo",
    titulo: "Duelo: no hay una forma correcta de extrañar",
    bajada: "Qué es el duelo, por qué cada persona lo vive distinto y cuándo pedir ayuda.",
    minutos: 6,
    pregunta: "Si dos personas pierden a alguien querido el mismo día, ¿deberían estar “bien” al mismo tiempo? ¿Qué cosas harían que sus caminos sean distintos?",
    pista: "Pensá en la historia, el vínculo y el apoyo que tiene cada uno.",
    escena: "Pasaron seis meses desde que murió el papá de Diego. Algunos días está bien y otros no puede levantarse. Su familia le dice que “ya tendría que haberlo superado”.",
    veo: ["¿Qué le pasa a Diego?", "¿Qué pensás de lo que le dice su familia?", "¿Qué te preguntás sobre cómo se transita un duelo?"],
    esencial: [
      { t: "El duelo es una respuesta natural", d: "Aparece ante una muerte, pero también ante una separación, una mudanza, la pérdida de un trabajo o de la salud." },
      { t: "No tiene un orden ni un calendario", d: "La tristeza, el enojo, la culpa o incluso el alivio van y vienen como olas. Hay días mejores y peores." },
      { t: "Con tiempo y compañía, el dolor cambia", d: "La mayoría de las personas encuentra una nueva forma de vivir con la ausencia. Cuando el dolor no cede y paraliza, la ayuda profesional sirve." }
    ],
    mitos: [
      { a: "“El duelo tiene cinco etapas que se viven en orden.”", v: "mito", r: "La idea de las etapas se hizo muy conocida, pero las investigaciones muestran que el duelo no sigue un orden fijo: cada persona lo vive a su manera." },
      { a: "“Es mejor no hablar de quien murió para no hacer peor.”", v: "mito", r: "En general, poder nombrar, recordar y compartir ayuda. Cada persona decide cuándo y con quién." },
      { a: "“Si a los dos meses sigo triste, algo anda mal.”", v: "mito", r: "No hay un plazo. Lo que conviene mirar es si con el tiempo podés ir retomando tu vida, aunque con altibajos." }
    ],
    probalo: {
      titulo: "Una carta o una lista",
      pasos: ["Escribí una carta a quien perdiste, o una lista con “lo que me llevo de vos”.", "No hace falta mostrársela a nadie.", "Después, anotá cómo te sentiste al escribirla."],
      nota: "Si algo de esto te resulta demasiado difícil, también es una información valiosa para compartir con un profesional."
    },
    filosofo: "Viktor Frankl",
    puente: "No elegimos las pérdidas. Pero, con tiempo y compañía, podemos ir encontrando cómo seguir y qué sentido darle a lo vivido.",
    cuando: ["Si después de muchos meses el dolor no cede y te impide hacer lo básico.", "Si te aislás de todos o dejás de cuidarte.", "Si aparecen ideas de no querer vivir: es una urgencia, pedí ayuda ya."],
    buscar: { label: "Profesionales que acompañan duelos", href: "/?q=duelo" }
  },
  {
    slug: "como-acompanar",
    titulo: "Cómo acompañar a alguien que está pasando un mal momento",
    bajada: "Qué decir, qué evitar y cómo ayudar a que pida ayuda, sin cargar todo solo/a.",
    minutos: 6,
    pregunta: "Cuando alguien te cuenta algo que le duele, ¿qué te sale primero: dar un consejo, contar algo tuyo o hacer una pregunta? ¿Cuál de esas tres cosas te ayuda a vos cuando estás mal?",
    pista: "Recordá alguna vez que te sentiste realmente escuchado/a.",
    escena: "Una amiga te escribe a la noche: “No doy más”. Le contestás: “Tranqui, ya va a pasar, pensá en positivo”. Te deja en visto.",
    veo: ["¿Qué buscaba tu amiga con ese mensaje?", "¿Cómo creés que recibió la respuesta?", "¿Qué otra cosa podrías haberle dicho?"],
    esencial: [
      { t: "Escuchar antes de resolver", d: "Muchas veces lo más útil es preguntar “¿Querés contarme?” y quedarse, sin apurarse a dar soluciones." },
      { t: "Validar no es darle la razón en todo", d: "Es reconocer que lo que siente tiene sentido para esa persona: “Entiendo que estés agotada, es mucho lo que te pasa”." },
      { t: "Acompañar también es ayudar a pedir ayuda", d: "Podés ofrecerte a buscar un profesional juntos. Y cuidarte vos: no tenés que cargar todo solo/a." }
    ],
    mitos: [
      { a: "“Si le pregunto si piensa en hacerse daño, le doy la idea.”", v: "mito", r: "Preguntar de forma directa y cuidadosa no aumenta el riesgo y puede abrir una conversación que salva. Si la respuesta es sí, no la dejes sola y llamá juntos al 0800 999 0091 o al 0800 345 1435." },
      { a: "“Hay que convencerla de que no es para tanto.”", v: "mito", r: "Minimizar suele hacer que la persona se sienta sola. Primero escuchar; después, si hace falta, ayudar a ver otras salidas." },
      { a: "“Si no acepta ayuda ahora, no hay nada que hacer.”", v: "mito", r: "Podés seguir presente, volver a ofrecer ayuda más adelante y, si hay riesgo, pedir orientación vos mismo/a." }
    ],
    probalo: {
      titulo: "La regla de “una pregunta más”",
      pasos: ["En tu próxima conversación difícil, antes de aconsejar, hacé una pregunta más: “¿Y cómo te sentiste con eso?”.", "Escuchá la respuesta sin interrumpir.", "Después anotá: ¿qué cambió en la conversación?"],
      nota: "Es un ejercicio simple que entrena algo difícil: escuchar de verdad."
    },
    filosofo: "Simone Weil",
    puente: "Prestar atención de verdad, sin apurarse a responder, ya es una forma de cuidar a alguien.",
    cuando: ["Si la persona habla de no querer vivir o de hacerse daño: es una urgencia, no esperes.", "Si su malestar dura semanas o empeora.", "Si vos te sentís desbordado/a acompañando: también podés consultar."],
    buscar: { label: "Buscar un profesional para recomendar", href: "/" }
  }
];

export const articuloBySlug = (slug) => ARTICULOS.find((a) => a.slug === slug) || null;
export const filosofoDe = (a) => F(a.filosofo);
