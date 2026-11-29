//! Estado para guardar y restaurar: niveles, grupos abiertos por etiqueta,
//! medidas y orden. Por etiqueta, para que sirva con datos nuevos.

use crate::hash::ConjuntoRapido;

use crate::json;

use super::*;

impl Tabla {
    pub(super) fn ruta_etiquetas(&self, arbol: &Arbol, mut nodo: usize) -> Vec<String> {
        let mut ruta = Vec::new();
        while nodo != RAIZ {
            ruta.push(self.titulo(arbol, nodo));
            nodo = arbol.nodos[nodo].padre;
        }
        ruta.reverse();
        ruta
    }

    pub(super) fn buscar_por_etiquetas(&self, arbol: &Arbol, ruta: &[String]) -> Option<usize> {
        let mut nodo = RAIZ;
        for etiqueta in ruta {
            nodo = *arbol.nodos[nodo].hijos.iter().find(|&&h| self.titulo(arbol, h) == *etiqueta)?;
        }
        Some(nodo)
    }

    pub(super) fn estado_eje(&self, arbol: &Arbol, salida: &mut String) {
        salida.push('{');
        json::clave(salida, "niveles");
        salida.push('[');
        for (i, nivel) in arbol.niveles.iter().enumerate() {
            if i > 0 {
                salida.push(',');
            }
            json::cadena(salida, &self.texto_agrupacion(*nivel));
        }
        salida.push_str("],");
        json::clave(salida, "abiertos");
        salida.push('[');
        let mut primero = true;
        for nodo in 0..arbol.nodos.len() {
            if arbol.nodos[nodo].hijos.is_empty() {
                continue;
            }
            if !primero {
                salida.push(',');
            }
            primero = false;
            salida.push('[');
            for (i, etiqueta) in self.ruta_etiquetas(arbol, nodo).iter().enumerate() {
                if i > 0 {
                    salida.push(',');
                }
                json::cadena(salida, etiqueta);
            }
            salida.push(']');
        }
        salida.push_str("]}");
    }

    /// Estado para guardar y restaurar (una vista favorita): niveles,
    /// grupos abiertos por etiqueta, medidas y orden. Por etiqueta y no por
    /// código, para que sirva también con datos nuevos.
    pub fn estado(&self) -> String {
        let mut s = String::from("{");
        json::clave(&mut s, "filas");
        self.estado_eje(&self.filas, &mut s);
        s.push(',');
        json::clave(&mut s, "columnas");
        self.estado_eje(&self.columnas, &mut s);
        s.push(',');
        json::clave(&mut s, "medidas");
        s.push('[');
        for posicion in 0..self.activas.len() {
            if posicion > 0 {
                s.push(',');
            }
            json::cadena(&mut s, &self.medida_vista(posicion).clave);
        }
        s.push_str("],");
        json::clave(&mut s, "orden");
        match self.orden.as_ref().and_then(|o| Some((o, self.columnas.buscar(&o.ruta_columna)?))) {
            None => s.push_str("null"),
            Some((orden, nodo)) => {
                s.push('{');
                json::clave(&mut s, "medida");
                json::cadena(&mut s, &self.clave_medida(orden.medida, orden.modo));
                s.push(',');
                json::clave(&mut s, "sentido");
                json::cadena(&mut s, if orden.ascendente { "asc" } else { "desc" });
                s.push(',');
                json::clave(&mut s, "columna");
                s.push('[');
                for (i, etiqueta) in self.ruta_etiquetas(&self.columnas, nodo).iter().enumerate() {
                    if i > 0 {
                        s.push(',');
                    }
                    json::cadena(&mut s, etiqueta);
                }
                s.push_str("]}");
            }
        }
        s.push('}');
        s
    }

    /// Cierra todo grupo cuya ruta de etiquetas no figure entre `abiertos`.
    pub fn podar(&mut self, eje: Eje, abiertos: &[Vec<String>]) {
        let abiertos: ConjuntoRapido<&[String]> = abiertos.iter().map(Vec::as_slice).collect();
        let arbol = match eje {
            Eje::Filas => &self.filas,
            Eje::Columnas => &self.columnas,
        };
        let cerrar: Vec<usize> = (0..arbol.nodos.len())
            .filter(|&n| {
                !arbol.nodos[n].hijos.is_empty()
                    && !abiertos.contains(self.ruta_etiquetas(arbol, n).as_slice())
            })
            .collect();
        let (arbol, _) = self.partes(eje);
        for nodo in cerrar {
            arbol.nodos[nodo].hijos.clear();
            arbol.nodos[nodo].por_clave.clear();
        }
        let altura = arbol.altura(RAIZ);
        arbol.niveles.truncate(altura - 1);
        arbol.compactar();
        self.calculo = None;
    }

    /// Orden fijo por una columna dada por sus etiquetas (para restaurar).
    pub fn ordenar_por_etiquetas(
        &mut self,
        medida: &str,
        ascendente: bool,
        columna: &[String],
    ) -> Result<(), String> {
        let nodo = self
            .buscar_por_etiquetas(&self.columnas, columna)
            .ok_or_else(|| "La columna del orden ya no existe.".to_string())?;
        self.ordenar(nodo, medida, Some(ascendente))
    }
}
