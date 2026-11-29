//! Exportación a `.xlsx` sin bibliotecas: el archivo es un ZIP sin
//! compresión con las cinco partes XML mínimas que exige Excel.

use std::fmt::Write;

use crate::decimal;
use crate::modelo::{CeldaEncabezado, Modo, Vista};

const DECIMALES_MAXIMOS: u32 = 6;
// Encabezados y títulos de fila con fondo gris; en negrita solo
// las medidas de la columna total y los valores de los totales.
const ESTILO_ENCABEZADO: u32 = 1;
const ESTILO_ENCABEZADO_NEGRITA: u32 = 2;
const ESTILO_FILA: u32 = 3;
const PRIMER_ESTILO_NUMERO: u32 = 4;
const TITULO_POR_DEFECTO: &str = "Tabla dinámica";

fn estilo_numero(decimales: u32, negrita: bool) -> u32 {
    PRIMER_ESTILO_NUMERO + decimales.min(DECIMALES_MAXIMOS) * 2 + u32::from(negrita)
}

/// Estilos de porcentaje: van después de los numéricos y solo existen si
/// alguna columna se muestra como porcentaje (así el xlsx de siempre no cambia).
const PRIMER_ESTILO_PORCENTAJE: u32 = PRIMER_ESTILO_NUMERO + (DECIMALES_MAXIMOS + 1) * 2;
const FORMATO_PORCENTAJE: u32 = 164 + DECIMALES_MAXIMOS + 1;

fn estilo_porcentaje(negrita: bool) -> u32 {
    PRIMER_ESTILO_PORCENTAJE + u32::from(negrita)
}

fn letra_columna(mut indice: usize) -> String {
    let mut letras = Vec::new();
    loop {
        letras.push(b'A' + (indice % 26) as u8);
        if indice < 26 {
            break;
        }
        indice = indice / 26 - 1;
    }
    letras.reverse();
    String::from_utf8(letras).expect("solo letras ASCII")
}

fn referencia(fila: usize, columna: usize) -> String {
    format!("{}{}", letra_columna(columna), fila + 1)
}

fn escapar(texto: &str) -> String {
    let mut salida = String::with_capacity(texto.len());
    for caracter in texto.chars() {
        match caracter {
            '&' => salida.push_str("&amp;"),
            '<' => salida.push_str("&lt;"),
            '>' => salida.push_str("&gt;"),
            '"' => salida.push_str("&quot;"),
            // XML 1.0 no admite caracteres de control salvo tabulador y saltos.
            c if (c as u32) < 0x20 && !matches!(c, '\t' | '\n' | '\r') => {}
            c => salida.push(c),
        }
    }
    salida
}

enum Valor {
    Texto(String),
    Numero(f64),
}

struct Celda {
    fila: usize,
    columna: usize,
    valor: Valor,
    estilo: u32,
}

fn hoja(vista: &Vista) -> String {
    let ancho_total = 1 + vista.columnas.len();
    let alto_encabezado = vista.encabezados.len();
    let mut celdas = Vec::new();
    let mut combinadas = Vec::new();

    // Ubica los encabezados como lo haría una tabla HTML con colspan y rowspan.
    let mut ocupado = vec![vec![false; ancho_total]; alto_encabezado];
    for (fila, encabezados) in vista.encabezados.iter().enumerate() {
        let mut columna = 0;
        for celda in encabezados {
            let (texto, ancho, alto, estilo) = match celda {
                CeldaEncabezado::Vacia { ancho, alto } => (String::new(), *ancho, *alto, ESTILO_ENCABEZADO),
                CeldaEncabezado::Grupo { titulo, ancho, alto, .. } => {
                    (titulo.clone(), *ancho, *alto, ESTILO_ENCABEZADO)
                }
                CeldaEncabezado::Medida { titulo, nodo, .. } => {
                    let estilo = if *nodo == 0 { ESTILO_ENCABEZADO_NEGRITA } else { ESTILO_ENCABEZADO };
                    (titulo.clone(), 1, 1, estilo)
                }
            };
            if ancho == 0 {
                continue;
            }
            while columna < ancho_total && ocupado[fila][columna] {
                columna += 1;
            }
            if columna >= ancho_total {
                break;
            }
            let ultima_fila = (fila + alto).min(alto_encabezado) - 1;
            let ultima_columna = (columna + ancho).min(ancho_total) - 1;
            for marca in ocupado.iter_mut().take(ultima_fila + 1).skip(fila) {
                for ocupada in marca.iter_mut().take(ultima_columna + 1).skip(columna) {
                    *ocupada = true;
                }
            }
            // También las vacías: llevan el fondo gris del encabezado.
            celdas.push(Celda { fila, columna, valor: Valor::Texto(texto), estilo });
            if ultima_fila > fila || ultima_columna > columna {
                combinadas.push((fila, columna, ultima_fila, ultima_columna));
            }
            columna = ultima_columna + 1;
        }
    }

    for (indice, fila) in vista.filas.iter().enumerate() {
        let numero_fila = alto_encabezado + indice;
        let sangria = "    ".repeat(fila.nivel);
        celdas.push(Celda {
            fila: numero_fila,
            columna: 0,
            valor: Valor::Texto(format!("{sangria}{}", fila.titulo)),
            estilo: ESTILO_FILA,
        });
        for (posicion, valor) in fila.valores.iter().enumerate() {
            let Some(valor) = valor.filter(|v| v.is_finite()) else { continue };
            let columna = &vista.columnas[posicion];
            let negrita = fila.nivel == 0 || columna.nodo == 0;
            let medida = &vista.medidas[columna.medida];
            celdas.push(Celda {
                fila: numero_fila,
                columna: posicion + 1,
                valor: Valor::Numero(valor),
                estilo: if medida.modo.es_porcentaje() {
                    estilo_porcentaje(negrita)
                } else if medida.modo == Modo::Ranking {
                    estilo_numero(0, negrita)
                } else {
                    estilo_numero(medida.decimales, negrita)
                },
            });
        }
    }
    celdas.sort_by_key(|c| (c.fila, c.columna));

    let mut xml = String::from(
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="32" customWidth="1"/>"#,
    );
    if ancho_total > 1 {
        let _ = write!(xml, r#"<col min="2" max="{ancho_total}" width="16" customWidth="1"/>"#);
    }
    xml.push_str("</cols><sheetData>");
    let mut fila_abierta = None;
    for celda in &celdas {
        if fila_abierta != Some(celda.fila) {
            if fila_abierta.is_some() {
                xml.push_str("</row>");
            }
            let _ = write!(xml, r#"<row r="{}">"#, celda.fila + 1);
            fila_abierta = Some(celda.fila);
        }
        let posicion = referencia(celda.fila, celda.columna);
        match &celda.valor {
            Valor::Texto(texto) => {
                let _ = write!(
                    xml,
                    r#"<c r="{posicion}" s="{}" t="inlineStr"><is><t xml:space="preserve">{}</t></is></c>"#,
                    celda.estilo,
                    escapar(texto)
                );
            }
            Valor::Numero(numero) => {
                let _ = write!(xml, r#"<c r="{posicion}" s="{}"><v>"#, celda.estilo);
                decimal::escribir(&mut xml, *numero);
                xml.push_str("</v></c>");
            }
        }
    }
    if fila_abierta.is_some() {
        xml.push_str("</row>");
    }
    xml.push_str("</sheetData>");
    if !combinadas.is_empty() {
        let _ = write!(xml, r#"<mergeCells count="{}">"#, combinadas.len());
        for (f1, c1, f2, c2) in &combinadas {
            let _ = write!(xml, r#"<mergeCell ref="{}:{}"/>"#, referencia(*f1, *c1), referencia(*f2, *c2));
        }
        xml.push_str("</mergeCells>");
    }
    xml.push_str("</worksheet>");
    xml
}

fn estilos(con_porcentaje: bool) -> String {
    let mut formatos = String::new();
    let mut estilos_numero = String::new();
    for decimales in 0..=DECIMALES_MAXIMOS {
        let codigo = if decimales == 0 {
            "#,##0".to_string()
        } else {
            format!("#,##0.{}", "0".repeat(decimales as usize))
        };
        let id = 164 + decimales;
        let _ = write!(formatos, r#"<numFmt numFmtId="{id}" formatCode="{codigo}"/>"#);
        for fuente in 0..2 {
            let _ = write!(
                estilos_numero,
                r#"<xf numFmtId="{id}" fontId="{fuente}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>"#
            );
        }
    }
    let mut cantidad = DECIMALES_MAXIMOS + 1;
    let mut total_estilos = PRIMER_ESTILO_PORCENTAJE;
    if con_porcentaje {
        let _ = write!(formatos, r#"<numFmt numFmtId="{FORMATO_PORCENTAJE}" formatCode="0.0%"/>"#);
        for fuente in 0..2 {
            let _ = write!(
                estilos_numero,
                r#"<xf numFmtId="{FORMATO_PORCENTAJE}" fontId="{fuente}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>"#
            );
        }
        cantidad += 1;
        total_estilos += 2;
    }
    format!(
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="{cantidad}">{formatos}</numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="{total_estilos}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/>{estilos_numero}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>"#,
    )
}

const TIPOS: &str = r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>"#;

const RELACIONES: &str = r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>"#;

/// Excel no acepta nombres de hoja vacíos, de más de 31 caracteres ni con `[]:*?/\\`.
fn nombre_hoja(titulo: &str) -> String {
    let limpio: String = titulo
        .chars()
        .filter(|c| !matches!(c, '[' | ']' | ':' | '*' | '?' | '/' | '\\') && !c.is_control())
        .take(31)
        .collect();
    let limpio = limpio.trim().trim_matches('\'');
    if limpio.is_empty() { TITULO_POR_DEFECTO.into() } else { limpio.into() }
}

fn libro(titulo: &str) -> String {
    format!(
        r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="{}" sheetId="1" r:id="rId1"/></sheets></workbook>"#,
        escapar(&nombre_hoja(titulo))
    )
}

const RELACIONES_LIBRO: &str = r#"<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>"#;

pub fn generar(vista: &Vista, titulo: &str) -> Vec<u8> {
    let hoja = hoja(vista);
    let estilos = estilos(vista.medidas.iter().any(|m| m.modo.es_porcentaje()));
    let libro = libro(titulo);
    zip(&[
        ("[Content_Types].xml", TIPOS.as_bytes()),
        ("_rels/.rels", RELACIONES.as_bytes()),
        ("xl/workbook.xml", libro.as_bytes()),
        ("xl/_rels/workbook.xml.rels", RELACIONES_LIBRO.as_bytes()),
        ("xl/styles.xml", estilos.as_bytes()),
        ("xl/worksheets/sheet1.xml", hoja.as_bytes()),
    ])
}

fn crc32(datos: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &byte in datos {
        crc ^= u32::from(byte);
        for _ in 0..8 {
            let mascara = (crc & 1).wrapping_neg();
            crc = (crc >> 1) ^ (0xEDB8_8320 & mascara);
        }
    }
    !crc
}

/// ZIP con método 0 (sin compresión): alcanza para Excel y evita escribir un deflate.
fn zip(archivos: &[(&str, &[u8])]) -> Vec<u8> {
    const FECHA_DOS: u16 = 0x21; // 1980-01-01
    const BANDERA_UTF8: u16 = 0x0800;
    let mut salida = Vec::new();
    let mut directorio = Vec::new();
    let u16le = |v: &mut Vec<u8>, n: u16| v.extend_from_slice(&n.to_le_bytes());
    let u32le = |v: &mut Vec<u8>, n: u32| v.extend_from_slice(&n.to_le_bytes());

    for (nombre, datos) in archivos {
        let desplazamiento = salida.len() as u32;
        let crc = crc32(datos);
        let largo = datos.len() as u32;
        let nombre = nombre.as_bytes();

        u32le(&mut salida, 0x0403_4b50);
        u16le(&mut salida, 20);
        u16le(&mut salida, BANDERA_UTF8);
        u16le(&mut salida, 0);
        u16le(&mut salida, 0);
        u16le(&mut salida, FECHA_DOS);
        u32le(&mut salida, crc);
        u32le(&mut salida, largo);
        u32le(&mut salida, largo);
        u16le(&mut salida, nombre.len() as u16);
        u16le(&mut salida, 0);
        salida.extend_from_slice(nombre);
        salida.extend_from_slice(datos);

        u32le(&mut directorio, 0x0201_4b50);
        u16le(&mut directorio, 20);
        u16le(&mut directorio, 20);
        u16le(&mut directorio, BANDERA_UTF8);
        u16le(&mut directorio, 0);
        u16le(&mut directorio, 0);
        u16le(&mut directorio, FECHA_DOS);
        u32le(&mut directorio, crc);
        u32le(&mut directorio, largo);
        u32le(&mut directorio, largo);
        u16le(&mut directorio, nombre.len() as u16);
        u16le(&mut directorio, 0);
        u16le(&mut directorio, 0);
        u16le(&mut directorio, 0);
        u16le(&mut directorio, 0);
        u32le(&mut directorio, 0);
        u32le(&mut directorio, desplazamiento);
        directorio.extend_from_slice(nombre);
    }

    let inicio_directorio = salida.len() as u32;
    let largo_directorio = directorio.len() as u32;
    salida.extend_from_slice(&directorio);
    u32le(&mut salida, 0x0605_4b50);
    u16le(&mut salida, 0);
    u16le(&mut salida, 0);
    u16le(&mut salida, archivos.len() as u16);
    u16le(&mut salida, archivos.len() as u16);
    u32le(&mut salida, largo_directorio);
    u32le(&mut salida, inicio_directorio);
    u16le(&mut salida, 0);
    salida
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn letras_de_columna() {
        assert_eq!(letra_columna(0), "A");
        assert_eq!(letra_columna(25), "Z");
        assert_eq!(letra_columna(26), "AA");
        assert_eq!(letra_columna(701), "ZZ");
        assert_eq!(letra_columna(702), "AAA");
    }

    #[test]
    fn nombres_de_hoja_validos() {
        assert_eq!(nombre_hoja(""), "Tabla dinámica");
        assert_eq!(nombre_hoja("Ventas: 2026/11"), "Ventas 202611");
        assert_eq!(nombre_hoja(&"x".repeat(40)).len(), 31);
    }

    #[test]
    fn crc_conocido() {
        assert_eq!(crc32(b"123456789"), 0xCBF4_3926);
    }
}
