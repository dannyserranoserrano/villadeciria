# Fuentes Externas para Ingesta

Lista de URLs de sitios web con contenido sobre Ciria para poblar la base de conocimiento vectorial (Qdrant).

## Formato

Cada entrada sigue esta estructura:

```yaml
- url: "https://..."
  tipo: web # web, youtube, pdf
  etiquetas: [tag1, tag2]
```

## URLs activas (12 fuentes)

```yaml
- url: "https://www.ciria.es"
  tipo: web
  etiquetas: [ayuntamiento, oficial, ciria]

- url: "https://diccionariomadoz.com/ciria"
  tipo: web
  etiquetas: [historia, diccionario, madoz]

- url: "https://es.wikipedia.org/w/index.php?title=Carlos_de_Luna_y_Arellano_I&oldid=164713191"
  tipo: web
  etiquetas: [historia, luna, personaje]

- url: "https://www.dipsoria.es/ayuntamientos/guia-municipios-mancomunidades/municipios/ciria"
  tipo: web
  etiquetas: [diputacion, oficial, municipio]

- url: "https://guiadesoria.es/soria-y-provincia/pueblos-de-soria/194-ciria.html"
  tipo: web
  etiquetas: [guia, turismo, soria]

- url: "https://gr86soria.es/quinoneria-ciria.html"
  tipo: web
  etiquetas: [sendero, gr86, quinoneria]

- url: "https://gr86soria.es/ciria-cueva-agreda.html"
  tipo: web
  etiquetas: [sendero, gr86, cueva, agreda]

- url: "https://andarcaminos.com/rutas-noreste-de-soria"
  tipo: web
  etiquetas: [senderismo, rutas, soria]

- url: "https://casatiajulia.com/"
  tipo: web
  etiquetas: [trabajo, coworking, cultura]

- url: "https://www.guiarepsol.com/es/fichas/localidad/ciria-2203"
  tipo: web
  etiquetas: [guia, repsol, localidad]

- url: "https://www.youtube.com/watch?v=meZi2911bR0"
  tipo: youtube
  etiquetas: [video, ciria, historia]

- url: "https://www.youtube.com/watch?v=a9bFVaFqkLU"
  tipo: youtube
  etiquetas: [video, ciria, historia]

- url: "https://www.youtube.com/watch?v=o8H8U08JLmA"
  tipo: youtube
  etiquetas: [video, ciria, naturaleza]

- url: "https://bibliotecadigital.dipsoria.es/storage/2022/03/COMPENDIO-DE-CASTILLOS-MEDIEVALES-DE-LA-PROVINCIA-DE-SORIA.pdf"
  tipo: pdf
  etiquetas: [historia, castillos, medievales]

- url: "https://es.wikipedia.org/wiki/Ciria"
  tipo: web
  etiquetas: [historia, wikipedia, ciria]

- url: "https://caminosnaturales.es/es/red-de-caminos-naturales/poi-detalle/ID.01.34.12.48/87c4160e-036a-4193-b5d2-2d9cbc025264"
  tipo: web
  etiquetas: [senderismo, caminos, naturales]

- url: "https://casatiajulia.com/wp-content/uploads/2015/08/GIL_CRESPO_2013a_Fortificacion_fronteriza_y_organizacion_territorial_medieval_Castillos_de_Soria.pdf"
  tipo: pdf
  etiquetas: [historia, castillos, medievales]

- url: "https://guiadesoria.es/agenda-cultural/fiestas-y-tradiciones.html?catid=0&id=64&start=10"
  tipo: web
  etiquetas: [agenda, cultural, fiestas, tradiciones]

  url: "https://www.komoot.com/es-es/guide/1583083/los-mejores-sitios-que-ver-en-ciria"
  tipo: web
  etiquetas: [turismo, komoot, ciria]

  url: "https://www.soriaestademoda.org/2020/05/03/ciria/"
  tipo: web
  etiquetas: [cultura, soria, fiestas]

  url: "https://bibliotecadigital.dipsoria.es/storage/2022/02/EL-GOTICO-EN-SORIA.pdf"
  tipo: pdf
  etiquetas: [historia, gotico, soria]

```

## Cómo añadir nuevas fuentes

1. Añade una nueva entrada en el formato YAML de arriba
2. Guarda el archivo
3. Ejecuta la ingesta:

```bash
python3 /var/www/villadeciria.com/api/ingest_knowledge.py --recreate
```

## Notas

- `tipo: web` → se hace web scraping del HTML (se omiten tags script/style/nav/footer)
- `tipo: youtube` → se extraería la transcripción
- `tipo: pdf` → se descargaría y extraería el texto
- Las etiquetas se guardan en metadatos para filtrar búsquedas
- El script parsea este archivo con `parse_fuentes_md()` en `api/ingest_knowledge.py`
