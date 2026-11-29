//! Tipos de los datos de entrada (columnas, medidas, agrupaciones) y la
//! lectura de las claves de agrupación de cada registro.

use super::*;

pub enum Columna {
    /// Valores codificados por diccionario. La capa web manda `etiquetas` en
    /// el orden en que se tienen que ver, así el orden de los códigos ya es el
    /// orden de los grupos. Con `inicios`, cada registro tiene varios códigos
    /// (`codigos[inicios[r]..inicios[r + 1]]`, crecientes y sin repetir), como
    /// un many2many: el registro cuenta en cada uno de sus grupos.
    Texto { codigos: Vec<u32>, inicios: Option<Vec<u32>>, etiquetas: Vec<String> },
    /// Días desde 1970-01-01.
    Fecha { dias: Vec<i32> },
    /// Minutos desde 1970-01-01 00:00, ya en la hora local que se quiere ver.
    FechaHora { minutos: Vec<i32> },
}

pub struct Dimension {
    pub nombre: String,
    pub etiqueta: String,
    pub columna: Columna,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Agregador {
    Suma,
    Promedio,
    Minimo,
    Maximo,
}

impl Agregador {
    pub fn desde_codigo(codigo: u32) -> Option<Self> {
        match codigo {
            0 => Some(Self::Suma),
            1 => Some(Self::Promedio),
            2 => Some(Self::Minimo),
            3 => Some(Self::Maximo),
            _ => None,
        }
    }
}

pub struct Medida {
    pub nombre: String,
    pub etiqueta: String,
    /// NaN marca un valor vacío, que no cuenta para el agregado.
    pub valores: Vec<f64>,
    pub agregador: Agregador,
    pub decimales: u32,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Agrupacion {
    pub dimension: usize,
    pub granularidad: Option<Granularidad>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Eje {
    Filas,
    Columnas,
}

impl Eje {
    pub fn desde_texto(texto: &str) -> Result<Self, String> {
        match texto {
            "f" | "filas" => Ok(Self::Filas),
            "c" | "columnas" => Ok(Self::Columnas),
            _ => Err(format!("Eje desconocido: «{texto}».")),
        }
    }
}

pub(super) fn clave_codigo(codigo: u32) -> i64 {
    if codigo == CODIGO_NULO { CLAVE_NULA } else { i64::from(codigo) }
}

/// Códigos de texto de un registro (uno o varios), sin los vacíos.
pub(super) fn codigos_de(columna: &Columna, registro: usize) -> &[u32] {
    match columna {
        Columna::Texto { codigos, inicios: None, .. } => {
            let tramo = std::slice::from_ref(&codigos[registro]);
            if tramo[0] == CODIGO_NULO { &[] } else { tramo }
        }
        Columna::Texto { codigos, inicios: Some(inicios), .. } => {
            &codigos[inicios[registro] as usize..inicios[registro + 1] as usize]
        }
        _ => &[],
    }
}

/// Llama a `accion` con cada clave del registro para esa agrupación. Casi
/// siempre es una; en un campo de varios valores, una por valor, y la vacía
/// si no tiene ninguno.
pub(super) fn para_cada_clave(
    dimensiones: &[Dimension],
    registro: usize,
    agrupacion: Agrupacion,
    mut accion: impl FnMut(i64),
) {
    let granularidad = agrupacion.granularidad.unwrap_or(Granularidad::Mes);
    match &dimensiones[agrupacion.dimension].columna {
        Columna::Texto { codigos, inicios: None, .. } => accion(clave_codigo(codigos[registro])),
        columna @ Columna::Texto { .. } => {
            let tramo = codigos_de(columna, registro);
            if tramo.is_empty() {
                accion(CLAVE_NULA);
            }
            for &codigo in tramo {
                accion(i64::from(codigo));
            }
        }
        Columna::Fecha { dias } => accion(fechas::clave(dias[registro], granularidad)),
        Columna::FechaHora { minutos } => {
            accion(fechas::clave_minutos(minutos[registro], granularidad));
        }
    }
}

pub(super) fn tiene_clave(dimensiones: &[Dimension], registro: usize, agrupacion: Agrupacion, clave: i64) -> bool {
    let mut encontrada = false;
    para_cada_clave(dimensiones, registro, agrupacion, |k| encontrada |= k == clave);
    encontrada
}
