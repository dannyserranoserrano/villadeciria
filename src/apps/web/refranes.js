// Refranes del día: sabiduría popular sobre el campo, el tiempo y el trabajo.
// Se muestra uno distinto cada día (rotación por día del año).
export const REFRANES = [
  "Año de nieves, año de bienes.",
  "Cuando el grajo vuela bajo, hace un frío del carajo.",
  "En abril, aguas mil.",
  "Mayo frío, año de trigo.",
  "Agua de mayo, crece el pelo y no el sayo.",
  "Febrerillo el loco, saca el sol y llueve un poco.",
  "Marzo ventoso y abril lluvioso sacan a mayo florido y hermoso.",
  "Hasta el cuarenta de mayo no te quites el sayo.",
  "Cuando marzo mayea, mayo marcea.",
  "Tras la lluvia, sale el sol.",
  "Sol de invierno, amigo de enero.",
  "Por San Blas, la cigüeña verás; si no la ves, mal año tendrás.",
  "A quien madruga, Dios le ayuda.",
  "No por mucho madrugar amanece más temprano.",
  "Quien siembra vientos recoge tempestades.",
  "El que mucho abarca poco aprieta.",
  "Más vale pájaro en mano que ciento volando.",
  "En boca cerrada no entran moscas.",
  "No es oro todo lo que reluce.",
  "Al pan, pan, y al vino, vino.",
  "Cada oveja con su pareja.",
  "De tal palo, tal astilla.",
  "Perro ladrador, poco mordedor.",
  "A caballo regalado no le mires el diente.",
  "Cuando el río suena, agua lleva.",
  "La cabra siempre tira al monte.",
  "Haz bien y no mires a quién.",
  "El que siembra, recoge.",
  "Más vale maña que fuerza.",
  "A falta de pan, buenas son tortas.",
  "Agua que no has de beber, déjala correr.",
  "El trabajo y el sudor dan al labrador honor.",
  "Quien la tierra trabaja, nunca se queda sin pan.",
  "Pan de ayer, carne de hoy y vino de antaño, para un convidado sano.",
  "Día de labor, de noche a la labor.",
];

// Índice del refrán según el día del año (rota uno distinto cada día).
export function refranDelDia(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return dayOfYear % REFRANES.length;
}
