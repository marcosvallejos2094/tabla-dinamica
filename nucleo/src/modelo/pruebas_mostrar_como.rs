//! Pruebas de «mostrar valores como» sobre la tabla chica de cinco ventas:
//! Centro 10 + 30, Norte 20, Sur 40 y una venta sin sucursal ni monto.

use super::pruebas::{fila, tabla_de_prueba};
use super::*;

fn valores(tabla: &mut Tabla, titulo: &str) -> Vec<Option<f64>> {
    fila(&tabla.vista(), titulo).valores.clone()
}

fn aproximado(real: Option<f64>, esperado: f64) {
    let real = real.expect("se esperaba un valor");
    assert!((real - esperado).abs() < 1e-9, "{real} ≠ {esperado}");
}

#[test]
fn valor_y_porcentaje_lado_a_lado() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto,monto:pct_total").unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.medidas[1].clave, "monto:pct_total");
    assert_eq!(vista.medidas[1].titulo, "Monto (% del total)");
    // El modo no toca la etiqueta base ni la columna de valor.
    assert_eq!(vista.medidas[1].etiqueta, "Monto");
    assert_eq!(fila(&vista, "Centro").valores, [Some(40.0), Some(0.4)]);
    assert_eq!(fila(&vista, "Total").valores, [Some(100.0), Some(1.0)]);
    assert_eq!(fila(&vista, "Ninguno").valores, [Some(0.0), Some(0.0)]);
}

#[test]
fn porcentajes_de_fila_columna_y_grupo() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal,producto").unwrap();
    tabla.definir_niveles(Eje::Columnas, "producto").unwrap();
    tabla.definir_medidas("monto:pct_fila,monto:pct_columna,monto:pct_padre").unwrap();
    // Columnas: Café, Té, Total; cada una con los tres modos.
    let centro = valores(&mut tabla, "Centro");
    aproximado(centro[0], 10.0 / 40.0);
    aproximado(centro[1], 10.0 / 30.0);
    aproximado(centro[2], 10.0 / 30.0);
    aproximado(centro[8], 40.0 / 100.0);
    let vista = tabla.vista();
    // Primer «Café» es el hijo de Centro: 10 de los 40 de Centro.
    let cafe_de_centro = vista.filas.iter().find(|f| f.titulo == "Café" && f.nivel == 2).unwrap();
    aproximado(cafe_de_centro.valores[8], 10.0 / 40.0);
    aproximado(fila(&vista, "Total").valores[8], 1.0);
}

#[test]
fn acumulado_y_ranking_entre_hermanos() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto:acumulado,monto:pct_acumulado,monto:ranking").unwrap();
    // Orden natural: Centro 40, Norte 20, Sur 40, Ninguno 0.
    assert_eq!(valores(&mut tabla, "Centro"), [Some(40.0), Some(0.4), Some(1.0)]);
    assert_eq!(valores(&mut tabla, "Norte"), [Some(60.0), Some(0.6), Some(3.0)]);
    assert_eq!(valores(&mut tabla, "Sur"), [Some(100.0), Some(1.0), Some(1.0)]);
    assert_eq!(valores(&mut tabla, "Ninguno"), [Some(100.0), Some(1.0), Some(4.0)]);
    assert_eq!(valores(&mut tabla, "Total"), [Some(100.0), Some(1.0), None]);
}

#[test]
fn diferencia_y_variacion_con_la_fila_anterior() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto:dif_fila,monto:var_fila").unwrap();
    assert_eq!(valores(&mut tabla, "Centro"), [None, None]);
    assert_eq!(valores(&mut tabla, "Norte"), [Some(-20.0), Some(-0.5)]);
    assert_eq!(valores(&mut tabla, "Sur"), [Some(20.0), Some(1.0)]);
    assert_eq!(valores(&mut tabla, "Total"), [None, None]);
}

#[test]
fn comparar_con_el_periodo_anterior_en_columnas() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_niveles(Eje::Columnas, "fecha:mes").unwrap();
    tabla.definir_medidas("monto,monto:var_columna").unwrap();
    // Columnas: enero, febrero, Ninguno, Total.
    let total = valores(&mut tabla, "Total");
    assert_eq!(total[0..2], [Some(30.0), None]);
    assert_eq!(total[2..4], [Some(70.0), Some((70.0 - 30.0) / 30.0)]);
    let centro = valores(&mut tabla, "Centro");
    assert_eq!(centro[3], Some(2.0));
    // Norte no vendió en febrero: no hay variación.
    assert_eq!(valores(&mut tabla, "Norte")[3], None);
    // La columna total no tiene anterior.
    assert_eq!(total[7], None);
}

#[test]
fn ordenar_por_una_columna_con_modo_y_estado() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto,monto:ranking").unwrap();
    tabla.ordenar(RAIZ, "monto:ranking", Some(true)).unwrap();
    let titulos: Vec<_> = tabla.vista().filas.iter().skip(1).map(|f| f.titulo.clone()).collect();
    assert_eq!(titulos, ["Centro", "Sur", "Norte", "Ninguno"]);
    let estado = tabla.estado();
    assert!(estado.contains(r#""medidas":["monto","monto:ranking"]"#), "{estado}");
    assert!(estado.contains(r#""medida":"monto:ranking""#), "{estado}");
    assert!(tabla.definir_medidas("monto:inventado").is_err());
    assert!(tabla.ordenar(RAIZ, "monto:pct_total", None).is_err());
}
