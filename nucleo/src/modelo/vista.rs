//! Estructura de la vista que se dibuja o exporta: encabezados de columna
//! con sus anchos y altos, filas con sus valores y el orden aplicado.

use std::cmp::Ordering;

use super::*;

pub enum CeldaEncabezado {
    Vacia {
        ancho: usize,
        alto: usize,
    },
    Grupo {
        nodo: usize,
        titulo: String,
        campo: Option<String>,
        ancho: usize,
        alto: usize,
        hoja: bool,
        plegado: bool,
    },
    Medida {
        nodo: usize,
        medida: String,
        titulo: String,
        orden: Option<bool>,
    },
}

pub struct FilaVista {
    pub nodo: usize,
    pub titulo: String,
    pub campo: Option<String>,
    pub nivel: usize,
    pub hoja: bool,
    pub plegado: bool,
    pub valores: Vec<Option<f64>>,
}

pub struct ColumnaVista {
    pub nodo: usize,
    pub medida: usize,
}

pub struct MedidaVista {
    pub nombre: String,
    pub etiqueta: String,
    pub decimales: u32,
    pub modo: Modo,
    /// `nombre` o `nombre:modo`: identifica la columna (una medida puede ir con dos modos).
    pub clave: String,
    /// Etiqueta con el modo, para el encabezado: «Venta (% del total)».
    pub titulo: String,
}

/// Todo lo que hace falta para dibujar la tabla o exportarla.
pub struct Vista {
    /// Registros que pasan el filtro.
    pub registros: usize,
    pub total_registros: usize,
    pub niveles_filas: Vec<String>,
    pub niveles_columnas: Vec<String>,
    pub medidas: Vec<MedidaVista>,
    pub encabezados: Vec<Vec<CeldaEncabezado>>,
    pub columnas: Vec<ColumnaVista>,
    pub filas: Vec<FilaVista>,
}

impl Tabla {
    pub(super) fn encabezados_columna(
        &self,
        nodo: usize,
        hojas_por_nodo: &[usize],
        salida: &mut [Vec<CeldaEncabezado>],
    ) {
        let actual = &self.columnas.nodos[nodo];
        let niveles = self.columnas.niveles.len();
        let hoja = actual.hijos.is_empty();
        salida[actual.nivel].push(CeldaEncabezado::Grupo {
            nodo,
            titulo: self.titulo(&self.columnas, nodo),
            campo: self.campo(&self.columnas, nodo),
            ancho: hojas_por_nodo[nodo] * self.activas.len(),
            // Una hoja ocupa hacia abajo las filas de los niveles que le faltan.
            alto: if hoja { niveles + 1 - actual.nivel } else { 1 },
            hoja,
            plegado: hoja && niveles > actual.nivel,
        });
        for &hijo in &actual.hijos {
            self.encabezados_columna(hijo, hojas_por_nodo, salida);
        }
    }

    /// `valores` son los mostrados por nodo de fila (ver `mostrar_como`).
    pub(super) fn filas_vista(
        &self,
        nodo: usize,
        valores: &[Vec<Option<f64>>],
        orden: Option<(usize, bool)>,
        salida: &mut Vec<FilaVista>,
    ) {
        let actual = &self.filas.nodos[nodo];
        let hoja = actual.hijos.is_empty();
        salida.push(FilaVista {
            nodo,
            titulo: self.titulo(&self.filas, nodo),
            campo: self.campo(&self.filas, nodo),
            nivel: actual.nivel,
            hoja,
            plegado: hoja && self.filas.niveles.len() > actual.nivel,
            valores: valores[nodo].clone(),
        });

        let mut hijos = actual.hijos.clone();
        if let Some((indice, ascendente)) = orden {
            let valor = |fila: usize| valores[fila][indice].unwrap_or(0.0);
            // Orden estable: ante empate se respeta el orden natural de las claves.
            hijos.sort_by(|&a, &b| {
                let comparacion = valor(a).partial_cmp(&valor(b)).unwrap_or(Ordering::Equal);
                if ascendente { comparacion } else { comparacion.reverse() }
            });
        }
        for hijo in hijos {
            self.filas_vista(hijo, valores, orden, salida);
        }
    }

    pub fn vista(&mut self) -> Vista {
        self.calcular();
        let calculo = self.calculo.as_ref().expect("cálculo recién hecho");

        let niveles = self.columnas.niveles.len();
        let alto = niveles + 1;
        let hojas_por_nodo = self.columnas.hojas_por_nodo();
        let mut encabezados: Vec<Vec<CeldaEncabezado>> = (0..alto).map(|_| Vec::new()).collect();
        encabezados[0].push(CeldaEncabezado::Vacia { ancho: 1, alto: alto + 1 });
        self.encabezados_columna(RAIZ, &hojas_por_nodo, &mut encabezados);
        if hojas_por_nodo[RAIZ] > 1 {
            encabezados[0].push(CeldaEncabezado::Vacia { ancho: self.activas.len(), alto });
        }

        let orden_columna = self.orden.as_ref().and_then(|o| {
            let nodo = self.columnas.buscar(&o.ruta_columna)?;
            Some((nodo, (o.medida, o.modo), o.ascendente))
        });
        let mut fila_medidas = Vec::new();
        let mut columnas = Vec::new();
        for &nodo in &calculo.columnas {
            for posicion in 0..self.activas.len() {
                let medida = self.medida_vista(posicion);
                let activa = (self.activas[posicion], self.modos[posicion]);
                let orden = orden_columna
                    .filter(|&(n, m, _)| n == nodo && m == activa)
                    .map(|(_, _, ascendente)| ascendente);
                // Con modo, `medida` lleva la clave (`total:pct_total`) para ordenar por esa columna.
                fila_medidas.push(CeldaEncabezado::Medida {
                    nodo,
                    medida: medida.clave,
                    titulo: medida.titulo,
                    orden,
                });
                columnas.push(ColumnaVista { nodo, medida: posicion });
            }
        }
        encabezados.push(fila_medidas);

        let cantidad = self.activas.len();
        let orden_filas = orden_columna.and_then(|(nodo, (medida, modo), ascendente)| {
            let columna = *calculo.posicion_columna.get(nodo)?;
            let posicion = (0..cantidad).position(|p| self.activas[p] == medida && self.modos[p] == modo)?;
            (columna != SIN_POSICION).then_some((columna * cantidad + posicion, ascendente))
        });
        let valores = self.valores_mostrados(calculo);
        let mut filas = Vec::new();
        self.filas_vista(RAIZ, &valores, orden_filas, &mut filas);

        Vista {
            registros: self.activos.cantidad(),
            total_registros: self.registros,
            niveles_filas: self.filas.niveles.iter().map(|&a| self.texto_agrupacion(a)).collect(),
            niveles_columnas: self
                .columnas
                .niveles
                .iter()
                .map(|&a| self.texto_agrupacion(a))
                .collect(),
            medidas: (0..self.activas.len()).map(|p| self.medida_vista(p)).collect(),
            encabezados,
            columnas,
            filas,
        }
    }
}
