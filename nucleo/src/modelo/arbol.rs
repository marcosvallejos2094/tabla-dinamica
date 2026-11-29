//! Árbol de grupos de un eje: cómo se arma con los registros, cómo se
//! recorre y cómo se poda para conservar lo abierto.

use crate::hash::MapaRapido;

use super::*;

pub(super) struct Nodo {
    pub(super) nivel: usize,
    pub(super) clave: i64,
    pub(super) padre: usize,
    pub(super) hijos: Vec<usize>,
    pub(super) por_clave: MapaRapido<i64, usize>,
}

impl Nodo {
    pub(super) fn nuevo(nivel: usize, clave: i64, padre: usize) -> Self {
        Self { nivel, clave, padre, hijos: Vec::new(), por_clave: MapaRapido::default() }
    }
}

pub(super) struct Arbol {
    /// Quien cambie hijos de un nodo desde afuera tiene que llamar después a
    /// `compactar` (así lo hacen cerrar, podar y restaurar): eso descarta
    /// también `hojas_de_registro`.
    pub(super) nodos: Vec<Nodo>,
    pub(super) niveles: Vec<Agrupacion>,
    /// Nodo al que llega cada registro (por número de registro), guardado al
    /// armar el árbol entero. El cálculo lo usa para no volver a bajar por el
    /// árbol con cada registro. Solo existe si cada registro llega a un único
    /// nodo (sin campos de varios valores) y mientras el árbol no cambie.
    pub(super) hojas_de_registro: Option<Vec<u32>>,
}

impl Arbol {
    pub(super) fn nuevo() -> Self {
        Self { nodos: vec![Nodo::nuevo(0, CLAVE_NULA, RAIZ)], niveles: Vec::new(), hojas_de_registro: None }
    }

    pub(super) fn vaciar(&mut self) {
        self.nodos.clear();
        self.nodos.push(Nodo::nuevo(0, CLAVE_NULA, RAIZ));
        self.hojas_de_registro = None;
    }

    pub(super) fn agregar_hijo(&mut self, padre: usize, clave: i64) -> usize {
        if let Some(&hijo) = self.nodos[padre].por_clave.get(&clave) {
            return hijo;
        }
        self.hojas_de_registro = None;
        let id = self.nodos.len();
        let nivel = self.nodos[padre].nivel + 1;
        self.nodos.push(Nodo::nuevo(nivel, clave, padre));
        self.nodos[padre].hijos.push(id);
        self.nodos[padre].por_clave.insert(clave, id);
        id
    }

    pub(super) fn ordenar_hijos(&mut self, nodo: usize) {
        let mut hijos = std::mem::take(&mut self.nodos[nodo].hijos);
        hijos.sort_by_key(|&hijo| self.nodos[hijo].clave);
        self.nodos[nodo].hijos = hijos;
    }

    pub(super) fn altura(&self, nodo: usize) -> usize {
        1 + self.nodos[nodo].hijos.iter().map(|&h| self.altura(h)).max().unwrap_or(0)
    }

    pub(super) fn hojas(&self) -> Vec<usize> {
        let mut hojas = Vec::new();
        let mut pila = vec![RAIZ];
        while let Some(nodo) = pila.pop() {
            let hijos = &self.nodos[nodo].hijos;
            if hijos.is_empty() {
                hojas.push(nodo);
            } else {
                pila.extend(hijos.iter().rev());
            }
        }
        hojas
    }

    /// Cantidad de hojas debajo de cada nodo (un nodo hoja cuenta 1).
    pub(super) fn hojas_por_nodo(&self) -> Vec<usize> {
        let mut cuentas = vec![0; self.nodos.len()];
        // Los hijos siempre tienen número mayor que su padre, así que alcanza
        // con recorrer del final al principio.
        for nodo in (0..self.nodos.len()).rev() {
            let hijos = &self.nodos[nodo].hijos;
            cuentas[nodo] =
                if hijos.is_empty() { 1 } else { hijos.iter().map(|&h| cuentas[h]).sum() };
        }
        cuentas
    }

    pub(super) fn ruta(&self, mut nodo: usize) -> Vec<i64> {
        let mut ruta = Vec::new();
        while nodo != RAIZ {
            ruta.push(self.nodos[nodo].clave);
            nodo = self.nodos[nodo].padre;
        }
        ruta.reverse();
        ruta
    }

    pub(super) fn buscar(&self, ruta: &[i64]) -> Option<usize> {
        let mut nodo = RAIZ;
        for clave in ruta {
            nodo = *self.nodos[nodo].por_clave.get(clave)?;
        }
        Some(nodo)
    }

    /// Descarta los nodos que quedaron sueltos al cerrar un grupo.
    pub(super) fn compactar(&mut self) {
        fn copiar(viejos: &[Nodo], viejo: usize, padre: usize, nuevos: &mut Vec<Nodo>) -> usize {
            let id = nuevos.len();
            let original = &viejos[viejo];
            nuevos.push(Nodo::nuevo(original.nivel, original.clave, padre));
            for &hijo in &original.hijos {
                let nuevo_hijo = copiar(viejos, hijo, id, nuevos);
                nuevos[id].hijos.push(nuevo_hijo);
                nuevos[id].por_clave.insert(viejos[hijo].clave, nuevo_hijo);
            }
            id
        }
        self.hojas_de_registro = None;
        let viejos = std::mem::take(&mut self.nodos);
        let mut nuevos = Vec::with_capacity(viejos.len());
        copiar(&viejos, RAIZ, RAIZ, &mut nuevos);
        self.nodos = nuevos;
    }
}

pub(super) fn insertar(arbol: &mut Arbol, dimensiones: &[Dimension], registro: usize, nodo: usize) {
    let Some(&agrupacion) = arbol.niveles.get(arbol.nodos[nodo].nivel) else { return };
    para_cada_clave(dimensiones, registro, agrupacion, |clave| {
        let hijo = arbol.agregar_hijo(nodo, clave);
        insertar(arbol, dimensiones, registro, hijo);
    });
}

/// Registros que pasan el filtro. Sin filtro son todos y no se guarda lista.
#[derive(Clone)]
pub struct Activos {
    pub(super) registros: usize,
    pub(super) lista: Option<Vec<usize>>,
}

impl Activos {
    pub(super) fn todos(registros: usize) -> Self {
        Self { registros, lista: None }
    }

    pub(super) fn cantidad(&self) -> usize {
        self.lista.as_ref().map_or(self.registros, Vec::len)
    }

    pub(super) fn iter(&self) -> impl Iterator<Item = usize> + '_ {
        let (rango, lista) = match &self.lista {
            None => (0..self.registros, None),
            Some(lista) => (0..0, Some(lista.iter().copied())),
        };
        rango.chain(lista.into_iter().flatten())
    }
}

/// Deja cerrado en `nuevo` lo que estaba cerrado en `viejo`, y cerrados los
/// grupos que no existían, comparando por clave.
pub(super) fn podar_como(nuevo: &mut Arbol, nodo_nuevo: usize, viejo: &Arbol, nodo_viejo: usize) {
    if viejo.nodos[nodo_viejo].hijos.is_empty() {
        nuevo.nodos[nodo_nuevo].hijos.clear();
        nuevo.nodos[nodo_nuevo].por_clave.clear();
        return;
    }
    for hijo in nuevo.nodos[nodo_nuevo].hijos.clone() {
        let clave = nuevo.nodos[hijo].clave;
        match viejo.nodos[nodo_viejo].por_clave.get(&clave) {
            Some(&hijo_viejo) => podar_como(nuevo, hijo, viejo, hijo_viejo),
            None => {
                nuevo.nodos[hijo].hijos.clear();
                nuevo.nodos[hijo].por_clave.clear();
            }
        }
    }
}

/// Arma el árbol abierto en todos sus niveles, como al cargar la vista.
pub(super) fn construir(arbol: &mut Arbol, dimensiones: &[Dimension], activos: &Activos) {
    arbol.vaciar();
    let un_valor = arbol.niveles.iter().all(|nivel| {
        !matches!(dimensiones[nivel.dimension].columna, Columna::Texto { inicios: Some(_), .. })
    });
    if un_valor {
        // Cada registro baja por un solo camino: se arma iterando y se anota
        // dónde termina.
        let mut hojas = vec![u32::MAX; activos.registros];
        for registro in activos.iter() {
            let mut nodo = RAIZ;
            for nivel in 0..arbol.niveles.len() {
                let agrupacion = arbol.niveles[nivel];
                let mut clave = CLAVE_NULA;
                para_cada_clave(dimensiones, registro, agrupacion, |k| clave = k);
                nodo = arbol.agregar_hijo(nodo, clave);
            }
            hojas[registro] = nodo as u32;
        }
        arbol.hojas_de_registro = Some(hojas);
    } else {
        for registro in activos.iter() {
            insertar(arbol, dimensiones, registro, RAIZ);
        }
    }
    // Ordenar cambia el orden de los hijos, no los números de nodo.
    for nodo in 0..arbol.nodos.len() {
        arbol.ordenar_hijos(nodo);
    }
}

/// Nodos a los que llega el registro bajando desde `nodo`: todos, o solo las
/// hojas. Con campos de varios valores pueden ser varias ramas.
pub(super) fn recorrer(
    arbol: &Arbol,
    dimensiones: &[Dimension],
    registro: usize,
    nodo: usize,
    solo_hojas: bool,
    salida: &mut Vec<usize>,
) {
    let actual = &arbol.nodos[nodo];
    if actual.hijos.is_empty() {
        salida.push(nodo);
        return;
    }
    if !solo_hojas {
        salida.push(nodo);
    }
    para_cada_clave(dimensiones, registro, arbol.niveles[actual.nivel], |clave| {
        // Los hijos salen de los mismos registros: la clave siempre está.
        if let Some(&hijo) = actual.por_clave.get(&clave) {
            recorrer(arbol, dimensiones, registro, hijo, solo_hojas, salida);
        }
    });
}
