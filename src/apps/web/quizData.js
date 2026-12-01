// Banco de preguntas del quiz «¿Cuánto sabes de Ciria?».
// Cada pregunta pertenece a un único nivel:
//   fácil   → ubicación de lugares y servicios actuales.
//   medio   → información actual de la villa (arquitectura, gastronomía,
//             fiestas, actividades, población, servicios y web).
//   difícil → historia, documentos y fechas históricas.
// Las respuestas se basan en el contenido real del sitio y en los archivos
// históricos. Las opciones se barajan en tiempo de ejecución.
export const QUIZ_BANK = [
  // ─────────────────────────────────────────────────────────────
  // FÁCIL: lugares y servicios actuales
  // ─────────────────────────────────────────────────────────────
  {
    level: "facil",
    question: "¿Dónde se encuentra el Ayuntamiento de Ciria?",
    answer: "En la Plaza Mayor",
    options: ["En la Plaza Mayor", "En el castillo", "En la ermita de la Serna", "En el lavadero"],
  },
  {
    level: "facil",
    question: "¿Qué plaza reúne el Ayuntamiento, el bar y las reuniones del pueblo?",
    answer: "La Plaza Mayor",
    options: ["La Plaza Mayor", "La Plaza del Castillo", "La Plaza de la Iglesia", "La Plaza de las Escuelas"],
  },
  {
    level: "facil",
    question: "¿Qué río pasa junto a Ciria?",
    answer: "El Manubles",
    options: ["El Manubles", "El Duero", "El Ebro", "El Jalón"],
  },
  {
    level: "facil",
    question: "¿Qué paraje es el nacimiento de agua del que se abastece el pueblo?",
    answer: "El Ojo",
    options: ["El Ojo", "La Fuente Vieja", "Los Chorros", "La Bigornia"],
  },
  {
    level: "facil",
    question: "¿Qué fuente histórica abastecía de agua a los vecinos y a sus animales?",
    answer: "La Fuente Vieja",
    options: ["La Fuente Vieja", "El Ojo", "La Fuente Nueva", "Los Chorros"],
  },
  {
    level: "facil",
    question: "¿Qué iglesia está en el casco del pueblo?",
    answer: "La iglesia de Santa María la Mayor",
    options: [
      "La iglesia de Santa María la Mayor",
      "La ermita de la Virgen de la Serna",
      "La ermita de la Virgen del Espino",
      "La iglesia de San Miguel",
    ],
  },
  {
    level: "facil",
    question: "¿Qué ermita está en el monte y es lugar de peregrinación?",
    answer: "La ermita de la Virgen de la Serna",
    options: [
      "La ermita de la Virgen de la Serna",
      "La ermita de la Virgen del Espino",
      "La iglesia de Santa María la Mayor",
      "La ermita de San Antón",
    ],
  },
  {
    level: "facil",
    question: "¿Qué ermita está dedicada a la patrona de las fiestas de septiembre?",
    answer: "La ermita de la Virgen del Espino",
    options: [
      "La ermita de la Virgen del Espino",
      "La ermita de la Virgen de la Serna",
      "La iglesia de Santa María la Mayor",
      "La ermita de Santa Lucía",
    ],
  },
  {
    level: "facil",
    question: "¿Qué edificio histórico corona el cerro junto al pueblo?",
    answer: "Un castillo",
    options: ["Un castillo", "Una catedral", "Un acueducto", "Una muralla romana"],
  },
  {
    level: "facil",
    question: "¿En qué localidad cercana está el centro de salud de referencia?",
    answer: "Ólvega",
    options: ["Ólvega", "Borobia", "Bijuesca", "Ágreda"],
  },
  {
    level: "facil",
    question: "¿En qué localidad se encuentra la Cascada de los Chorros?",
    answer: "Bijuesca",
    options: ["Bijuesca", "Borobia", "Ólvega", "Ágreda"],
  },
  {
    level: "facil",
    question: "¿En qué localidad hay un observatorio astronómico?",
    answer: "Borobia",
    options: ["Borobia", "Bijuesca", "Ólvega", "Ágreda"],
  },
  {
    level: "facil",
    question: "¿Qué pueblo está al norte, siguiendo el río Manubles?",
    answer: "Borobia",
    options: ["Borobia", "Bijuesca", "Ólvega", "Noviercas"],
  },
  {
    level: "facil",
    question: "¿Qué pueblo está al sur, siguiendo el río Manubles?",
    answer: "Bijuesca",
    options: ["Bijuesca", "Borobia", "Ólvega", "Ágreda"],
  },
  {
    level: "facil",
    question: "¿Dónde está el bar - cafetería La Plaza?",
    answer: "En la Plaza Mayor",
    options: ["En la Plaza Mayor", "En el castillo", "En el lavadero", "En el cementerio"],
  },
  {
    level: "facil",
    question: "¿Qué paraje es paso histórico entre Castilla y Aragón?",
    answer: "El Puerto de la Bigornia",
    options: ["El Puerto de la Bigornia", "El cañón del Manubles", "El Cerro del Umbriazo", "El Monte de la Mata"],
  },
  {
    level: "facil",
    question: "¿A qué altitud está el Puerto de la Bigornia?",
    answer: "1.100 m",
    options: ["1.100 m", "800 m", "1.500 m", "2.000 m"],
  },
  {
    level: "facil",
    question: "¿Qué servicio municipal está en la Plaza Mayor?",
    answer: "El Ayuntamiento",
    options: ["El Ayuntamiento", "El centro de salud", "La farmacia", "El supermercado"],
  },
  {
    level: "facil",
    question: "¿Qué antiguo espacio público servía para lavar la ropa?",
    answer: "El lavadero público",
    options: ["El lavadero público", "La Fuente Vieja", "El horno", "El molino"],
  },

  // ─────────────────────────────────────────────────────────────
  // MEDIO: información actual de la villa y de la web
  // ─────────────────────────────────────────────────────────────
  {
    level: "medio",
    question: "¿Con qué materiales se construían tradicionalmente las casas de Ciria?",
    answer: "Adobe y piedra",
    options: ["Adobe y piedra", "Ladrillo y hormigón", "Madera y pizarra", "Solo piedra"],
  },
  {
    level: "medio",
    question: "¿Qué acabado tradicional lucían las fachadas de las casas?",
    answer: "Un lucido de cal",
    options: ["Un lucido de cal", "Piedra vista", "Azulejo blanco", "Madera oscura"],
  },
  {
    level: "medio",
    question: "¿Qué tipo de teja cubre los tejados tradicionales?",
    answer: "Teja cerámica curva",
    options: ["Teja cerámica curva", "Teja plana de pizarra", "Chapa metálica", "Teja de vidrio"],
  },
  {
    level: "medio",
    question: "¿Con qué piedra se han renovado muchas fachadas en los últimos años?",
    answer: "Piedra plana de la zona",
    options: ["Piedra plana de la zona", "Mármol importado", "Granito pulido", "Ladrillo rojo"],
  },
  {
    level: "medio",
    question: "¿Qué estilos se mezclan en la iglesia de Santa María la Mayor?",
    answer: "Románico y gótico",
    options: ["Románico y gótico", "Barroco y neoclásico", "Mudéjar y renacentista", "Visigodo y románico"],
  },
  {
    level: "medio",
    question: "¿Qué dos edificios destacan en el patrimonio de Ciria?",
    answer: "El castillo y la iglesia de Santa María la Mayor",
    options: [
      "El castillo y la iglesia de Santa María la Mayor",
      "El Ayuntamiento y el lavadero",
      "La ermita del Espino y el cementerio",
      "El horno y el molino",
    ],
  },
  {
    level: "medio",
    question: "¿Qué tipo de platos son típicos de la gastronomía de Ciria?",
    answer: "Platos de caza",
    options: ["Platos de caza", "Platos de mar", "Platos vegetarianos", "Platos de pescado de río"],
  },
  {
    level: "medio",
    question: "¿Qué seta es uno de los tesoros gastronómicos de Ciria?",
    answer: "La seta de cardo",
    options: ["La seta de cardo", "El champiñón de París", "La trufa negra", "El níscalo"],
  },
  {
    level: "medio",
    question: "¿Qué producto local se elabora con leche de cabra?",
    answer: "Queso de cabra",
    options: ["Queso de cabra", "Mantequilla de vaca", "Yogur de oveja", "Queso azul"],
  },
  {
    level: "medio",
    question: "¿Qué embutidos se obtenían en las antiguas matanzas?",
    answer: "Chorizos, morcillas, lomos y jamones",
    options: [
      "Chorizos, morcillas, lomos y jamones",
      "Salchichas, bacon y mortadela",
      "Salami, pepperoni y pastrami",
      "Jamón cocido y pavo",
    ],
  },
  {
    level: "medio",
    question: "¿Qué virgen es patrona de Ciria?",
    answer: "La Virgen de la Serna",
    options: ["La Virgen de la Serna", "La Virgen del Espino", "La Virgen del Carmen", "La Virgen de la Vega"],
  },
  {
    level: "medio",
    question: "¿Qué día se celebra la romería de la Virgen de la Serna?",
    answer: "El 22 de mayo",
    options: ["El 22 de mayo", "El 15 de agosto", "El 1 de noviembre", "El 31 de octubre"],
  },
  {
    level: "medio",
    question: "¿En qué mes se celebran las Fiestas Patronales de Ciria?",
    answer: "Agosto",
    options: ["Agosto", "Junio", "Septiembre", "Mayo"],
  },
  {
    level: "medio",
    question: "¿Qué tradicional carrera se celebra en las Fiestas Patronales?",
    answer: "La carrera de La Joya",
    options: ["La carrera de La Joya", "La carrera del Castillo", "La carrera del Manubles", "La carrera de la Serna"],
  },
  {
    level: "medio",
    question: "¿Qué fiesta se celebra el 1 de noviembre en Ciria?",
    answer: "Halloween",
    options: ["Halloween", "La Semana Santa", "La romería de la Serna", "Las Fiestas Patronales"],
  },
  {
    level: "medio",
    question: "¿Qué ruta de senderismo recorre el desfiladero del río Manubles?",
    answer: "El Cañón del Río Manubles",
    options: ["El Cañón del Río Manubles", "El Puerto de la Bigornia", "El Monte de la Mata", "El Cerro del Umbriazo"],
  },
  {
    level: "medio",
    question: "¿Qué mirador natural ofrece vistas del valle del Manubles y del Moncayo?",
    answer: "El Cerro del Umbriazo",
    options: ["El Cerro del Umbriazo", "La Fuente Vieja", "El lavadero", "La Plaza Mayor"],
  },
  {
    level: "medio",
    question: "¿En qué temporada se recogen las setas de cardo?",
    answer: "Otoño y primavera",
    options: ["Otoño y primavera", "Solo en verano", "Solo en invierno", "Durante todo el año"],
  },
  {
    level: "medio",
    question: "¿Cuántos habitantes tenía Ciria según el INE de 2025?",
    answer: "67",
    options: ["67", "144", "592", "1.034"],
  },
  {
    level: "medio",
    question: "¿A qué altitud se encuentra Ciria?",
    answer: "1.034 m",
    options: ["1.034 m", "592 m", "1.752 m", "2.100 m"],
  },
  {
    level: "medio",
    question: "¿En qué comarca se encuentra Ciria?",
    answer: "Campo de Gómara",
    options: ["Campo de Gómara", "Tierras de Ágreda", "Pinares de Soria", "Valle del Jalón"],
  },
  {
    level: "medio",
    question: "¿Cómo se llama la tradición en la que los recién casados invitan a los mozos?",
    answer: "Pagar la bota",
    options: ["Pagar la bota", "La ronda del castillo", "La carrera de La Joya", "La romería del Espino"],
  },
  {
    level: "medio",
    question: "¿Qué juego tradicional se cita entre las tradiciones de Ciria?",
    answer: "La pelota a mano",
    options: ["La pelota a mano", "El golf", "El tenis", "El hockey"],
  },
  {
    level: "medio",
    question: "¿Qué categoría de la galería reúne fotografías antiguas del pueblo?",
    answer: "Fotos Antiguas",
    options: ["Fotos Antiguas", "Paisajes Naturales", "Servicios", "Vídeos"],
  },
  {
    level: "medio",
    question: "¿Qué enlace del menú móvil abre el mapa de puntos de interés?",
    answer: "Enlaces de interés",
    options: ["Enlaces de interés", "Archivos históricos", "Más opciones", "AppKedamos"],
  },
  {
    level: "medio",
    question: "¿Dónde se celebra la comida de hermandad de la Virgen de la Serna?",
    answer: "En el local público de Las Escuelas",
    options: ["En el local público de Las Escuelas", "En el castillo", "En la Plaza Mayor", "En el lavadero"],
  },

  // ─────────────────────────────────────────────────────────────
  // DIFÍCIL: historia, documentos y fechas
  // ─────────────────────────────────────────────────────────────
  {
    level: "dificil",
    question: "¿En qué año se realizó el Catastro de Ensenada en Ciria?",
    answer: "1752",
    options: ["1752", "1492", "1788", "1847"],
  },
  {
    level: "dificil",
    question: "¿Cuántas ovejas tenía Ciria según el Catastro de Ensenada de 1752?",
    answer: "4.535",
    options: ["4.535", "1.000", "500", "10.000"],
  },
  {
    level: "dificil",
    question: "¿Cuántas casas habitables había en Ciria en 1752?",
    answer: "110",
    options: ["110", "144", "33", "592"],
  },
  {
    level: "dificil",
    question: "¿Cuántas fanegas de tierra tenía el término de Ciria según el Catastro?",
    answer: "30.800",
    options: ["30.800", "10.000", "50.000", "100.000"],
  },
  {
    level: "dificil",
    question: "¿Qué población tenía Ciria según Madoz en 1847?",
    answer: "144 vecinos y 592 almas",
    options: ["144 vecinos y 592 almas", "200 vecinos y 800 almas", "50 vecinos y 200 almas", "300 vecinos y 1.200 almas"],
  },
  {
    level: "dificil",
    question: "¿En qué año fue declarado Bien de Interés Cultural el castillo de Ciria?",
    answer: "1949",
    options: ["1949", "1752", "1847", "2020"],
  },
  {
    level: "dificil",
    question: "¿Qué noble está ligado al castillo que corona Ciria?",
    answer: "Don Álvaro de Luna",
    options: ["Don Álvaro de Luna", "El Cid Campeador", "Don Pelayo", "El conde Fernán González"],
  },
  {
    level: "dificil",
    question: "El castillo de Ciria fue testigo de disputas entre dos reinos. ¿Cuáles?",
    answer: "Castilla y Aragón",
    options: ["Castilla y Aragón", "Castilla y León", "Navarra y Aragón", "Portugal y Castilla"],
  },
  {
    level: "dificil",
    question: "¿De qué raíz procede el nombre de «Ciria»?",
    answer: "Vasca",
    options: ["Vasca", "Árabe", "Latina", "Celta"],
  },
  {
    level: "dificil",
    question: "¿En qué año recibió José Antonio de Luna el título de Marqués de Ciria?",
    answer: "1777",
    options: ["1777", "1752", "1847", "1875"],
  },
  {
    level: "dificil",
    question: "¿Qué rey concedió la merced del marquesado de Ciria en 1771?",
    answer: "Carlos III",
    options: ["Carlos III", "Felipe II", "Carlos I", "Alfonso XIII"],
  },
  {
    level: "dificil",
    question: "¿En qué año se suprimió el marquesado de Ciria?",
    answer: "1875",
    options: ["1875", "1777", "1847", "1949"],
  },
  {
    level: "dificil",
    question: "¿Qué batalla de 1359 se relaciona con Ciria?",
    answer: "La batalla de Araviana",
    options: ["La batalla de Araviana", "La batalla de Las Navas de Tolosa", "La batalla de Bailén", "La batalla de Numancia"],
  },
  {
    level: "dificil",
    question: "¿Qué rey aragonés se entrevistó en Ciria con Sancho IV en 1284?",
    answer: "Pedro III",
    options: ["Pedro III", "Jaime I", "Alfonso V", "Fernando el Católico"],
  },
  {
    level: "dificil",
    question: "¿Qué rey castellano entregó la villa a Juan Hurtado de Mendoza en 1395?",
    answer: "Enrique III",
    options: ["Enrique III", "Juan II", "Carlos II", "Felipe IV"],
  },
  {
    level: "dificil",
    question: "¿Cuántos manuscritos de PARES incluye la sección de Archivos históricos?",
    answer: "22",
    options: ["22", "12", "53", "101"],
  },
  {
    level: "dificil",
    question: "¿Cuántas hojas tiene la cartografía histórica de Ciria?",
    answer: "53",
    options: ["53", "22", "101", "1492"],
  },
  {
    level: "dificil",
    question: "¿Hasta qué pregunta se conserva el Catastro de Ensenada de Ciria?",
    answer: "La 33.ª",
    options: ["La 33.ª", "La 40.ª", "La 12.ª", "La 50.ª"],
  },
  {
    level: "dificil",
    question: "¿Quién fue el juez subdelegado del Catastro de Ensenada en Ciria?",
    answer: "D. José Celada",
    options: ["D. José Celada", "D. Francisco Gómez", "Miguel Caballero", "Juan Caballero"],
  },
  {
    level: "dificil",
    question: "¿Qué montes propios tenía Ciria según el Catastro de 1752?",
    answer: "Carascal, Nebollas, Sabinas y la Mata",
    options: [
      "Carascal, Nebollas, Sabinas y la Mata",
      "El Nuevo, la Mata y la Vigornia",
      "Carascal y Nebollas",
      "Sabinas y la Mata",
    ],
  },
  {
    level: "dificil",
    question: "¿Qué mariscal se enfrentó al concejo de Ciria entre 1494 y 1500?",
    answer: "Carlos de Arellano",
    options: ["Carlos de Arellano", "Álvaro de Luna", "Pedro de Luna", "Juan de Mendoza"],
  },
  {
    level: "dificil",
    question: "¿En qué archivo se conservan las cartas del conflicto de 1494-1500?",
    answer: "El Archivo General de Simancas",
    options: ["El Archivo General de Simancas", "El Archivo de la Real Chancillería de Valladolid", "El Archivo Histórico Nacional", "El Archivo de la Corona de Aragón"],
  },
  {
    level: "dificil",
    question: "¿Qué procurador del concejo murió en la fortaleza de Ciria en 1496?",
    answer: "Diego Gómez",
    options: ["Diego Gómez", "Carlos de Arellano", "Pedro de Luna", "Juan de Aguilera"],
  },
  {
    level: "dificil",
    question: "¿En qué año nació en Ciria el pintor Mariano Carrera Blázquez?",
    answer: "1959",
    options: ["1959", "1903", "1949", "2019"],
  },
  {
    level: "dificil",
    question: "¿Qué futura esposa de Antonio Machado estuvo escolarizada en Ciria en 1903?",
    answer: "Leonor Izquierdo",
    options: ["Leonor Izquierdo", "María Zambrano", "Carmen Martín Gaite", "Rosalía de Castro"],
  },
  {
    level: "dificil",
    question: "¿Qué archivo conserva los libros sacramentales históricos de Ciria?",
    answer: "El Archivo Histórico Diocesano de Osma-Soria",
    options: ["El Archivo Histórico Diocesano de Osma-Soria", "El Archivo General de Simancas", "El Archivo de la Corona de Aragón", "El Archivo Histórico Nacional"],
  },
  {
    level: "dificil",
    question: "¿Desde qué año se conservan los libros de bautizados de Ciria?",
    answer: "1515",
    options: ["1515", "1567", "1752", "1847"],
  },
  {
    level: "dificil",
    question: "¿En qué tomo del Diccionario de Madoz aparece la voz «Ciria»?",
    answer: "El tomo VI",
    options: ["El tomo VI", "El tomo I", "El tomo III", "El tomo X"],
  },
  {
    level: "dificil",
    question: "¿Cuántas entradas tiene el índice onomástico y toponímico de Ciria?",
    answer: "101",
    options: ["101", "53", "22", "33"],
  },
];
