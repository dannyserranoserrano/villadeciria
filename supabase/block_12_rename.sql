-- Renombrar subcategorías de "Fotos Antiguas" a nombres legibles
do $$
declare
  m text[][] := array[
    ['PeñaElCarro','Peña El Carro'],
    ['PeñaLasEscuelas','Peña Las Escuelas'],
    ['PeñaLosRojillos','Peña Los Rojillos'],
    ['Los50-60','Los 50-60'],
    ['SSantaYCelebracionesReligiosas','Semana Santa y Celebraciones Religiosas'],
    ['PaisajesDiferentesEpocas','Paisajes de Diferentes Épocas'],
    ['VariosSinTematica','Varios sin temática'],
    ['SELECCIONCIRIA','Selección Ciria'],
    ['LasVentasDeCiria','Las Ventas de Ciria'],
    ['DisfracesVarios','Disfraces Varios'],
    ['PeñaLaParadaDelBus','Peña La Parada del Bus']
  ];
  i int;
begin
  for i in 1..array_length(m,1) loop
    update public.site_gallery set group_title = m[i][2]
      where category = 'antiguas' and group_title = m[i][1];
    update public.site_gallery_subcategories set title = m[i][2]
      where category = 'antiguas' and title = m[i][1];
  end loop;
end $$;
