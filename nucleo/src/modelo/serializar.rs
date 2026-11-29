//! Salida en JSON: la vista completa y el filtro que define una celda.

use crate::json;

use super::*;

impl Tabla {
    /// Condiciones que definen una celda, para que la aplicación filtre sus
    /// propios registros (lo que abre el detalle al tocar una celda).
    pub fn filtro(&self, fila: usize, columna: usize) -> Result<String, String> {
        Self::validar_nodo(&self.filas, fila)?;
        Self::validar_nodo(&self.columnas, columna)?;
        let mut salida = String::from("[");
        let mut primero = true;
        for (arbol, nodo) in [(&self.filas, fila), (&self.columnas, columna)] {
            let mut cadena = Vec::new();
            let mut actual = nodo;
            while actual != RAIZ {
                cadena.push(actual);
                actual = arbol.nodos[actual].padre;
            }
            for &nodo in cadena.iter().rev() {
                let datos = &arbol.nodos[nodo];
                let agrupacion = arbol.niveles[datos.nivel - 1];
                let dimension = &self.dimensiones[agrupacion.dimension];
                if !primero {
                    salida.push(',');
                }
                primero = false;
                salida.push('{');
                json::clave(&mut salida, "campo");
                json::cadena(&mut salida, &dimension.nombre);
                salida.push(',');
                json::clave(&mut salida, "etiqueta");
                json::cadena(&mut salida, &self.etiqueta_clave(agrupacion, datos.clave));
                salida.push(',');
                match &dimension.columna {
                    Columna::Texto { .. } => {
                        // La capa web traduce el código al valor original (id, texto, booleano…).
                        json::clave(&mut salida, "codigo");
                        if datos.clave == CLAVE_NULA {
                            salida.push_str("null");
                        } else {
                            json::entero(&mut salida, datos.clave as usize);
                        }
                    }
                    columna => {
                        let granularidad = agrupacion.granularidad.unwrap_or(Granularidad::Mes);
                        let con_hora = matches!(columna, Columna::FechaHora { .. });
                        json::clave(&mut salida, "granularidad");
                        json::cadena(&mut salida, granularidad.nombre());
                        salida.push(',');
                        escribir_periodo(&mut salida, datos.clave, granularidad, con_hora);
                    }
                }
                salida.push('}');
            }
        }
        salida.push(']');
        Ok(salida)
    }
}

/// Qué fechas abarca un grupo de fecha. En la línea de tiempo, un rango:
/// `desde`/`hasta` (días, ambos incluidos) o `desde`/`antes` (fecha y hora,
/// fin excluido: «hasta las 15:00» no incluye las 15:00). En una parte de la
/// fecha, su número: `valor` (mes 1-12, día de la semana 1 = lunes, hora 0-23…).
fn escribir_periodo(salida: &mut String, clave: i64, granularidad: Granularidad, con_hora: bool) {
    let vacia = clave == CLAVE_NULA;
    if granularidad.es_parte() {
        json::clave(salida, "valor");
        if vacia { salida.push_str("null") } else { json::entero(salida, clave as usize) }
        return;
    }
    let (fin, rango) = if con_hora {
        let rango = (!vacia).then(|| fechas::rango_minutos(clave, granularidad)).flatten();
        ("antes", rango.map(|(a, b)| (fechas::iso_minutos(a), fechas::iso_minutos(b))))
    } else {
        let rango = (!vacia).then(|| fechas::rango(clave, granularidad)).flatten();
        ("hasta", rango.map(|(a, b)| (fechas::iso(a), fechas::iso(b))))
    };
    json::clave(salida, "desde");
    json::cadena_opcional(salida, rango.as_ref().map(|r| r.0.as_str()));
    salida.push(',');
    json::clave(salida, fin);
    json::cadena_opcional(salida, rango.as_ref().map(|r| r.1.as_str()));
}

/// La vista viaja en dos partes: el JSON de la estructura y, aparte, los
/// valores de las filas como `f64` crudos (fila por fila; `NaN` es vacío). Así
/// el núcleo no convierte decimales a texto (ese código pesaba más de 20 KB) y
/// JavaScript los lee directo de la memoria, sin volver a interpretarlos.
///
/// Formato: `[largo del JSON: u32][valores por fila: u32][JSON][relleno][f64…]`,
/// todo en little-endian; el relleno deja los `f64` alineados a 8 bytes.
pub fn vista_bytes(vista: &Vista) -> Vec<u8> {
    let json = vista_json(vista);
    let ancho = vista.filas.first().map_or(0, |f| f.valores.len());
    let inicio = (8 + json.len()).next_multiple_of(8);
    let mut bytes = Vec::with_capacity(inicio + vista.filas.len() * ancho * 8);
    bytes.extend_from_slice(&(json.len() as u32).to_le_bytes());
    bytes.extend_from_slice(&(ancho as u32).to_le_bytes());
    bytes.extend_from_slice(json.as_bytes());
    bytes.resize(inicio, 0);
    for fila in &vista.filas {
        debug_assert_eq!(fila.valores.len(), ancho);
        for valor in &fila.valores {
            bytes.extend_from_slice(&valor.unwrap_or(f64::NAN).to_le_bytes());
        }
    }
    bytes
}

/// Estructura de la vista en JSON, sin los valores de las filas.
fn vista_json(vista: &Vista) -> String {
    let mut s = String::with_capacity(4096);
    s.push('{');
    json::clave(&mut s, "registros");
    json::entero(&mut s, vista.registros);
    s.push(',');
    json::clave(&mut s, "totalRegistros");
    json::entero(&mut s, vista.total_registros);

    s.push(',');
    json::clave(&mut s, "niveles");
    s.push('{');
    for (i, (nombre, niveles)) in
        [("filas", &vista.niveles_filas), ("columnas", &vista.niveles_columnas)].iter().enumerate()
    {
        if i > 0 {
            s.push(',');
        }
        json::clave(&mut s, nombre);
        s.push('[');
        for (j, nivel) in niveles.iter().enumerate() {
            if j > 0 {
                s.push(',');
            }
            json::cadena(&mut s, nivel);
        }
        s.push(']');
    }
    s.push('}');

    s.push(',');
    json::clave(&mut s, "medidas");
    s.push('[');
    for (i, medida) in vista.medidas.iter().enumerate() {
        if i > 0 {
            s.push(',');
        }
        s.push('{');
        json::clave(&mut s, "nombre");
        json::cadena(&mut s, &medida.nombre);
        s.push(',');
        json::clave(&mut s, "etiqueta");
        json::cadena(&mut s, &medida.etiqueta);
        s.push(',');
        json::clave(&mut s, "decimales");
        json::entero(&mut s, medida.decimales as usize);
        s.push(',');
        json::clave(&mut s, "modo");
        json::cadena(&mut s, medida.modo.clave());
        s.push(',');
        json::clave(&mut s, "clave");
        json::cadena(&mut s, &medida.clave);
        s.push(',');
        json::clave(&mut s, "porcentaje");
        json::logico(&mut s, medida.modo.es_porcentaje());
        s.push('}');
    }
    s.push(']');

    s.push(',');
    json::clave(&mut s, "encabezados");
    s.push('[');
    for (i, fila) in vista.encabezados.iter().enumerate() {
        if i > 0 {
            s.push(',');
        }
        s.push('[');
        for (j, celda) in fila.iter().enumerate() {
            if j > 0 {
                s.push(',');
            }
            s.push('{');
            match celda {
                CeldaEncabezado::Vacia { ancho, alto } => {
                    json::clave(&mut s, "tipo");
                    json::cadena(&mut s, "vacia");
                    s.push(',');
                    json::clave(&mut s, "ancho");
                    json::entero(&mut s, *ancho);
                    s.push(',');
                    json::clave(&mut s, "alto");
                    json::entero(&mut s, *alto);
                }
                CeldaEncabezado::Grupo { nodo, titulo, campo, ancho, alto, hoja, plegado } => {
                    json::clave(&mut s, "tipo");
                    json::cadena(&mut s, "grupo");
                    s.push(',');
                    json::clave(&mut s, "nodo");
                    json::entero(&mut s, *nodo);
                    s.push(',');
                    json::clave(&mut s, "titulo");
                    json::cadena(&mut s, titulo);
                    s.push(',');
                    json::clave(&mut s, "campo");
                    json::cadena_opcional(&mut s, campo.as_deref());
                    s.push(',');
                    json::clave(&mut s, "ancho");
                    json::entero(&mut s, *ancho);
                    s.push(',');
                    json::clave(&mut s, "alto");
                    json::entero(&mut s, *alto);
                    s.push(',');
                    json::clave(&mut s, "hoja");
                    json::logico(&mut s, *hoja);
                    s.push(',');
                    json::clave(&mut s, "plegado");
                    json::logico(&mut s, *plegado);
                }
                CeldaEncabezado::Medida { nodo, medida, titulo, orden } => {
                    json::clave(&mut s, "tipo");
                    json::cadena(&mut s, "medida");
                    s.push(',');
                    json::clave(&mut s, "nodo");
                    json::entero(&mut s, *nodo);
                    s.push(',');
                    json::clave(&mut s, "medida");
                    json::cadena(&mut s, medida);
                    s.push(',');
                    json::clave(&mut s, "titulo");
                    json::cadena(&mut s, titulo);
                    s.push(',');
                    json::clave(&mut s, "orden");
                    json::cadena_opcional(&mut s, orden.map(|a| if a { "asc" } else { "desc" }));
                }
            }
            s.push('}');
        }
        s.push(']');
    }
    s.push(']');

    s.push(',');
    json::clave(&mut s, "columnas");
    s.push('[');
    for (i, columna) in vista.columnas.iter().enumerate() {
        if i > 0 {
            s.push(',');
        }
        s.push('{');
        json::clave(&mut s, "nodo");
        json::entero(&mut s, columna.nodo);
        s.push(',');
        json::clave(&mut s, "medida");
        json::entero(&mut s, columna.medida);
        s.push('}');
    }
    s.push(']');

    s.push(',');
    json::clave(&mut s, "filas");
    s.push('[');
    for (i, fila) in vista.filas.iter().enumerate() {
        if i > 0 {
            s.push(',');
        }
        s.push('{');
        json::clave(&mut s, "nodo");
        json::entero(&mut s, fila.nodo);
        s.push(',');
        json::clave(&mut s, "titulo");
        json::cadena(&mut s, &fila.titulo);
        s.push(',');
        json::clave(&mut s, "campo");
        json::cadena_opcional(&mut s, fila.campo.as_deref());
        s.push(',');
        json::clave(&mut s, "nivel");
        json::entero(&mut s, fila.nivel);
        s.push(',');
        json::clave(&mut s, "hoja");
        json::logico(&mut s, fila.hoja);
        s.push(',');
        json::clave(&mut s, "plegado");
        json::logico(&mut s, fila.plegado);
        s.push('}');
    }
    s.push(']');
    s.push('}');
    s
}
