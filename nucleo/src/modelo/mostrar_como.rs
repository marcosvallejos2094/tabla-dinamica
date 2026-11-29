//! «Mostrar valores como»: cada medida activa puede verse como su valor o
//! relativa a otra celda (porcentajes, acumulado, ranking, diferencia con la
//! fila o la columna anterior). Es lo que Odoo ofrece solo en su hoja de
//! cálculo; acá va en la misma tabla.
//!
//! No cambia el cálculo: transforma los valores ya agregados. Con todas las
//! medidas en `Valor`, la salida es idéntica a la de siempre.

use super::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Modo {
    Valor,
    PctTotal,
    PctFila,
    PctColumna,
    /// Respecto del grupo que contiene a la fila (su padre).
    PctPadre,
    /// Suma de los hermanos anteriores y el propio, en el orden natural (para fechas, en el tiempo).
    Acumulado,
    PctAcumulado,
    /// 1 = el mayor entre sus hermanos; empates comparten puesto.
    Ranking,
    DifFila,
    VarFila,
    DifColumna,
    VarColumna,
}

/// Modos: `(modo, clave, texto corto para el encabezado)`. El texto largo
/// para el menú lo pone la capa web.
pub const MODOS: [(Modo, &str, &str); 12] = [
    (Modo::Valor, "valor", "valor"),
    (Modo::PctTotal, "pct_total", "% del total"),
    (Modo::PctFila, "pct_fila", "% de la fila"),
    (Modo::PctColumna, "pct_columna", "% de la columna"),
    (Modo::PctPadre, "pct_padre", "% del grupo"),
    (Modo::Acumulado, "acumulado", "acumulado"),
    (Modo::PctAcumulado, "pct_acumulado", "% acumulado"),
    (Modo::Ranking, "ranking", "ranking"),
    (Modo::DifFila, "dif_fila", "dif. con fila anterior"),
    (Modo::VarFila, "var_fila", "var. % con fila anterior"),
    (Modo::DifColumna, "dif_columna", "dif. con columna anterior"),
    (Modo::VarColumna, "var_columna", "var. % con columna anterior"),
];

impl Modo {
    pub fn desde_texto(texto: &str) -> Option<Self> {
        MODOS.iter().find(|(_, clave, _)| *clave == texto).map(|(modo, _, _)| *modo)
    }

    pub fn clave(self) -> &'static str {
        MODOS.iter().find(|(modo, _, _)| *modo == self).map_or("valor", |(_, clave, _)| clave)
    }

    /// Lugar en `MODOS` (y en la lista de textos de cada idioma).
    pub fn posicion(self) -> usize {
        MODOS.iter().position(|(modo, _, _)| *modo == self).unwrap_or(0)
    }

    /// Se muestra como porcentaje (1 = 100 %).
    pub fn es_porcentaje(self) -> bool {
        matches!(
            self,
            Modo::PctTotal | Modo::PctFila | Modo::PctColumna | Modo::PctPadre | Modo::PctAcumulado
                | Modo::VarFila | Modo::VarColumna
        )
    }
}

fn dividir(a: Option<f64>, b: Option<f64>) -> Option<f64> {
    match (a, b) {
        (Some(a), Some(b)) if b != 0.0 => Some(a / b),
        _ => None,
    }
}

fn variacion(actual: Option<f64>, anterior: Option<f64>) -> Option<f64> {
    match (actual, anterior) {
        (Some(a), Some(b)) if b != 0.0 => Some((a - b) / b.abs()),
        _ => None,
    }
}

fn diferencia(actual: Option<f64>, anterior: Option<f64>) -> Option<f64> {
    Some(actual? - anterior?)
}

impl Tabla {
    /// Valores tal como se muestran, por nodo de fila: `[columna × medida]`.
    pub(super) fn valores_mostrados(&self, calculo: &Calculo) -> Vec<Vec<Option<f64>>> {
        let medidas = self.activas.len();
        let columnas = calculo.columnas.len();
        let crudos: Vec<Vec<Option<f64>>> = (0..self.filas.nodos.len())
            .map(|fila| {
                let mut valores = Vec::with_capacity(columnas * medidas);
                for columna in 0..columnas {
                    for medida in 0..medidas {
                        valores.push(calculo.valor(fila, columna, medida, &self.activas, &self.medidas));
                    }
                }
                valores
            })
            .collect();
        if self.modos.iter().all(|&m| m == Modo::Valor) {
            return crudos;
        }
        let mut mostrados = crudos.clone();
        for (medida, &modo) in self.modos.iter().enumerate() {
            if modo == Modo::Valor {
                continue;
            }
            for columna in 0..columnas {
                let celda = |c: usize| c * medidas + medida;
                let valores = self.transformar(modo, calculo, &crudos, columna, celda(columna), &celda);
                for (fila, valor) in valores.into_iter().enumerate() {
                    mostrados[fila][celda(columna)] = valor;
                }
            }
        }
        mostrados
    }

    /// Valores de una columna de medida para todas las filas, según `modo`.
    fn transformar(
        &self,
        modo: Modo,
        calculo: &Calculo,
        crudos: &[Vec<Option<f64>>],
        columna: usize,
        indice: usize,
        celda: &dyn Fn(usize) -> usize,
    ) -> Vec<Option<f64>> {
        let filas = crudos.len();
        let valor = |fila: usize| crudos[fila][indice];
        let total_columna = calculo.posicion_columna[RAIZ];
        let mut salida = vec![None; filas];
        match modo {
            Modo::Valor => return (0..filas).map(valor).collect(),
            Modo::PctTotal => {
                let total = crudos[RAIZ][celda(total_columna)];
                (0..filas).for_each(|f| salida[f] = dividir(valor(f), total));
            }
            Modo::PctFila => {
                (0..filas).for_each(|f| salida[f] = dividir(valor(f), crudos[f][celda(total_columna)]));
            }
            Modo::PctColumna => {
                (0..filas).for_each(|f| salida[f] = dividir(valor(f), valor(RAIZ)));
            }
            Modo::PctPadre => {
                for f in 0..filas {
                    let padre = if f == RAIZ { RAIZ } else { self.filas.nodos[f].padre };
                    salida[f] = dividir(valor(f), valor(padre));
                }
            }
            Modo::Acumulado | Modo::PctAcumulado => {
                salida[RAIZ] = if modo == Modo::Acumulado { valor(RAIZ) } else { dividir(valor(RAIZ), valor(RAIZ)) };
                for (padre, nodo) in self.filas.nodos.iter().enumerate() {
                    let mut suma = 0.0;
                    for &hijo in &nodo.hijos {
                        suma += valor(hijo).unwrap_or(0.0);
                        let acumulado = valor(hijo).map(|_| suma);
                        salida[hijo] = if modo == Modo::Acumulado { acumulado } else { dividir(acumulado, valor(padre)) };
                    }
                }
            }
            Modo::Ranking => {
                for nodo in &self.filas.nodos {
                    let mut hermanos: Vec<(usize, f64)> = nodo
                        .hijos
                        .iter()
                        .filter_map(|&h| valor(h).map(|v| (h, v)))
                        .collect();
                    hermanos.sort_by(|a, b| b.1.total_cmp(&a.1));
                    // Ranking de competencia: 1, 2, 2, 4.
                    for (i, &(hijo, v)) in hermanos.iter().enumerate() {
                        let puesto = hermanos.iter().take(i).filter(|&&(_, otro)| otro > v).count() + 1;
                        salida[hijo] = Some(puesto as f64);
                    }
                }
            }
            Modo::DifFila | Modo::VarFila => {
                for nodo in &self.filas.nodos {
                    for par in nodo.hijos.windows(2) {
                        let (anterior, actual) = (valor(par[0]), valor(par[1]));
                        salida[par[1]] =
                            if modo == Modo::DifFila { diferencia(actual, anterior) } else { variacion(actual, anterior) };
                    }
                }
            }
            Modo::DifColumna | Modo::VarColumna => {
                let Some(anterior) = self.columna_anterior(calculo, columna) else { return salida };
                for f in 0..filas {
                    let (actual, previo) = (valor(f), crudos[f][celda(anterior)]);
                    salida[f] = if modo == Modo::DifColumna { diferencia(actual, previo) } else { variacion(actual, previo) };
                }
            }
        }
        salida
    }

    /// Columna de valores del hermano anterior (el período anterior, si es una fecha).
    fn columna_anterior(&self, calculo: &Calculo, columna: usize) -> Option<usize> {
        let nodo = calculo.columnas[columna];
        if nodo == RAIZ {
            return None;
        }
        let hermanos = &self.columnas.nodos[self.columnas.nodos[nodo].padre].hijos;
        let posicion = hermanos.iter().position(|&h| h == nodo)?;
        let anterior = *hermanos.get(posicion.checked_sub(1)?)?;
        let columna = calculo.posicion_columna[anterior];
        (columna != SIN_POSICION).then_some(columna)
    }
}
