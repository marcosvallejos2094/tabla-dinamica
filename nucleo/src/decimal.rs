//! Números a texto para el xlsx, sin el formateador de `f64` de la biblioteca
//! estándar: sus algoritmos (Grisu y Dragon) y tablas pesaban unos 20 KB en el
//! WebAssembly. Excel trabaja con 15 cifras significativas, así que alcanza con
//! redondear a 15: lo que escribimos es lo mismo que Excel muestra y guarda.

use std::fmt::Write;

/// Potencias de 10 exactas en `f64` (hasta 10^22 lo son).
const POTENCIAS: [f64; 23] = [
    1e0, 1e1, 1e2, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14, 1e15, 1e16, 1e17,
    1e18, 1e19, 1e20, 1e21, 1e22,
];

/// Mayor entero que un `f64` representa sin saltos (2^53).
const ENTERO_EXACTO: f64 = 9_007_199_254_740_992.0;

/// `valor × 10^n`. Entre -22 y 22 es una sola operación con potencia exacta
/// (un único redondeo); fuera de ese rango se encadena, solo para números
/// que una tabla dinámica no suele ver.
fn escalar(mut valor: f64, mut n: i32) -> f64 {
    while n > 22 {
        valor *= 1e22;
        n -= 22;
    }
    while n < -22 {
        valor /= 1e22;
        n += 22;
    }
    if n >= 0 { valor * POTENCIAS[n as usize] } else { valor / POTENCIAS[(-n) as usize] }
}

/// Las 15 cifras significativas de `a` (> 0) y la posición de la primera:
/// `a ≈ 0.c₁c₂…c₁₅ × 10^(exponente + 1)`.
fn cifras(a: f64) -> (u64, i32) {
    let mut exponente = 0;
    if a >= 1.0 {
        while exponente < 400 && a >= escalar(1.0, exponente + 1) {
            exponente += 1;
        }
    } else {
        while exponente > -400 && a < escalar(1.0, exponente) {
            exponente -= 1;
        }
    }
    let mut entero = escalar(a, 14 - exponente).round();
    // El redondeo puede llevar a 16 cifras (9,999… → 10,00…) y una potencia
    // inexacta en el límite, a 14: se corrige el exponente y se recalcula.
    if entero >= 1e15 {
        exponente += 1;
        entero = escalar(a, 14 - exponente).round();
    } else if entero < 1e14 {
        exponente -= 1;
        entero = escalar(a, 14 - exponente).round();
    }
    (entero as u64, exponente)
}

/// Escribe `valor` (finito) como número decimal válido en el XML del xlsx.
pub fn escribir(salida: &mut String, valor: f64) {
    if valor == 0.0 {
        salida.push('0');
        return;
    }
    if valor < 0.0 {
        salida.push('-');
    }
    let a = valor.abs();
    if a.fract() == 0.0 && a <= ENTERO_EXACTO {
        let _ = write!(salida, "{}", a as u64);
        return;
    }
    let (mut significativas, exponente) = cifras(a);
    let mut cantidad = 15;
    while significativas % 10 == 0 {
        significativas /= 10;
        cantidad -= 1;
    }
    let mut digitos = String::with_capacity(15);
    let _ = write!(digitos, "{significativas}");
    let enteras = exponente + 1;
    if (1..=15).contains(&enteras) {
        let enteras = enteras as usize;
        if cantidad <= enteras {
            salida.push_str(&digitos);
            salida.extend(std::iter::repeat_n('0', enteras - cantidad));
        } else {
            salida.push_str(&digitos[..enteras]);
            salida.push('.');
            salida.push_str(&digitos[enteras..]);
        }
    } else if (-6..=0).contains(&enteras) {
        salida.push_str("0.");
        salida.extend(std::iter::repeat_n('0', (-enteras) as usize));
        salida.push_str(&digitos);
    } else {
        salida.push_str(&digitos[..1]);
        if cantidad > 1 {
            salida.push('.');
            salida.push_str(&digitos[1..]);
        }
        let _ = write!(salida, "E{}{}", if exponente < 0 { '-' } else { '+' }, exponente.unsigned_abs());
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn texto(valor: f64) -> String {
        let mut s = String::new();
        escribir(&mut s, valor);
        s
    }

    #[test]
    fn casos_conocidos() {
        assert_eq!(texto(0.0), "0");
        assert_eq!(texto(-0.0), "0");
        assert_eq!(texto(12.0), "12");
        assert_eq!(texto(-2.5), "-2.5");
        assert_eq!(texto(0.1), "0.1");
        assert_eq!(texto(0.1 + 0.2), "0.3");
        assert_eq!(texto(1234.5678), "1234.5678");
        assert_eq!(texto(1_250_000.75), "1250000.75");
        assert_eq!(texto(0.000_012_5), "0.0000125");
        assert_eq!(texto(1.5e-10), "1.5E-10");
        assert_eq!(texto(9_007_199_254_740_993.0), "9007199254740992");
        assert_eq!(texto(1.234_567_890_123_456_7e20), "1.23456789012346E+20");
        assert_eq!(texto(99_999_999_999_999.99), "100000000000000");
        assert_eq!(texto(f64::MAX), "1.79769313486232E+308");
        assert_eq!(texto(5e-324), "4.94065645841247E-324");
    }

    /// Miles de valores de todas las magnitudes: el texto, leído de vuelta,
    /// coincide con el número en sus 15 cifras significativas.
    #[test]
    fn vuelve_al_mismo_numero_con_15_cifras() {
        let mut semilla: u64 = 0x2545_f491_4f6c_dd1d;
        for _ in 0..200_000 {
            semilla ^= semilla << 13;
            semilla ^= semilla >> 7;
            semilla ^= semilla << 17;
            let valor = f64::from_bits(semilla);
            if !valor.is_finite() || valor == 0.0 {
                continue;
            }
            let escrito = texto(valor);
            let leido: f64 = escrito.parse().unwrap_or_else(|_| panic!("{escrito}"));
            let error = ((leido - valor) / valor).abs();
            // Media unidad en la cifra 15 (5e-15) más unos pocos redondeos al escalar
            // los números extremos, que necesitan más de una potencia de 10.
            let tolerancia = if (1e-7..1e22).contains(&valor.abs()) { 5.0e-15 + 3e-16 } else { 6e-15 };
            assert!(error <= tolerancia, "{valor:e} → {escrito} (error {error:e})");
            // Y con montos de verdad: dos decimales salen tal cual.
            let monto = (semilla % 10_000_000_000) as f64 / 100.0;
            assert_eq!(texto(monto).parse::<f64>().unwrap(), monto, "{monto}");
        }
    }
}
