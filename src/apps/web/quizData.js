// Banco de preguntas del quiz "¿Cuánto sabes de Ciria?".
// Respuestas basadas en el contenido real del sitio (site_info, site_places,
// site_festivities). Las opciones se barajan en tiempo de ejecución.
export const QUIZ_BANK = [
  // Nivel medio/difícil: datos históricos
  {
    level: "medio",
    points: 2,
    question: "¿En qué año se realizó el Catastro de Ensenada en Ciria?",
    answer: "1752",
    options: ["1752", "1492", "1788", "1847"],
  },
  {
    level: "medio",
    question: "¿Cuántas ovejas tenía Ciria según el Catastro de Ensenada (1752)?",
    answer: "4.535",
    options: ["4.535", "1.000", "500", "10.000"],
  },
  {
    level: "medio",
    question: "¿Qué río discurre por Ciria?",
    answer: "El Manubles",
    options: ["El Manubles", "El Duero", "El Ebro", "El Jalón"],
  },
  {
    level: "medio",
    question: "¿Qué población tenía Ciria según Madoz (1847)?",
    answer: "144 vecinos, 592 almas",
    options: ["144 vecinos, 592 almas", "200 vecinos, 800 almas", "50 vecinos, 200 almas", "300 vecinos, 1.200 almas"],
  },
  {
    level: "dificil",
    question: "¿Quién fue el juez subdelegado del Catastro de Ensenada en Ciria?",
    answer: "D. José Celada",
    options: ["D. José Celada", "D. Francisco Gómez", "Miguel Caballero", "Juan Caballero"],
  },
  {
    level: "dificil",
    question: "¿Cuántas fanegas de tierra tenía el término de Ciria según el Catastro?",
    answer: "30.800",
    options: ["30.800", "10.000", "50.000", "100.000"],
  },
  {
    level: "dificil",
    question: "¿Qué montes propios tenía Ciria según el Catastro de 1752?",
    answer: "Carascal, Nebollas, Sabinas y la Mata",
    options: ["Carascal, Nebollas, Sabinas y la Mata", "El Nuevo, la Mata y la Vigorina", "Carascal y Nebollas", "Sabinas y la Mata"],
  },
  {
    level: "dificil",
    question: "¿En qué año fue declarado Bien de Interés Cultural el castillo de Ciria?",
    answer: "1949",
    options: ["1949", "1752", "1847", "2020"],
  },
  {
    question: "¿Qué noble está ligado al castillo que corona Ciria?",
    answer: "Don Álvaro de Luna",
    options: ["Don Álvaro de Luna", "El Cid Campeador", "Don Pelayo", "El conde Fernán González"],
  },
  {
    question: "El castillo de Ciria fue testigo de disputas entre dos reinos. ¿Cuáles?",
    answer: "Castilla y Aragón",
    options: ["Castilla y Aragón", "Castilla y León", "Navarra y Aragón", "Portugal y Castilla"],
  },
  {
    question: "¿De qué raíz procede el nombre de «Ciria»?",
    answer: "Vasca",
    options: ["Vasca", "Árabe", "Latina", "Celta"],
  },
  {
    question: "¿Qué estilos se mezclan en la Iglesia de Santa María La Mayor?",
    answer: "Románico y gótico",
    options: ["Románico y gótico", "Barroco y neoclásico", "Mudéjar y renacentista", "Visigodo y románico"],
  },
  {
    question: "¿Qué advocación es patrona de las fiestas de septiembre?",
    answer: "La Virgen del Espino",
    options: ["La Virgen del Espino", "La Virgen de la Serna", "La Virgen del Pilar", "La Virgen de la Peña"],
  },
  {
    question: "¿Qué virgen es patrona de Ciria y tiene su ermita en el monte?",
    answer: "La Virgen de la Serna",
    options: ["La Virgen de la Serna", "La Virgen del Espino", "La Virgen del Carmen", "La Virgen de la Vega"],
  },
  {
    question: "¿En qué mes se celebran las Fiestas Patronales de Ciria?",
    answer: "Agosto",
    options: ["Agosto", "Junio", "Septiembre", "Mayo"],
  },
  {
    question: "¿Qué tradicional carrera se celebra en las Fiestas Patronales?",
    answer: "La carrera de La Joya",
    options: ["La carrera de La Joya", "La carrera del Castillo", "La carrera del Manubles", "La carrera de la Serna"],
  },
  {
    question: "¿Qué paraje es el nacimiento de agua del que se abastece el pueblo?",
    answer: "El Ojo",
    options: ["El Ojo", "La Fuente Vieja", "Los Chorros", "La Bigornia"],
  },
  {
    question: "¿A qué altitud se encuentra el Puerto de La Bigornia?",
    answer: "1.100 m",
    options: ["1.100 m", "800 m", "1.500 m", "2.000 m"],
  },
  {
    question: "¿Qué río discurre por el cañón junto a Ciria?",
    answer: "El Manubles",
    options: ["El Manubles", "El Jalón", "El Duero", "El Ebro"],
  },
  {
    question: "La ruta del río Manubles une Ciria hacia el norte y el sur con…",
    answer: "Borobia y Bijuesca",
    options: ["Borobia y Bijuesca", "Ólvega y Ágreda", "Soria y Calatayud", "Tarazona y Borja"],
  },
  {
    question: "¿Con qué materiales se construían tradicionalmente las casas de Ciria?",
    answer: "Adobe y piedra",
    options: ["Adobe y piedra", "Ladrillo y hormigón", "Madera y pizarra", "Solo piedra"],
  },
  {
    question: "¿Qué tipo de platos son típicos de la gastronomía de Ciria?",
    answer: "De caza",
    options: ["De caza", "De mar", "Vegetarianos", "De pescado de río"],
  },
  {
    question: "¿Qué fuente histórica abastecía de agua a vecinos y animales?",
    answer: "La Fuente Vieja",
    options: ["La Fuente Vieja", "El Ojo", "La Fuente Nueva", "Los Chorros"],
  },
  {
    question: "¿Dónde se celebran los eventos del pueblo, junto al ayuntamiento y el bar?",
    answer: "La Plaza Mayor",
    options: ["La Plaza Mayor", "El Parque", "La Plaza del Castillo", "El Local de Las Escuelas"],
  },
  {
    question: "¿Qué fiesta se celebra el 1 de noviembre en Ciria?",
    answer: "Halloween",
    options: ["Halloween", "La Semana Santa", "La romería de la Serna", "Las Fiestas Patronales"],
  },
  {
    question: "¿En qué localidad cercana hay un observatorio astronómico?",
    answer: "Borobia",
    options: ["Borobia", "Bijuesca", "Ólvega", "Ágreda"],
  },
  {
    question: "¿En qué localidad se encuentra la Cascada de Los Chorros?",
    answer: "Bijuesca",
    options: ["Bijuesca", "Borobia", "Ólvega", "Ciria"],
  },
  {
    question: "¿En qué pueblo está el centro de salud de referencia para Ciria?",
    answer: "Ólvega",
    options: ["Ólvega", "Borobia", "Bijuesca", "Ágreda"],
  },
  {
    question: "¿Qué elemento arquitectónico corona históricamente el cerro de Ciria?",
    answer: "Un castillo",
    options: ["Un castillo", "Una catedral", "Un acueducto", "Una muralla romana"],
  },
  {
    question: "¿Qué acabado tradicional lucían las fachadas de las casas de Ciria?",
    answer: "Un lucido de cal",
    options: ["Un lucido de cal", "Piedra vista", "Azulejo blanco", "Madera oscura"],
  },
];
