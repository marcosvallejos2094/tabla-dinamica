//! Fechas como días desde 1970-01-01 y su agrupación.
//!
//! Se trabaja con días enteros (o minutos de reloj local) y no con marcas de
//! tiempo para que el agrupamiento no dependa de la zona horaria.
//!
//! Hay dos maneras de agrupar, como en el pivot de la hoja de cálculo de Odoo:
//! - **Línea de tiempo**: el período lleva su año (`mes` = «noviembre 2026»).
//! - **Parte de la fecha**: sin año, para comparar entre años
//!   (`numero_mes` = «noviembre» de todos los años; `hora` = 14:00 de todos los días).

use crate::modelo::CLAVE_NULA;
use crate::textos::{Textos, rellenar};

/// Valor que usa la capa web para una fecha vacía.
pub const DIA_NULO: i32 = i32::MIN;
/// Valor que usa la capa web para una fecha y hora vacía.
pub const MINUTO_NULO: i32 = i32::MIN;
const MINUTOS_POR_DIA: i64 = 1440;

/// Cómo se agrupa una fecha. Los nombres de texto siguen a Odoo traducido:
/// `mes` es el `month` de Odoo («Mes y año») y `numero_mes` su `month_number` («Mes»).
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Granularidad {
    // Línea de tiempo.
    Anio,
    Trimestre,
    Mes,
    Semana,
    Dia,
    /// Día y hora: solo para fecha y hora.
    DiaHora,
    // Partes de la fecha, sin año.
    NumeroTrimestre,
    NumeroMes,
    NumeroSemana,
    DiaMes,
    DiaSemana,
    /// Hora del día (00:00 a 23:00): solo para fecha y hora.
    Hora,
}

impl Granularidad {
    pub fn desde_texto(texto: &str) -> Option<Self> {
        Some(match texto {
            "anio" | "año" => Self::Anio,
            "trimestre" => Self::Trimestre,
            "mes" => Self::Mes,
            "semana" => Self::Semana,
            "dia" | "día" => Self::Dia,
            "dia_hora" => Self::DiaHora,
            "numero_trimestre" => Self::NumeroTrimestre,
            "numero_mes" => Self::NumeroMes,
            "numero_semana" => Self::NumeroSemana,
            "dia_mes" => Self::DiaMes,
            "dia_semana" => Self::DiaSemana,
            "hora" => Self::Hora,
            _ => return None,
        })
    }

    pub fn nombre(self) -> &'static str {
        match self {
            Self::Anio => "anio",
            Self::Trimestre => "trimestre",
            Self::Mes => "mes",
            Self::Semana => "semana",
            Self::Dia => "dia",
            Self::DiaHora => "dia_hora",
            Self::NumeroTrimestre => "numero_trimestre",
            Self::NumeroMes => "numero_mes",
            Self::NumeroSemana => "numero_semana",
            Self::DiaMes => "dia_mes",
            Self::DiaSemana => "dia_semana",
            Self::Hora => "hora",
        }
    }

    /// Parte de la fecha sin año: no tiene un rango de fechas, tiene un número.
    pub fn es_parte(self) -> bool {
        matches!(
            self,
            Self::NumeroTrimestre | Self::NumeroMes | Self::NumeroSemana | Self::DiaMes | Self::DiaSemana | Self::Hora
        )
    }

    /// Solo tiene sentido con fecha y hora.
    pub fn necesita_hora(self) -> bool {
        matches!(self, Self::DiaHora | Self::Hora)
    }
}

/// Convierte días desde 1970-01-01 en (año, mes, día) del calendario gregoriano.
pub fn civil_desde_dias(dias: i64) -> (i64, u32, u32) {
    let z = dias + 719_468;
    let era = z.div_euclid(146_097);
    let dia_de_era = z - era * 146_097;
    let anio_de_era =
        (dia_de_era - dia_de_era / 1460 + dia_de_era / 36_524 - dia_de_era / 146_096) / 365;
    let dia_del_anio = dia_de_era - (365 * anio_de_era + anio_de_era / 4 - anio_de_era / 100);
    let mes_desde_marzo = (5 * dia_del_anio + 2) / 153;
    let dia = dia_del_anio - (153 * mes_desde_marzo + 2) / 5 + 1;
    let mes = if mes_desde_marzo < 10 { mes_desde_marzo + 3 } else { mes_desde_marzo - 9 };
    let anio = anio_de_era + era * 400 + i64::from(mes <= 2);
    (anio, mes as u32, dia as u32)
}

/// Inversa de [`civil_desde_dias`].
pub fn dias_desde_civil(anio: i64, mes: u32, dia: u32) -> i64 {
    let anio = if mes <= 2 { anio - 1 } else { anio };
    let era = anio.div_euclid(400);
    let anio_de_era = anio - era * 400;
    let mes = i64::from(mes);
    let mes_desde_marzo = if mes > 2 { mes - 3 } else { mes + 9 };
    let dia_del_anio = (153 * mes_desde_marzo + 2) / 5 + i64::from(dia) - 1;
    let dia_de_era = anio_de_era * 365 + anio_de_era / 4 - anio_de_era / 100 + dia_del_anio;
    era * 146_097 + dia_de_era - 719_468
}

/// 0 = lunes … 6 = domingo. El 1970-01-01 fue jueves.
fn dia_de_semana(dias: i64) -> i64 {
    (dias + 3).rem_euclid(7)
}

/// Semana ISO 8601: (año al que pertenece, número). La numera el año de su jueves.
fn semana_iso(dias: i64) -> (i64, i64) {
    let jueves = dias - dia_de_semana(dias) + 3;
    let (anio, _, _) = civil_desde_dias(jueves);
    (anio, (jueves - dias_desde_civil(anio, 1, 1)) / 7 + 1)
}

/// Clave ordenable del grupo al que pertenece la fecha.
pub fn clave(dias: i32, granularidad: Granularidad) -> i64 {
    if dias == DIA_NULO {
        return CLAVE_NULA;
    }
    clave_dias(i64::from(dias), granularidad)
}

/// Clave del grupo de una fecha y hora local, en minutos desde 1970-01-01 00:00.
pub fn clave_minutos(minutos: i32, granularidad: Granularidad) -> i64 {
    if minutos == MINUTO_NULO {
        return CLAVE_NULA;
    }
    let minutos = i64::from(minutos);
    match granularidad {
        Granularidad::DiaHora => minutos.div_euclid(60),
        Granularidad::Hora => minutos.div_euclid(60).rem_euclid(24),
        otra => clave_dias(minutos.div_euclid(MINUTOS_POR_DIA), otra),
    }
}

/// En la línea de tiempo la clave crece con el tiempo; en las partes es el
/// número natural de la parte (mes 1 a 12, día de la semana 1 = lunes…).
fn clave_dias(dias: i64, granularidad: Granularidad) -> i64 {
    let (anio, mes, dia) = civil_desde_dias(dias);
    let mes = i64::from(mes);
    match granularidad {
        Granularidad::Anio => anio,
        Granularidad::Trimestre => anio * 4 + (mes - 1) / 3,
        Granularidad::Mes => anio * 12 + mes - 1,
        Granularidad::Semana => dias - dia_de_semana(dias),
        // Una fecha sin hora no se agrupa por hora: se valida antes de llegar acá.
        Granularidad::Dia | Granularidad::DiaHora | Granularidad::Hora => dias,
        Granularidad::NumeroTrimestre => (mes - 1) / 3 + 1,
        Granularidad::NumeroMes => mes,
        Granularidad::NumeroSemana => semana_iso(dias).1,
        Granularidad::DiaMes => i64::from(dia),
        Granularidad::DiaSemana => dia_de_semana(dias) + 1,
    }
}

fn siguiente_mes(anio: i64, mes: u32) -> (i64, u32) {
    if mes == 12 { (anio + 1, 1) } else { (anio, mes + 1) }
}

/// Primer y último día (inclusive) de un período de la línea de tiempo.
/// Las partes de la fecha no son un rango: devuelven `None`.
pub fn rango(clave: i64, granularidad: Granularidad) -> Option<(i64, i64)> {
    Some(match granularidad {
        Granularidad::Dia | Granularidad::DiaHora => (clave, clave),
        Granularidad::Semana => (clave, clave + 6),
        Granularidad::Mes => {
            let anio = clave.div_euclid(12);
            let mes = clave.rem_euclid(12) as u32 + 1;
            let (anio_sig, mes_sig) = siguiente_mes(anio, mes);
            (dias_desde_civil(anio, mes, 1), dias_desde_civil(anio_sig, mes_sig, 1) - 1)
        }
        Granularidad::Trimestre => {
            let anio = clave.div_euclid(4);
            let mes = clave.rem_euclid(4) as u32 * 3 + 1;
            let (anio_sig, mes_sig) = if mes == 10 { (anio + 1, 1) } else { (anio, mes + 3) };
            (dias_desde_civil(anio, mes, 1), dias_desde_civil(anio_sig, mes_sig, 1) - 1)
        }
        Granularidad::Anio => (dias_desde_civil(clave, 1, 1), dias_desde_civil(clave + 1, 1, 1) - 1),
        _ => return None,
    })
}

/// Inicio (incluido) y fin (excluido) en minutos de un período de fecha y hora.
pub fn rango_minutos(clave: i64, granularidad: Granularidad) -> Option<(i64, i64)> {
    match granularidad {
        Granularidad::DiaHora => Some((clave * 60, clave * 60 + 60)),
        otra => {
            let (desde, hasta) = rango(clave, otra)?;
            Some((desde * MINUTOS_POR_DIA, (hasta + 1) * MINUTOS_POR_DIA))
        }
    }
}

/// Texto que ve el usuario para el grupo, en el idioma de `textos`.
pub fn etiqueta(clave: i64, granularidad: Granularidad, textos: &Textos) -> String {
    let mes = |indice: i64| textos.meses[indice as usize].as_str();
    match granularidad {
        Granularidad::Anio => clave.to_string(),
        Granularidad::Trimestre => {
            let numero = (clave.rem_euclid(4) + 1).to_string();
            rellenar(&textos.formato_trimestre, "", "", &clave.div_euclid(4).to_string(), &numero)
        }
        Granularidad::Mes => {
            rellenar(&textos.formato_mes, "", mes(clave.rem_euclid(12)), &clave.div_euclid(12).to_string(), "")
        }
        Granularidad::Semana => {
            let (anio, numero) = semana_iso(clave);
            rellenar(&textos.formato_semana, "", "", &anio.to_string(), &numero.to_string())
        }
        Granularidad::Dia => {
            let (anio, mes_numero, dia) = civil_desde_dias(clave);
            let corto = &textos.meses_cortos[mes_numero as usize - 1];
            rellenar(&textos.formato_dia, &dia.to_string(), corto, &anio.to_string(), "")
        }
        Granularidad::DiaHora => {
            let dia = etiqueta(clave.div_euclid(24), Granularidad::Dia, textos);
            format!("{dia} {:02}:00", clave.rem_euclid(24))
        }
        Granularidad::NumeroTrimestre => rellenar(&textos.formato_parte_trimestre, "", "", "", &clave.to_string()),
        Granularidad::NumeroMes => mes(clave - 1).to_string(),
        Granularidad::NumeroSemana => rellenar(&textos.formato_parte_semana, "", "", "", &clave.to_string()),
        Granularidad::DiaMes => clave.to_string(),
        Granularidad::DiaSemana => textos.dias[(clave - 1) as usize].clone(),
        Granularidad::Hora => format!("{clave:02}:00"),
    }
}

/// Fecha en formato ISO `AAAA-MM-DD`.
pub fn iso(dias: i64) -> String {
    let (anio, mes, dia) = civil_desde_dias(dias);
    format!("{anio:04}-{mes:02}-{dia:02}")
}

/// Fecha y hora local en formato ISO `AAAA-MM-DDTHH:MM`.
pub fn iso_minutos(minutos: i64) -> String {
    let resto = minutos.rem_euclid(MINUTOS_POR_DIA);
    format!("{}T{:02}:{:02}", iso(minutos.div_euclid(MINUTOS_POR_DIA)), resto / 60, resto % 60)
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn dia(anio: i64, mes: u32, d: u32) -> i32 {
        dias_desde_civil(anio, mes, d) as i32
    }

    fn texto(dias: i32, g: Granularidad) -> String {
        etiqueta(clave(dias, g), g, &Textos::default())
    }

    #[test]
    fn ida_y_vuelta_del_calendario() {
        for dias in -800_000..800_000 {
            let (a, m, d) = civil_desde_dias(dias);
            assert_eq!(dias_desde_civil(a, m, d), dias);
        }
        assert_eq!(civil_desde_dias(0), (1970, 1, 1));
        assert_eq!(iso(dias_desde_civil(2026, 11, 28)), "2026-11-28");
    }

    #[test]
    fn linea_de_tiempo() {
        let d = dia(2026, 11, 28);
        assert_eq!(texto(d, Granularidad::Dia), "28 nov 2026");
        assert_eq!(texto(d, Granularidad::Semana), "S48 2026");
        assert_eq!(texto(d, Granularidad::Mes), "noviembre 2026");
        assert_eq!(texto(d, Granularidad::Trimestre), "T4 2026");
        assert_eq!(texto(d, Granularidad::Anio), "2026");
    }

    #[test]
    fn partes_de_la_fecha_juntan_anios_distintos() {
        let (a, b) = (dia(2025, 11, 3), dia(2026, 11, 28));
        for g in [Granularidad::NumeroMes, Granularidad::NumeroTrimestre] {
            assert_eq!(clave(a, g), clave(b, g), "{g:?}");
        }
        assert_eq!(texto(b, Granularidad::NumeroMes), "noviembre");
        assert_eq!(texto(b, Granularidad::NumeroTrimestre), "T4");
        assert_eq!(texto(b, Granularidad::NumeroSemana), "S48");
        assert_eq!(texto(b, Granularidad::DiaMes), "28");
        // 2026-11-28 es sábado; las claves de día de la semana van de 1 (lunes) a 7.
        assert_eq!(texto(b, Granularidad::DiaSemana), "sábado");
        assert_eq!(clave(dia(2026, 11, 23), Granularidad::DiaSemana), 1);
        assert_eq!(clave(dia(2026, 11, 29), Granularidad::DiaSemana), 7);
        // El orden de las claves es el natural: enero antes que diciembre.
        assert!(clave(dia(2026, 1, 1), Granularidad::NumeroMes) < clave(dia(2025, 12, 1), Granularidad::NumeroMes));
        assert_eq!(rango(clave(b, Granularidad::NumeroMes), Granularidad::NumeroMes), None);
    }

    #[test]
    fn semana_iso_en_el_cambio_de_anio() {
        // 2024-12-30 es lunes y ya pertenece a la semana 1 de 2025.
        assert_eq!(texto(dia(2024, 12, 31), Granularidad::Semana), "S1 2025");
        assert_eq!(texto(dia(2024, 12, 31), Granularidad::NumeroSemana), "S1");
        // 2021-01-03 es domingo de la semana 53 de 2020.
        assert_eq!(texto(dia(2021, 1, 3), Granularidad::Semana), "S53 2020");
    }

    #[test]
    fn rangos_inclusivos() {
        let iso_rango = |d: i32, g| {
            let (desde, hasta) = rango(clave(d, g), g).unwrap();
            (iso(desde), iso(hasta))
        };
        assert_eq!(iso_rango(dia(2024, 2, 10), Granularidad::Mes), ("2024-02-01".into(), "2024-02-29".into()));
        assert_eq!(iso_rango(dia(2024, 2, 10), Granularidad::Trimestre), ("2024-01-01".into(), "2024-03-31".into()));
        assert_eq!(iso_rango(dia(2026, 11, 15), Granularidad::Trimestre), ("2026-10-01".into(), "2026-12-31".into()));
        assert_eq!(iso_rango(dia(2026, 11, 15), Granularidad::Semana), ("2026-11-09".into(), "2026-11-15".into()));
    }

    #[test]
    fn fecha_vacia() {
        assert_eq!(clave(DIA_NULO, Granularidad::Mes), CLAVE_NULA);
        assert_eq!(clave_minutos(MINUTO_NULO, Granularidad::Hora), CLAVE_NULA);
    }

    #[test]
    fn fecha_y_hora() {
        let minutos = (dias_desde_civil(2026, 11, 28) * 1440 + 14 * 60 + 35) as i32;
        let dia_hora = clave_minutos(minutos, Granularidad::DiaHora);
        assert_eq!(etiqueta(dia_hora, Granularidad::DiaHora, &Textos::default()), "28 nov 2026 14:00");
        let (desde, antes) = rango_minutos(dia_hora, Granularidad::DiaHora).unwrap();
        assert_eq!((iso_minutos(desde), iso_minutos(antes)), ("2026-11-28T14:00".into(), "2026-11-28T15:00".into()));

        // La hora del día junta las 14 de todos los días, como `hour_number` de Odoo.
        let otro_dia = (dias_desde_civil(2025, 3, 2) * 1440 + 14 * 60 + 5) as i32;
        assert_eq!(clave_minutos(minutos, Granularidad::Hora), 14);
        assert_eq!(clave_minutos(otro_dia, Granularidad::Hora), 14);
        assert_eq!(etiqueta(14, Granularidad::Hora, &Textos::default()), "14:00");
        assert_eq!(rango_minutos(14, Granularidad::Hora), None);

        let mes = clave_minutos(minutos, Granularidad::Mes);
        assert_eq!(etiqueta(mes, Granularidad::Mes, &Textos::default()), "noviembre 2026");
        let (desde, antes) = rango_minutos(mes, Granularidad::Mes).unwrap();
        assert_eq!((iso_minutos(desde), iso_minutos(antes)), ("2026-11-01T00:00".into(), "2026-12-01T00:00".into()));
        // Minutos antes de 1970 también caen en la hora correcta.
        assert_eq!(iso_minutos(-1), "1969-12-31T23:59");
        assert_eq!(clave_minutos(-1, Granularidad::Hora), 23);
    }
}
