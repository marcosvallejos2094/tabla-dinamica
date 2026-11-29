//! Escritura mínima de JSON, suficiente para la vista y los filtros.

use std::fmt::Write;

pub fn cadena(salida: &mut String, texto: &str) {
    salida.push('"');
    for caracter in texto.chars() {
        match caracter {
            '"' => salida.push_str("\\\""),
            '\\' => salida.push_str("\\\\"),
            '\n' => salida.push_str("\\n"),
            '\r' => salida.push_str("\\r"),
            '\t' => salida.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                let _ = write!(salida, "\\u{:04x}", c as u32);
            }
            c => salida.push(c),
        }
    }
    salida.push('"');
}

pub fn cadena_opcional(salida: &mut String, texto: Option<&str>) {
    match texto {
        Some(texto) => cadena(salida, texto),
        None => salida.push_str("null"),
    }
}

/// JSON no tiene NaN ni infinito: esos valores viajan como `null`.
pub fn numero(salida: &mut String, valor: Option<f64>) {
    match valor {
        Some(v) if v.is_finite() => {
            let _ = write!(salida, "{v}");
        }
        _ => salida.push_str("null"),
    }
}

pub fn entero(salida: &mut String, valor: usize) {
    let _ = write!(salida, "{valor}");
}

pub fn logico(salida: &mut String, valor: bool) {
    salida.push_str(if valor { "true" } else { "false" });
}

/// Escribe `"clave":` dejando la coma a cargo de quien llama.
pub fn clave(salida: &mut String, nombre: &str) {
    cadena(salida, nombre);
    salida.push(':');
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn escapa_comillas_y_control() {
        let mut s = String::new();
        cadena(&mut s, "a\"b\\c\nd\u{1}é");
        assert_eq!(s, r#""a\"b\\c\nd\u0001é""#);
    }

    #[test]
    fn numeros_no_finitos_son_null() {
        let mut s = String::new();
        numero(&mut s, Some(f64::NAN));
        s.push(',');
        numero(&mut s, Some(1.5));
        s.push(',');
        numero(&mut s, None);
        assert_eq!(s, "null,1.5,null");
    }
}
