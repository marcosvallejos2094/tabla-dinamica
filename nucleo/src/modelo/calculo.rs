//! Cálculo de los valores en una sola pasada sobre los registros: cada uno
//! suma en los grupos de fila que atraviesa cruzados con sus hojas de columna
//! y el total (la idea de `GROUPING SETS`, en memoria).

use crate::hash::ConjuntoRapido;

use super::*;

#[derive(Clone, Copy)]
pub(super) struct Acumulado {
    pub(super) suma: f64,
    pub(super) cantidad: u32,
    pub(super) minimo: f64,
    pub(super) maximo: f64,
}

impl Acumulado {
    const VACIO: Self =
        Self { suma: 0.0, cantidad: 0, minimo: f64::INFINITY, maximo: f64::NEG_INFINITY };

    pub(super) fn sumar(&mut self, valor: f64) {
        self.suma += valor;
        self.cantidad += 1;
        self.minimo = self.minimo.min(valor);
        self.maximo = self.maximo.max(valor);
    }

    pub(super) fn resultado(&self, agregador: Agregador) -> Option<f64> {
        if agregador == Agregador::Suma {
            return Some(self.suma);
        }
        if self.cantidad == 0 {
            return None;
        }
        Some(match agregador {
            Agregador::Suma => self.suma,
            Agregador::Promedio => self.suma / f64::from(self.cantidad),
            Agregador::Minimo => self.minimo,
            Agregador::Maximo => self.maximo,
        })
    }
}

pub(super) struct Calculo {
    /// Nodos de columna que llevan valores: las hojas y, si hay más de una, el total.
    pub(super) columnas: Vec<usize>,
    /// Nodo de columna → posición en `columnas`.
    pub(super) posicion_columna: Vec<usize>,
    /// Registros por celda (nodo de fila × columna).
    pub(super) recuento: Vec<u32>,
    /// Acumulados por celda y medida activa.
    pub(super) acumulados: Vec<Acumulado>,
    /// Medida activa → su lugar entre las de valores distintos.
    pub(super) ranura_distintos: Vec<usize>,
    pub(super) cantidad_ranuras: usize,
    /// Valores distintos vistos por celda, solo para esas medidas.
    pub(super) distintos: Vec<ConjuntoRapido<u32>>,
}

impl Calculo {
    pub(super) fn valor(
        &self,
        fila: usize,
        columna: usize,
        medida: usize,
        activas: &[MedidaActiva],
        medidas: &[Medida],
    ) -> Option<f64> {
        let celda = fila * self.columnas.len() + columna;
        let cantidad = self.recuento[celda];
        if cantidad == 0 {
            return None;
        }
        match activas[medida] {
            MedidaActiva::Recuento => Some(f64::from(cantidad)),
            MedidaActiva::Campo(indice) => self.acumulados[celda * activas.len() + medida]
                .resultado(medidas[indice].agregador),
            MedidaActiva::Distintos(_) => {
                let conjunto =
                    &self.distintos[celda * self.cantidad_ranuras + self.ranura_distintos[medida]];
                Some(conjunto.len() as f64)
            }
        }
    }
}

impl Tabla {
    pub(super) fn calcular(&mut self) {
        if self.calculo.is_some() {
            return;
        }
        let hojas = self.columnas.hojas();
        let mut columnas = hojas.clone();
        let con_total = hojas.len() > 1;
        if con_total {
            columnas.push(RAIZ);
        }
        let mut posicion_columna = vec![SIN_POSICION; self.columnas.nodos.len()];
        for (posicion, &nodo) in columnas.iter().enumerate() {
            posicion_columna[nodo] = posicion;
        }
        let total_columnas = columnas.len();
        let activas = self.activas.len();
        let celdas = self.filas.nodos.len() * total_columnas;
        let mut recuento = vec![0u32; celdas];
        let mut acumulados = vec![Acumulado::VACIO; celdas * activas];
        let posicion_total = if con_total { posicion_columna[RAIZ] } else { SIN_POSICION };

        let mut ranura_distintos = vec![SIN_POSICION; activas];
        let mut cantidad_ranuras = 0;
        for (posicion, activa) in self.activas.iter().enumerate() {
            if matches!(activa, MedidaActiva::Distintos(_)) {
                ranura_distintos[posicion] = cantidad_ranuras;
                cantidad_ranuras += 1;
            }
        }
        let mut distintos = vec![ConjuntoRapido::default(); celdas * cantidad_ranuras];

        let mut filas_registro = Vec::new();
        let mut hojas_registro = Vec::new();
        let mut destinos = Vec::new();
        let mut numeros_registro: Vec<(usize, f64)> = Vec::with_capacity(activas);
        // Con el árbol recién armado, cada registro ya sabe a qué nodo llega:
        // sus filas son ese nodo y sus antecesores. Si no, se baja por el árbol.
        let hojas_filas = self.filas.hojas_de_registro.as_deref();
        let hojas_columnas = self.columnas.hojas_de_registro.as_deref();
        for registro in self.activos.iter() {
            filas_registro.clear();
            match hojas_filas {
                Some(hojas) => {
                    let mut nodo = hojas[registro] as usize;
                    while nodo != RAIZ {
                        filas_registro.push(nodo);
                        nodo = self.filas.nodos[nodo].padre;
                    }
                    filas_registro.push(RAIZ);
                }
                None => recorrer(&self.filas, &self.dimensiones, registro, RAIZ, false, &mut filas_registro),
            }
            hojas_registro.clear();
            match hojas_columnas {
                Some(hojas) => hojas_registro.push(hojas[registro] as usize),
                None => recorrer(&self.columnas, &self.dimensiones, registro, RAIZ, true, &mut hojas_registro),
            }
            destinos.clear();
            destinos.extend(
                hojas_registro.iter().map(|&h| posicion_columna[h]).filter(|&p| p != SIN_POSICION),
            );
            // El total de columnas cuenta al registro una sola vez, aunque esté en varias hojas.
            if posicion_total != SIN_POSICION {
                destinos.push(posicion_total);
            }

            // Lo que aporta el registro se lee una vez y se suma en cada celda.
            numeros_registro.clear();
            for (posicion, activa) in self.activas.iter().enumerate() {
                if let MedidaActiva::Campo(indice) = *activa {
                    let valor = self.medidas[indice].valores[registro];
                    if !valor.is_nan() {
                        numeros_registro.push((posicion, valor));
                    }
                }
            }
            for &fila in &filas_registro {
                for &columna in &destinos {
                    let celda = fila * total_columnas + columna;
                    recuento[celda] += 1;
                    let base = celda * activas;
                    for &(posicion, valor) in &numeros_registro {
                        acumulados[base + posicion].sumar(valor);
                    }
                    if cantidad_ranuras > 0 {
                        for (posicion, activa) in self.activas.iter().enumerate() {
                            if let MedidaActiva::Distintos(dimension) = *activa {
                                let conjunto = &mut distintos
                                    [celda * cantidad_ranuras + ranura_distintos[posicion]];
                                conjunto.extend(codigos_de(&self.dimensiones[dimension].columna, registro));
                            }
                        }
                    }
                }
            }
        }
        self.calculo = Some(Calculo {
            columnas,
            posicion_columna,
            recuento,
            acumulados,
            ranura_distintos,
            cantidad_ranuras,
            distintos,
        });
    }
}
