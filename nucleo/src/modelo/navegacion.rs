//! Lo que hace el usuario sobre los ejes: fijar niveles y medidas, abrir,
//! cerrar, agregar un nivel, invertir, expandir todo y ordenar.

use super::*;

impl Tabla {
    /// Fija los niveles de un eje y lo deja abierto entero.
    pub fn definir_niveles(&mut self, eje: Eje, especificacion: &str) -> Result<(), String> {
        let niveles = especificacion
            .split(',')
            .map(str::trim)
            .filter(|t| !t.is_empty())
            .map(|t| self.interpretar_agrupacion(t))
            .collect::<Result<Vec<_>, _>>()?;
        let activos = self.activos.clone();
        let (arbol, dimensiones) = self.partes(eje);
        arbol.niveles = niveles;
        construir(arbol, dimensiones, &activos);
        self.calculo = None;
        Ok(())
    }

    pub fn definir_medidas(&mut self, especificacion: &str) -> Result<(), String> {
        // Una medida puede ir varias veces con modos distintos (`total`, `total:pct_total`).
        let mut activas = Vec::new();
        for texto in especificacion.split(',').map(str::trim).filter(|t| !t.is_empty()) {
            let par = self.interpretar_medida_con_modo(texto)?;
            if !activas.contains(&par) {
                activas.push(par);
            }
        }
        (self.activas, self.modos) = activas.into_iter().unzip();
        self.calculo = None;
        Ok(())
    }

    /// Abre un grupo plegado con el campo que ya tiene asignado su nivel.
    pub fn expandir(&mut self, eje: Eje, nodo: usize) -> Result<(), String> {
        let activos = self.activos.clone();
        let (arbol, dimensiones) = self.partes(eje);
        Self::validar_nodo(arbol, nodo)?;
        if !arbol.nodos[nodo].hijos.is_empty() {
            return Err("El grupo ya está abierto.".into());
        }
        let nivel = arbol.nodos[nodo].nivel;
        let Some(&agrupacion) = arbol.niveles.get(nivel) else {
            return Err("Este nivel no tiene campo de agrupación: elegí uno.".into());
        };
        // Un registro pertenece al grupo si tiene cada clave de su ruta.
        let ruta = arbol.ruta(nodo);
        let niveles_ruta = arbol.niveles[..ruta.len()].to_vec();
        for registro in activos.iter() {
            let pertenece = ruta
                .iter()
                .zip(&niveles_ruta)
                .all(|(&clave, &nivel)| tiene_clave(dimensiones, registro, nivel, clave));
            if pertenece {
                para_cada_clave(dimensiones, registro, agrupacion, |clave| {
                    arbol.agregar_hijo(nodo, clave);
                });
            }
        }
        arbol.ordenar_hijos(nodo);
        self.calculo = None;
        Ok(())
    }

    /// Abre una hoja agregando un nivel nuevo con el campo elegido.
    pub fn agrupar(&mut self, eje: Eje, nodo: usize, especificacion: &str) -> Result<(), String> {
        let agrupacion = self.interpretar_agrupacion(especificacion)?;
        let (arbol, _) = self.partes(eje);
        Self::validar_nodo(arbol, nodo)?;
        let actual = &arbol.nodos[nodo];
        if !actual.hijos.is_empty() || actual.nivel != arbol.niveles.len() {
            return Err("Solo se agrega un nivel desde un grupo del último nivel.".into());
        }
        arbol.niveles.push(agrupacion);
        self.expandir(eje, nodo)
    }

    pub fn cerrar(&mut self, eje: Eje, nodo: usize) -> Result<(), String> {
        let (arbol, _) = self.partes(eje);
        Self::validar_nodo(arbol, nodo)?;
        if arbol.nodos[nodo].hijos.is_empty() {
            return Err("El grupo ya está cerrado.".into());
        }
        arbol.nodos[nodo].hijos.clear();
        arbol.nodos[nodo].por_clave.clear();
        // Los niveles que ya no se ven en ninguna rama dejan de existir.
        let altura = arbol.altura(RAIZ);
        arbol.niveles.truncate(altura - 1);
        arbol.compactar();
        self.calculo = None;
        Ok(())
    }

    pub fn invertir(&mut self) {
        std::mem::swap(&mut self.filas, &mut self.columnas);
        self.orden = None;
        self.calculo = None;
    }

    pub fn expandir_todo(&mut self) {
        construir(&mut self.filas, &self.dimensiones, &self.activos);
        construir(&mut self.columnas, &self.dimensiones, &self.activos);
        self.calculo = None;
    }

    /// Vuelve al orden natural de los grupos.
    pub fn quitar_orden(&mut self) {
        self.orden = None;
    }

    /// Ordena las filas por una columna de medida. Sin `sentido`, cada llamada
    /// alterna (como el clic en Odoo); con `sentido` queda fijo (`default_order`).
    pub fn ordenar(
        &mut self,
        nodo_columna: usize,
        medida: &str,
        sentido: Option<bool>,
    ) -> Result<(), String> {
        Self::validar_nodo(&self.columnas, nodo_columna)?;
        let (medida, modo) = self.interpretar_medida_con_modo(medida)?;
        let visible = (0..self.activas.len()).any(|p| self.activas[p] == medida && self.modos[p] == modo);
        if !visible {
            return Err("Solo se ordena por una medida visible.".into());
        }
        let ruta_columna = self.columnas.ruta(nodo_columna);
        let ascendente = sentido.unwrap_or(match &self.orden {
            Some(o) if o.ruta_columna == ruta_columna && o.medida == medida && o.modo == modo => !o.ascendente,
            _ => true,
        });
        self.orden = Some(Orden { ruta_columna, medida, modo, ascendente });
        Ok(())
    }
}
