//! Textos que la tabla muestra: total, vacío, meses, días, formato de los
//! períodos y de los modos de medida. Por defecto en español; la capa web
//! manda los de otro idioma con el comando `textos`.
//!
//! Las fechas usan plantillas con `{d}` (día), `{m}` (mes), `{a}` (año) y
//! `{n}` (número de semana o trimestre), porque cada idioma las ordena distinto:
//! «28 nov 2026», «Nov 28, 2026», «2026年11月28日».

use crate::modelo::MODOS;

#[derive(Clone, Debug, PartialEq)]
pub struct Textos {
    pub total: String,
    pub ninguno: String,
    pub recuento: String,
    pub hoja: String,
    pub meses: Vec<String>,
    pub meses_cortos: Vec<String>,
    /// De lunes a domingo.
    pub dias: Vec<String>,
    pub formato_dia: String,
    pub formato_mes: String,
    pub formato_semana: String,
    pub formato_trimestre: String,
    pub formato_parte_semana: String,
    pub formato_parte_trimestre: String,
    /// Sufijo de cada modo de medida, en el orden de `MODOS`.
    pub modos: Vec<String>,
}

fn lista(textos: &[&str]) -> Vec<String> {
    textos.iter().map(|t| t.to_string()).collect()
}

impl Default for Textos {
    fn default() -> Self {
        Self {
            total: "Total".into(),
            ninguno: "Ninguno".into(),
            recuento: "Recuento".into(),
            hoja: "Tabla dinámica".into(),
            meses: lista(&[
                "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre",
                "octubre", "noviembre", "diciembre",
            ]),
            meses_cortos: lista(&["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]),
            dias: lista(&["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]),
            formato_dia: "{d} {m} {a}".into(),
            formato_mes: "{m} {a}".into(),
            formato_semana: "S{n} {a}".into(),
            formato_trimestre: "T{n} {a}".into(),
            formato_parte_semana: "S{n}".into(),
            formato_parte_trimestre: "T{n}".into(),
            modos: MODOS.iter().map(|(_, _, texto)| texto.to_string()).collect(),
        }
    }
}

/// Rellena una plantilla de fecha.
pub fn rellenar(plantilla: &str, dia: &str, mes: &str, anio: &str, numero: &str) -> String {
    plantilla.replace("{d}", dia).replace("{m}", mes).replace("{a}", anio).replace("{n}", numero)
}

impl Textos {
    /// Aplica pares `clave=valor` (listas separadas por `|`). Lo que no venga queda como estaba.
    pub fn aplicar(&mut self, pares: &[&str]) -> Result<(), String> {
        for par in pares.iter().filter(|p| !p.is_empty()) {
            let (clave, valor) = par.split_once('=').ok_or_else(|| format!("Texto mal formado: «{par}»."))?;
            let partes = |cantidad: usize| -> Result<Vec<String>, String> {
                let valores: Vec<String> = valor.split('|').map(str::to_string).collect();
                if valores.len() == cantidad {
                    Ok(valores)
                } else {
                    Err(format!("«{clave}» necesita {cantidad} textos separados por «|»."))
                }
            };
            match clave {
                "total" => self.total = valor.into(),
                "ninguno" => self.ninguno = valor.into(),
                "recuento" => self.recuento = valor.into(),
                "hoja" => self.hoja = valor.into(),
                "meses" => self.meses = partes(12)?,
                "meses_cortos" => self.meses_cortos = partes(12)?,
                "dias" => self.dias = partes(7)?,
                "formato_dia" => self.formato_dia = valor.into(),
                "formato_mes" => self.formato_mes = valor.into(),
                "formato_semana" => self.formato_semana = valor.into(),
                "formato_trimestre" => self.formato_trimestre = valor.into(),
                "formato_parte_semana" => self.formato_parte_semana = valor.into(),
                "formato_parte_trimestre" => self.formato_parte_trimestre = valor.into(),
                "modos" => self.modos = partes(MODOS.len())?,
                otra => return Err(format!("Texto desconocido: «{otra}».")),
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn aplicar_y_validar() {
        let mut textos = Textos::default();
        textos.aplicar(&["total=Total", "ninguno=None", "formato_dia={m} {d}, {a}"]).unwrap();
        assert_eq!(textos.ninguno, "None");
        assert_eq!(rellenar(&textos.formato_dia, "28", "Nov", "2026", ""), "Nov 28, 2026");
        assert!(textos.aplicar(&["meses=uno|dos"]).is_err());
        assert!(textos.aplicar(&["inventado=x"]).is_err());
        assert!(textos.aplicar(&["sin_igual"]).is_err());
    }
}
