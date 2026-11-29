//! Hash rápido para los mapas del núcleo (el mismo esquema que usa el
//! compilador de Rust, «Fx»). El de la biblioteca estándar, SipHash, protege
//! contra claves elegidas para provocar colisiones, pero se llevaba más del
//! 10 % del cálculo. Acá las claves son códigos que arma la propia librería
//! (posiciones de diccionario, días, nodos) dentro de la página de quien la
//! usa: no hay un atacante del otro lado que las elija.

use std::collections::{HashMap, HashSet};
use std::hash::{BuildHasherDefault, Hasher};

const MULTIPLICADOR: u64 = 0x51_7c_c1_b7_27_22_0a_95;

#[derive(Default, Clone, Copy)]
pub struct HasherRapido {
    estado: u64,
}

impl HasherRapido {
    #[inline]
    fn mezclar(&mut self, palabra: u64) {
        self.estado = (self.estado.rotate_left(5) ^ palabra).wrapping_mul(MULTIPLICADOR);
    }
}

impl Hasher for HasherRapido {
    #[inline]
    fn write(&mut self, bytes: &[u8]) {
        let (trozos, resto) = bytes.as_chunks::<8>();
        for trozo in trozos {
            self.mezclar(u64::from_le_bytes(*trozo));
        }
        if !resto.is_empty() {
            let mut ultimo = [0u8; 8];
            ultimo[..resto.len()].copy_from_slice(resto);
            self.mezclar(u64::from_le_bytes(ultimo));
        }
    }

    #[inline]
    fn write_u8(&mut self, valor: u8) {
        self.mezclar(u64::from(valor));
    }

    #[inline]
    fn write_u32(&mut self, valor: u32) {
        self.mezclar(u64::from(valor));
    }

    #[inline]
    fn write_u64(&mut self, valor: u64) {
        self.mezclar(valor);
    }

    #[inline]
    fn write_i64(&mut self, valor: i64) {
        self.mezclar(valor as u64);
    }

    #[inline]
    fn write_usize(&mut self, valor: usize) {
        self.mezclar(valor as u64);
    }

    #[inline]
    fn finish(&self) -> u64 {
        self.estado
    }
}

pub type Construir = BuildHasherDefault<HasherRapido>;
pub type MapaRapido<K, V> = HashMap<K, V, Construir>;
pub type ConjuntoRapido<T> = HashSet<T, Construir>;

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn distingue_claves_y_textos() {
        let mut mapa: MapaRapido<i64, usize> = MapaRapido::default();
        for clave in -5000..5000 {
            mapa.insert(clave * 7919, clave as usize);
        }
        assert_eq!(mapa.len(), 10_000);
        assert_eq!(mapa.get(&(-17 * 7919)), Some(&(-17i64 as usize)));

        let rutas = [vec!["a".to_string()], vec!["ab".to_string()], vec!["a".to_string(), "b".to_string()]];
        let conjunto: ConjuntoRapido<&[String]> = rutas.iter().map(Vec::as_slice).collect();
        assert_eq!(conjunto.len(), 3);
    }
}
