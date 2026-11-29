//! Filtros: condiciones por valores o por rango, y la reconstrucción de los
//! ejes conservando lo abierto.

use crate::hash::ConjuntoRapido;

use super::*;

pub(super) enum Condicion {
    /// El registro tiene alguno de estos códigos (o está vacío, si `con_vacio`).
    Valores { dimension: usize, codigos: ConjuntoRapido<u32>, con_vacio: bool },
    /// El valor está entre `minimo` y `maximo`, ambos incluidos.
    Rango { fuente: Fuente, minimo: f64, maximo: f64 },
}

pub(super) enum Fuente {
    Numero(usize),
    Dias(usize),
    Minutos(usize),
}

/// Un límite de rango llega como entero decimal (días, minutos o números sin
/// decimales) o como los bits del `f64` en hexadecimal con «x» delante, exacto
/// y sin redondeos. Así el núcleo no carga el lector de decimales de la
/// biblioteca estándar, que pesaba más de 10 KB.
fn leer_limite(texto: &str) -> Option<f64> {
    match texto.strip_prefix('x') {
        Some(bits) if bits.len() == 16 => u64::from_str_radix(bits, 16).ok().map(f64::from_bits),
        Some(_) => None,
        None => texto.parse::<i64>().ok().map(|n| n as f64),
    }
}

pub(super) fn entero_o_nan(valor: i32) -> f64 {
    if valor == i32::MIN { f64::NAN } else { f64::from(valor) }
}

impl Tabla {
    pub(super) fn interpretar_condicion(&self, texto: &str) -> Result<Condicion, String> {
        let partes: Vec<&str> = texto.split('|').collect();
        let nombre = partes[0];
        let error = || format!("Condición de filtro inválida: «{texto}».");
        match partes.get(1).copied() {
            Some("valores") => {
                let dimension = self
                    .dimensiones
                    .iter()
                    .position(|d| d.nombre == nombre && matches!(d.columna, Columna::Texto { .. }))
                    .ok_or_else(|| format!("No se puede filtrar por valores en «{nombre}»."))?;
                let mut codigos = ConjuntoRapido::default();
                let mut con_vacio = false;
                for token in partes.get(2).copied().unwrap_or("").split(',').filter(|t| !t.is_empty()) {
                    if token == "n" {
                        con_vacio = true;
                    } else {
                        codigos.insert(token.parse::<u32>().map_err(|_| error())?);
                    }
                }
                Ok(Condicion::Valores { dimension, codigos, con_vacio })
            }
            Some("rango") => {
                let limite = |i: usize, defecto: f64| -> Result<f64, String> {
                    match partes.get(i).copied() {
                        None | Some("") => Ok(defecto),
                        Some(t) => leer_limite(t).ok_or_else(error),
                    }
                };
                let minimo = limite(2, f64::NEG_INFINITY)?;
                let maximo = limite(3, f64::INFINITY)?;
                let fuente = if let Some(i) = self.medidas.iter().position(|m| m.nombre == nombre) {
                    Fuente::Numero(i)
                } else {
                    match self.dimensiones.iter().position(|d| d.nombre == nombre) {
                        Some(i) => match self.dimensiones[i].columna {
                            Columna::Fecha { .. } => Fuente::Dias(i),
                            Columna::FechaHora { .. } => Fuente::Minutos(i),
                            Columna::Texto { .. } => {
                                return Err(format!("«{nombre}» no admite rango: filtrá por valores."));
                            }
                        },
                        None => return Err(format!("No existe el campo «{nombre}».")),
                    }
                };
                Ok(Condicion::Rango { fuente, minimo, maximo })
            }
            _ => Err(error()),
        }
    }

    pub(super) fn cumple(&self, condicion: &Condicion, registro: usize) -> bool {
        match condicion {
            Condicion::Valores { dimension, codigos, con_vacio } => {
                let propios = codigos_de(&self.dimensiones[*dimension].columna, registro);
                if propios.is_empty() {
                    *con_vacio
                } else {
                    propios.iter().any(|c| codigos.contains(c))
                }
            }
            Condicion::Rango { fuente, minimo, maximo } => {
                let valor = match *fuente {
                    Fuente::Numero(i) => self.medidas[i].valores[registro],
                    Fuente::Dias(i) | Fuente::Minutos(i) => match &self.dimensiones[i].columna {
                        Columna::Fecha { dias } => entero_o_nan(dias[registro]),
                        Columna::FechaHora { minutos } => entero_o_nan(minutos[registro]),
                        Columna::Texto { .. } => f64::NAN,
                    },
                };
                // NaN (vacío) no cumple ningún rango.
                valor >= *minimo && valor <= *maximo
            }
        }
    }

    /// Filtra con todas las condiciones a la vez y rehace los ejes dejando
    /// abierto y cerrado lo mismo que antes. Sin condiciones, quita el filtro.
    pub fn filtrar(&mut self, condiciones: &[&str]) -> Result<(), String> {
        let condiciones = condiciones
            .iter()
            .filter(|c| !c.is_empty())
            .map(|c| self.interpretar_condicion(c))
            .collect::<Result<Vec<_>, _>>()?;
        self.activos = if condiciones.is_empty() {
            Activos::todos(self.registros)
        } else {
            let lista = (0..self.registros)
                .filter(|&r| condiciones.iter().all(|c| self.cumple(c, r)))
                .collect();
            Activos { registros: self.registros, lista: Some(lista) }
        };
        for eje in [Eje::Filas, Eje::Columnas] {
            let activos = self.activos.clone();
            let (arbol, dimensiones) = self.partes(eje);
            let viejo = Arbol {
                nodos: std::mem::take(&mut arbol.nodos),
                niveles: arbol.niveles.clone(),
                hojas_de_registro: None,
            };
            construir(arbol, dimensiones, &activos);
            podar_como(arbol, RAIZ, &viejo, RAIZ);
            arbol.compactar();
        }
        self.calculo = None;
        Ok(())
    }
}
