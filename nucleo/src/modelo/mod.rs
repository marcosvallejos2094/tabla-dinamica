//! Modelo de la tabla dinámica.
//!
//! Cada eje (filas y columnas) es un árbol de grupos. Cada profundidad del
//! árbol agrupa por un mismo campo (`niveles`), como en un `GROUP BY` por
//! niveles: abrir un grupo lo divide por el campo del nivel siguiente, y
//! cerrarlo recorta los niveles a la altura que queda.
//!
//! Los valores se calculan en una sola pasada sobre los registros: cada
//! registro suma en todos los grupos de fila que atraviesa (del total a la
//! hoja) cruzados con su hoja de columna y con el total de columnas. Es la
//! misma idea que `GROUPING SETS` en SQL, resuelta en memoria.
//!
//! Este archivo tiene la `Tabla` (alta de campos y etiquetas); cada
//! submódulo agrega una responsabilidad: `datos` (tipos y claves), `arbol`,
//! `navegacion` (abrir, cerrar, ordenar), `calculo`, `vista`, `filtros`,
//! `estado` y `serializar` (JSON).

mod arbol;
mod calculo;
mod datos;
mod estado;
mod filtros;
mod mostrar_como;
mod navegacion;
mod serializar;
mod vista;

#[cfg(test)]
mod pruebas;
#[cfg(test)]
mod pruebas_mostrar_como;

use crate::fechas::{self, Granularidad};
use crate::textos::Textos;

use arbol::{Arbol, construir, podar_como, recorrer};
use calculo::Calculo;
use datos::{codigos_de, para_cada_clave, tiene_clave};

pub use arbol::Activos;
pub use datos::{Agregador, Agrupacion, Columna, Dimension, Eje, Medida};
pub use mostrar_como::{MODOS, Modo};
pub use serializar::vista_json;
pub use vista::{CeldaEncabezado, ColumnaVista, FilaVista, MedidaVista, Vista};

/// Clave de un valor vacío. Al ser la mayor posible, los vacíos quedan al final.
pub const CLAVE_NULA: i64 = i64::MAX;
/// Código de texto vacío que envía la capa web.
pub const CODIGO_NULO: u32 = u32::MAX;
/// Nombre reservado de la medida que cuenta registros.
pub const MEDIDA_RECUENTO: &str = "__recuento";

const SIN_POSICION: usize = usize::MAX;
const RAIZ: usize = 0;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum MedidaActiva {
    Recuento,
    Campo(usize),
    /// Cantidad de valores distintos de una dimensión (el `count_distinct` de Odoo).
    Distintos(usize),
}

/// El orden se guarda por ruta de claves y no por número de nodo, para que
/// sobreviva a «Expandir todo», que reconstruye los árboles.
struct Orden {
    ruta_columna: Vec<i64>,
    medida: MedidaActiva,
    modo: Modo,
    ascendente: bool,
}

pub struct Tabla {
    registros: usize,
    activos: Activos,
    dimensiones: Vec<Dimension>,
    medidas: Vec<Medida>,
    filas: Arbol,
    columnas: Arbol,
    activas: Vec<MedidaActiva>,
    /// Cómo se muestra cada medida activa (mismo largo que `activas`).
    modos: Vec<Modo>,
    orden: Option<Orden>,
    calculo: Option<Calculo>,
    /// Idioma de lo que se muestra (total, vacío, meses…).
    textos: Textos,
}

impl Tabla {
    pub fn nueva(registros: usize) -> Self {
        Self {
            registros,
            activos: Activos::todos(registros),
            dimensiones: Vec::new(),
            medidas: Vec::new(),
            filas: Arbol::nuevo(),
            columnas: Arbol::nuevo(),
            activas: Vec::new(),
            modos: Vec::new(),
            orden: None,
            calculo: None,
            textos: Textos::default(),
        }
    }

    /// Cambia el idioma de lo que se muestra; ver `Textos::aplicar`.
    pub fn definir_textos(&mut self, pares: &[&str]) -> Result<(), String> {
        let mut textos = self.textos.clone();
        textos.aplicar(pares)?;
        self.textos = textos;
        self.calculo = None;
        Ok(())
    }

    pub fn textos(&self) -> &Textos {
        &self.textos
    }

    pub fn registros(&self) -> usize {
        self.registros
    }

    fn validar_nombre(&self, nombre: &str) -> Result<(), String> {
        if nombre.is_empty() || nombre == MEDIDA_RECUENTO || nombre.contains([',', ':', '\t', '|', '\u{1e}', '\u{1f}']) {
            return Err(format!("Nombre de campo inválido: «{nombre}»."));
        }
        let repetido = self.dimensiones.iter().any(|d| d.nombre == nombre)
            || self.medidas.iter().any(|m| m.nombre == nombre);
        if repetido {
            return Err(format!("El campo «{nombre}» está repetido."));
        }
        Ok(())
    }

    pub fn agregar_dimension(&mut self, dimension: Dimension) -> Result<(), String> {
        self.validar_nombre(&dimension.nombre)?;
        let nombre = &dimension.nombre;
        let largo = match &dimension.columna {
            Columna::Texto { codigos, inicios, etiquetas } => {
                if codigos.iter().any(|&c| c != CODIGO_NULO && c as usize >= etiquetas.len()) {
                    return Err(format!("El campo «{nombre}» tiene códigos fuera del diccionario."));
                }
                match inicios {
                    None => codigos.len(),
                    Some(inicios) => {
                        let bien_formado = inicios.first() == Some(&0)
                            && inicios.last().map(|&u| u as usize) == Some(codigos.len())
                            && inicios.windows(2).all(|par| par[0] <= par[1])
                            // Crecientes y sin repetir: así cada registro cuenta una sola vez por grupo.
                            && inicios.windows(2).all(|par| {
                                let tramo = &codigos[par[0] as usize..par[1] as usize];
                                tramo.windows(2).all(|c| c[0] < c[1])
                                    && !tramo.contains(&CODIGO_NULO)
                            });
                        if !bien_formado {
                            return Err(format!("El campo «{nombre}» tiene la lista de valores mal formada."));
                        }
                        inicios.len() - 1
                    }
                }
            }
            Columna::Fecha { dias } => dias.len(),
            Columna::FechaHora { minutos } => minutos.len(),
        };
        if largo != self.registros {
            return Err(format!("El campo «{}» no tiene un valor por registro.", dimension.nombre));
        }
        self.dimensiones.push(dimension);
        Ok(())
    }

    pub fn agregar_medida(&mut self, medida: Medida) -> Result<(), String> {
        self.validar_nombre(&medida.nombre)?;
        if medida.valores.len() != self.registros {
            return Err(format!("El campo «{}» no tiene un valor por registro.", medida.nombre));
        }
        self.medidas.push(medida);
        Ok(())
    }

    fn interpretar_agrupacion(&self, texto: &str) -> Result<Agrupacion, String> {
        let (nombre, granularidad) = match texto.split_once(':') {
            Some((nombre, granularidad)) => (nombre, Some(granularidad)),
            None => (texto, None),
        };
        let dimension = self
            .dimensiones
            .iter()
            .position(|d| d.nombre == nombre)
            .ok_or_else(|| format!("No se puede agrupar por «{nombre}»: no es un campo de texto ni de fecha."))?;
        let granularidad = match (&self.dimensiones[dimension].columna, granularidad) {
            (Columna::Texto { .. }, None) => None,
            (Columna::Texto { .. }, Some(_)) => {
                return Err(format!("El campo «{nombre}» no es una fecha y no admite período."));
            }
            (_, None) => Some(Granularidad::Mes),
            (columna, Some(g)) => {
                let granularidad = Granularidad::desde_texto(g)
                    .ok_or_else(|| format!("Período desconocido: «{g}»."))?;
                if granularidad.necesita_hora() && matches!(columna, Columna::Fecha { .. }) {
                    return Err(format!("El campo «{nombre}» es una fecha sin hora."));
                }
                Some(granularidad)
            }
        };
        Ok(Agrupacion { dimension, granularidad })
    }

    fn texto_agrupacion(&self, agrupacion: Agrupacion) -> String {
        let nombre = &self.dimensiones[agrupacion.dimension].nombre;
        match agrupacion.granularidad {
            Some(g) => format!("{nombre}:{}", g.nombre()),
            None => nombre.clone(),
        }
    }

    fn interpretar_medida(&self, nombre: &str) -> Result<MedidaActiva, String> {
        if nombre == MEDIDA_RECUENTO {
            return Ok(MedidaActiva::Recuento);
        }
        if let Some(indice) = self.medidas.iter().position(|m| m.nombre == nombre) {
            return Ok(MedidaActiva::Campo(indice));
        }
        // Un campo de texto o relación usado como medida cuenta valores distintos.
        self.dimensiones
            .iter()
            .position(|d| d.nombre == nombre && matches!(d.columna, Columna::Texto { .. }))
            .map(MedidaActiva::Distintos)
            .ok_or_else(|| format!("«{nombre}» no es una medida."))
    }

    fn partes(&mut self, eje: Eje) -> (&mut Arbol, &[Dimension]) {
        let arbol = match eje {
            Eje::Filas => &mut self.filas,
            Eje::Columnas => &mut self.columnas,
        };
        (arbol, &self.dimensiones)
    }

    fn validar_nodo(arbol: &Arbol, nodo: usize) -> Result<(), String> {
        if nodo < arbol.nodos.len() { Ok(()) } else { Err(format!("El grupo {nodo} no existe.")) }
    }

    fn etiqueta_clave(&self, agrupacion: Agrupacion, clave: i64) -> String {
        if clave == CLAVE_NULA {
            return self.textos.ninguno.clone();
        }
        let granularidad = agrupacion.granularidad.unwrap_or(Granularidad::Mes);
        match &self.dimensiones[agrupacion.dimension].columna {
            Columna::Texto { etiquetas, .. } => etiquetas[clave as usize].clone(),
            Columna::Fecha { .. } | Columna::FechaHora { .. } => {
                fechas::etiqueta(clave, granularidad, &self.textos)
            }
        }
    }

    fn titulo(&self, arbol: &Arbol, nodo: usize) -> String {
        if nodo == RAIZ {
            return self.textos.total.clone();
        }
        let actual = &arbol.nodos[nodo];
        self.etiqueta_clave(arbol.niveles[actual.nivel - 1], actual.clave)
    }

    fn campo(&self, arbol: &Arbol, nodo: usize) -> Option<String> {
        if nodo == RAIZ {
            return None;
        }
        let agrupacion = arbol.niveles[arbol.nodos[nodo].nivel - 1];
        Some(self.dimensiones[agrupacion.dimension].etiqueta.clone())
    }

    /// Medida con su modo: `total` o `total:pct_total`.
    fn interpretar_medida_con_modo(&self, texto: &str) -> Result<(MedidaActiva, Modo), String> {
        let (nombre, modo) = match texto.split_once(':') {
            Some((nombre, modo)) => {
                (nombre, Modo::desde_texto(modo).ok_or_else(|| format!("Modo de mostrar desconocido: «{modo}»."))?)
            }
            None => (texto, Modo::Valor),
        };
        Ok((self.interpretar_medida(nombre)?, modo))
    }

    /// `nombre` o `nombre:modo` de una medida, esté activa o no.
    fn clave_medida(&self, medida: MedidaActiva, modo: Modo) -> String {
        let nombre = match medida {
            MedidaActiva::Recuento => MEDIDA_RECUENTO,
            MedidaActiva::Campo(indice) => &self.medidas[indice].nombre,
            MedidaActiva::Distintos(indice) => &self.dimensiones[indice].nombre,
        };
        if modo == Modo::Valor { nombre.to_string() } else { format!("{nombre}:{}", modo.clave()) }
    }

    /// Medida activa en la posición dada, con su modo.
    fn medida_vista(&self, posicion: usize) -> MedidaVista {
        let modo = self.modos[posicion];
        let (nombre, etiqueta, decimales) = match self.activas[posicion] {
            MedidaActiva::Recuento => (MEDIDA_RECUENTO.to_string(), self.textos.recuento.clone(), 0),
            MedidaActiva::Campo(indice) => {
                let medida = &self.medidas[indice];
                (medida.nombre.clone(), medida.etiqueta.clone(), medida.decimales)
            }
            MedidaActiva::Distintos(indice) => {
                let dimension = &self.dimensiones[indice];
                (dimension.nombre.clone(), dimension.etiqueta.clone(), 0)
            }
        };
        let (clave, titulo) = if modo == Modo::Valor {
            (nombre.clone(), etiqueta.clone())
        } else {
            let texto = &self.textos.modos[modo.posicion()];
            (format!("{nombre}:{}", modo.clave()), format!("{etiqueta} ({texto})"))
        };
        MedidaVista { nombre, etiqueta, decimales, modo, clave, titulo }
    }
}
