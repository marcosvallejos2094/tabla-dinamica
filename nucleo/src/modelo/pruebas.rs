//! Pruebas del modelo con una tabla chica de cinco ventas.

use super::*;

/// Cinco ventas: sucursal, producto, fecha y monto.
pub(super) fn tabla_de_prueba() -> Tabla {
    let mut tabla = Tabla::nueva(5);
    tabla
        .agregar_dimension(Dimension {
            nombre: "sucursal".into(),
            etiqueta: "Sucursal".into(),
            columna: Columna::Texto {
                codigos: vec![0, 1, 0, 2, CODIGO_NULO],
                inicios: None,
                etiquetas: vec!["Centro".into(), "Norte".into(), "Sur".into()],
            },
        })
        .unwrap();
    tabla
        .agregar_dimension(Dimension {
            nombre: "producto".into(),
            etiqueta: "Producto".into(),
            columna: Columna::Texto {
                codigos: vec![0, 0, 1, 1, 0],
                inicios: None,
                etiquetas: vec!["Café".into(), "Té".into()],
            },
        })
        .unwrap();
    let dia = |a, m, d| fechas::dias_desde_civil(a, m, d) as i32;
    tabla
        .agregar_dimension(Dimension {
            nombre: "fecha".into(),
            etiqueta: "Fecha".into(),
            columna: Columna::Fecha {
                dias: vec![
                    dia(2026, 1, 5),
                    dia(2026, 1, 20),
                    dia(2026, 2, 1),
                    dia(2026, 2, 28),
                    fechas::DIA_NULO,
                ],
            },
        })
        .unwrap();
    tabla
        .agregar_medida(Medida {
            nombre: "monto".into(),
            etiqueta: "Monto".into(),
            valores: vec![10.0, 20.0, 30.0, 40.0, f64::NAN],
            agregador: Agregador::Suma,
            decimales: 2,
        })
        .unwrap();
    tabla
}

pub(super) fn fila<'a>(vista: &'a Vista, titulo: &str) -> &'a FilaVista {
    vista.filas.iter().find(|f| f.titulo == titulo).expect(titulo)
}

#[test]
fn totales_por_fila_con_vacios_al_final() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto,__recuento").unwrap();
    let vista = tabla.vista();
    let titulos: Vec<_> = vista.filas.iter().map(|f| f.titulo.as_str()).collect();
    assert_eq!(titulos, ["Total", "Centro", "Norte", "Sur", "Ninguno"]);
    assert_eq!(fila(&vista, "Total").valores, [Some(100.0), Some(5.0)]);
    assert_eq!(fila(&vista, "Centro").valores, [Some(40.0), Some(2.0)]);
    // Un registro sin monto cuenta para el recuento pero suma cero.
    assert_eq!(fila(&vista, "Ninguno").valores, [Some(0.0), Some(1.0)]);
    // Sin columnas hay una sola columna de valores y no aparece el total extra.
    assert_eq!(vista.columnas.len(), 2);
    assert_eq!(vista.encabezados.len(), 2);
}

#[test]
fn columnas_con_total_a_la_derecha() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_niveles(Eje::Columnas, "producto").unwrap();
    tabla.definir_medidas("monto").unwrap();
    let vista = tabla.vista();
    // Café, Té y el total.
    assert_eq!(vista.columnas.len(), 3);
    assert_eq!(vista.columnas[2].nodo, RAIZ);
    assert_eq!(fila(&vista, "Centro").valores, [Some(10.0), Some(30.0), Some(40.0)]);
    // Celda sin registros: vacía, no cero.
    assert_eq!(fila(&vista, "Norte").valores, [Some(20.0), None, Some(20.0)]);
    // Encabezados: fila del total, fila de productos y fila de medidas.
    assert_eq!(vista.encabezados.len(), 3);
    assert!(matches!(vista.encabezados[0][0], CeldaEncabezado::Vacia { ancho: 1, alto: 3 }));
    assert!(matches!(
        vista.encabezados[0][1],
        CeldaEncabezado::Grupo { ancho: 2, alto: 1, hoja: false, .. }
    ));
    assert!(matches!(vista.encabezados[0][2], CeldaEncabezado::Vacia { ancho: 1, alto: 2 }));
}

#[test]
fn fechas_por_mes_y_rango_del_filtro() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "fecha").unwrap();
    tabla.definir_medidas("monto").unwrap();
    let vista = tabla.vista();
    let titulos: Vec<_> = vista.filas.iter().map(|f| f.titulo.as_str()).collect();
    assert_eq!(titulos, ["Total", "enero 2026", "febrero 2026", "Ninguno"]);
    let febrero = fila(&vista, "febrero 2026").nodo;
    let filtro = tabla.filtro(febrero, RAIZ).unwrap();
    assert!(filtro.contains(r#""desde":"2026-02-01","hasta":"2026-02-28""#), "{filtro}");
}

#[test]
fn abrir_cerrar_y_agregar_nivel() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal,producto").unwrap();
    tabla.definir_medidas("monto").unwrap();
    let centro = fila(&tabla.vista(), "Centro").nodo;

    // Cerrar un grupo intermedio no borra el nivel: otras ramas lo usan.
    tabla.cerrar(Eje::Filas, centro).unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.niveles_filas, ["sucursal", "producto"]);
    let centro = fila(&vista, "Centro");
    assert!(centro.hoja && centro.plegado);

    // Volver a abrirlo usa el campo de su nivel.
    tabla.expandir(Eje::Filas, centro.nodo).unwrap();
    assert_eq!(tabla.vista().filas.len(), 1 + 4 + 5);

    // Cerrar la raíz deja la tabla sin niveles.
    tabla.cerrar(Eje::Filas, RAIZ).unwrap();
    let vista = tabla.vista();
    assert!(vista.niveles_filas.is_empty());
    assert_eq!(vista.filas.len(), 1);
    assert!(!vista.filas[0].plegado);

    // Desde una hoja sin nivel se agrega uno nuevo.
    tabla.agrupar(Eje::Filas, RAIZ, "fecha:trimestre").unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.niveles_filas, ["fecha:trimestre"]);
    assert!(vista.filas.iter().any(|f| f.titulo == "T1 2026"));
}

#[test]
fn invertir_y_expandir_todo() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_niveles(Eje::Columnas, "producto").unwrap();
    tabla.definir_medidas("monto").unwrap();
    tabla.invertir();
    let vista = tabla.vista();
    assert_eq!(vista.niveles_filas, ["producto"]);
    assert_eq!(fila(&vista, "Café").valores.last().copied().flatten(), Some(30.0));

    let cafe = fila(&vista, "Café").nodo;
    tabla.cerrar(Eje::Filas, cafe).unwrap_err();
    tabla.cerrar(Eje::Filas, RAIZ).unwrap();
    tabla.definir_niveles(Eje::Filas, "producto").unwrap();
    tabla.expandir_todo();
    assert_eq!(tabla.vista().filas.len(), 3);
}

#[test]
fn ordenar_alterna_y_sobrevive_a_expandir_todo() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto").unwrap();
    tabla.ordenar(RAIZ, "monto", None).unwrap();
    let titulos = |t: &mut Tabla| -> Vec<String> {
        t.vista().filas.iter().skip(1).map(|f| f.titulo.clone()).collect()
    };
    assert_eq!(titulos(&mut tabla), ["Ninguno", "Norte", "Centro", "Sur"]);
    tabla.ordenar(RAIZ, "monto", None).unwrap();
    assert_eq!(titulos(&mut tabla), ["Centro", "Sur", "Norte", "Ninguno"]);
    tabla.expandir_todo();
    assert_eq!(titulos(&mut tabla), ["Centro", "Sur", "Norte", "Ninguno"]);
    let vista = tabla.vista();
    assert!(matches!(
        vista.encabezados.last().unwrap()[0],
        CeldaEncabezado::Medida { orden: Some(false), .. }
    ));
}

#[test]
fn agregadores() {
    let mut tabla = Tabla::nueva(3);
    for (nombre, agregador) in [
        ("suma", Agregador::Suma),
        ("promedio", Agregador::Promedio),
        ("minimo", Agregador::Minimo),
        ("maximo", Agregador::Maximo),
    ] {
        tabla
            .agregar_medida(Medida {
                nombre: nombre.into(),
                etiqueta: nombre.into(),
                valores: vec![3.0, f64::NAN, 9.0],
                agregador,
                decimales: 0,
            })
            .unwrap();
    }
    tabla.definir_medidas("suma,promedio,minimo,maximo,__recuento").unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.filas[0].valores, [Some(12.0), Some(6.0), Some(3.0), Some(9.0), Some(3.0)]);
}

#[test]
fn errores_claros() {
    let mut tabla = tabla_de_prueba();
    assert!(tabla.definir_niveles(Eje::Filas, "monto").is_err());
    assert!(tabla.definir_niveles(Eje::Filas, "sucursal:mes").is_err());
    assert!(tabla.definir_niveles(Eje::Filas, "fecha:siglo").is_err());
    assert!(tabla.definir_medidas("fecha").is_err());
    assert!(tabla.expandir(Eje::Filas, 99).is_err());
    let repetida = Medida {
        nombre: "sucursal".into(),
        etiqueta: String::new(),
        valores: vec![0.0; 5],
        agregador: Agregador::Suma,
        decimales: 0,
    };
    assert!(tabla.agregar_medida(repetida).is_err());
}


/// Agrega etiquetas de varios valores: registro 0 → [A, B], 1 → [B], 2 → [], 3 → [A], 4 → [A, B].
fn con_etiquetas(tabla: &mut Tabla) {
    tabla
        .agregar_dimension(Dimension {
            nombre: "etiquetas".into(),
            etiqueta: "Etiquetas".into(),
            columna: Columna::Texto {
                codigos: vec![0, 1, 1, 0, 0, 1],
                inicios: Some(vec![0, 2, 3, 3, 4, 6]),
                etiquetas: vec!["A".into(), "B".into()],
            },
        })
        .unwrap();
}

#[test]
fn varios_valores_cuentan_en_cada_grupo_y_una_vez_en_el_total() {
    let mut tabla = tabla_de_prueba();
    con_etiquetas(&mut tabla);
    tabla.definir_niveles(Eje::Filas, "etiquetas").unwrap();
    tabla.definir_medidas("monto,__recuento").unwrap();
    let vista = tabla.vista();
    assert_eq!(fila(&vista, "Total").valores, [Some(100.0), Some(5.0)]);
    assert_eq!(fila(&vista, "A").valores, [Some(50.0), Some(3.0)]);
    assert_eq!(fila(&vista, "B").valores, [Some(30.0), Some(3.0)]);
    assert_eq!(fila(&vista, "Ninguno").valores, [Some(30.0), Some(1.0)]);

    // En columnas: el total de la fila no duplica al registro con dos etiquetas.
    tabla.invertir();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.columnas.len(), 4 * 2);
    let total = fila(&vista, "Total");
    assert_eq!(total.valores[6..], [Some(100.0), Some(5.0)]);

    // Abrir un grupo plegado respeta los varios valores.
    tabla.definir_niveles(Eje::Columnas, "").unwrap();
    tabla.definir_niveles(Eje::Filas, "etiquetas,sucursal").unwrap();
    let a = fila(&tabla.vista(), "A").nodo;
    tabla.cerrar(Eje::Filas, a).unwrap();
    let a = fila(&tabla.vista(), "A").nodo;
    tabla.expandir(Eje::Filas, a).unwrap();
    let titulos: Vec<_> = tabla.vista().filas.iter().map(|f| (f.nivel, f.titulo.clone())).collect();
    assert!(titulos.contains(&(2, "Centro".into())));
    assert!(titulos.contains(&(2, "Ninguno".into())));
}

#[test]
fn recuento_distinto() {
    let mut tabla = tabla_de_prueba();
    con_etiquetas(&mut tabla);
    tabla.definir_niveles(Eje::Filas, "producto").unwrap();
    tabla.definir_medidas("sucursal,etiquetas").unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.medidas[0].etiqueta, "Sucursal");
    // Total: Centro, Norte, Sur (el vacío no cuenta); etiquetas A y B.
    assert_eq!(fila(&vista, "Total").valores, [Some(3.0), Some(2.0)]);
    // Café: Centro, Norte y un vacío.
    assert_eq!(fila(&vista, "Café").valores, [Some(2.0), Some(2.0)]);
    assert_eq!(fila(&vista, "Té").valores, [Some(2.0), Some(1.0)]);
    assert!(tabla.definir_medidas("fecha").is_err());
}

#[test]
fn fecha_y_hora_por_hora() {
    let mut tabla = Tabla::nueva(4);
    let minutos = |a, m, d, h: i64, mi: i64| (fechas::dias_desde_civil(a, m, d) * 1440 + h * 60 + mi) as i32;
    tabla
        .agregar_dimension(Dimension {
            nombre: "momento".into(),
            etiqueta: "Momento".into(),
            columna: Columna::FechaHora {
                minutos: vec![
                    minutos(2026, 11, 28, 9, 5),
                    minutos(2026, 11, 28, 9, 59),
                    minutos(2026, 11, 28, 23, 30),
                    minutos(2025, 3, 2, 9, 15),
                ],
            },
        })
        .unwrap();
    // Hora del día: junta las 9 de días y años distintos.
    tabla.definir_niveles(Eje::Filas, "momento:hora").unwrap();
    tabla.definir_medidas("__recuento").unwrap();
    let vista = tabla.vista();
    let titulos: Vec<_> = vista.filas.iter().map(|f| f.titulo.as_str()).collect();
    assert_eq!(titulos, ["Total", "09:00", "23:00"]);
    assert_eq!(fila(&vista, "09:00").valores, [Some(3.0)]);
    let filtro = tabla.filtro(fila(&vista, "09:00").nodo, RAIZ).unwrap();
    assert!(filtro.contains(r#""granularidad":"hora","valor":9"#), "{filtro}");

    // Día y hora: cada hora de cada día por separado.
    tabla.definir_niveles(Eje::Filas, "momento:dia_hora").unwrap();
    let vista = tabla.vista();
    let titulos: Vec<_> = vista.filas.iter().map(|f| f.titulo.as_str()).collect();
    assert_eq!(titulos, ["Total", "2 mar 2025 09:00", "28 nov 2026 09:00", "28 nov 2026 23:00"]);
    assert_eq!(fila(&vista, "28 nov 2026 09:00").valores, [Some(2.0)]);
    let nueve = fila(&vista, "28 nov 2026 09:00").nodo;
    let filtro = tabla.filtro(nueve, RAIZ).unwrap();
    assert!(filtro.contains(r#""desde":"2026-11-28T09:00","antes":"2026-11-28T10:00""#), "{filtro}");
    tabla.definir_niveles(Eje::Filas, "momento:dia").unwrap();
    assert_eq!(tabla.vista().filas.len(), 3);
    tabla.definir_niveles(Eje::Filas, "momento:dia_semana").unwrap();
    let titulos: Vec<_> = tabla.vista().filas.iter().map(|f| f.titulo.clone()).collect();
    assert_eq!(titulos, ["Total", "sábado", "domingo"]);
}

#[test]
fn orden_con_sentido_fijo() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal").unwrap();
    tabla.definir_medidas("monto").unwrap();
    tabla.ordenar(RAIZ, "monto", Some(false)).unwrap();
    tabla.ordenar(RAIZ, "monto", Some(false)).unwrap();
    let titulos: Vec<_> = tabla.vista().filas.iter().skip(1).map(|f| f.titulo.clone()).collect();
    assert_eq!(titulos, ["Centro", "Sur", "Norte", "Ninguno"]);
}

#[test]
fn hora_no_aplica_a_fecha_sin_hora_y_lista_mal_formada() {
    let mut tabla = tabla_de_prueba();
    assert!(tabla.definir_niveles(Eje::Filas, "fecha:hora").is_err());
    assert!(tabla.definir_niveles(Eje::Filas, "fecha:dia_hora").is_err());
    assert!(tabla.definir_niveles(Eje::Filas, "fecha:numero_mes").is_ok());
    let repetidos = Dimension {
        nombre: "malas".into(),
        etiqueta: "Malas".into(),
        columna: Columna::Texto {
            codigos: vec![0, 0],
            inicios: Some(vec![0, 2, 2, 2, 2, 2]),
            etiquetas: vec!["A".into()],
        },
    };
    assert!(tabla.agregar_dimension(repetidos).is_err());
}

#[test]
fn filtrar_conserva_lo_abierto_y_lo_cerrado() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal,producto").unwrap();
    tabla.definir_medidas("monto,__recuento").unwrap();
    let centro = fila(&tabla.vista(), "Centro").nodo;
    tabla.cerrar(Eje::Filas, centro).unwrap();

    // Solo Café (código 0): Centro sigue cerrado, Norte sigue abierto.
    tabla.filtrar(&["producto|valores|0"]).unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.registros, 3);
    assert_eq!(vista.total_registros, 5);
    assert_eq!(fila(&vista, "Total").valores, [Some(30.0), Some(3.0)]);
    assert!(fila(&vista, "Centro").hoja);
    assert!(!fila(&vista, "Norte").hoja);
    assert!(vista.filas.iter().all(|f| f.titulo != "Sur"));

    // Rango de fechas (enero 2026, días incluidos) combinado con valores vacíos.
    let enero = (fechas::dias_desde_civil(2026, 1, 1), fechas::dias_desde_civil(2026, 1, 31));
    tabla.filtrar(&[&format!("fecha|rango|{}|{}", enero.0, enero.1)]).unwrap();
    assert_eq!(tabla.vista().registros, 2);
    tabla.filtrar(&["sucursal|valores|n"]).unwrap();
    assert_eq!(tabla.vista().registros, 1);
    tabla.filtrar(&["monto|rango|15|"]).unwrap();
    assert_eq!(fila(&tabla.vista(), "Total").valores, [Some(90.0), Some(3.0)]);
    // Con decimales, el límite viaja como los bits del f64 (exacto).
    tabla.filtrar(&[&format!("monto|rango|x{:016x}|", 14.5f64.to_bits())]).unwrap();
    assert_eq!(fila(&tabla.vista(), "Total").valores, [Some(90.0), Some(3.0)]);
    assert!(tabla.filtrar(&["monto|rango|14.5|"]).is_err());
    assert!(tabla.filtrar(&["monto|rango|x40|"]).is_err());

    // Sin condiciones vuelve todo.
    tabla.filtrar(&[]).unwrap();
    assert_eq!(tabla.vista().registros, 5);
    assert!(tabla.filtrar(&["sucursal|rango|1|2"]).is_err());
    assert!(tabla.filtrar(&["nada|valores|1"]).is_err());
}

#[test]
fn estado_se_restaura_por_etiquetas() {
    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal,producto").unwrap();
    tabla.definir_niveles(Eje::Columnas, "fecha:mes").unwrap();
    tabla.definir_medidas("monto").unwrap();
    let centro = fila(&tabla.vista(), "Centro").nodo;
    tabla.cerrar(Eje::Filas, centro).unwrap();
    tabla.ordenar_por_etiquetas("monto", false, &["enero 2026".to_string()]).unwrap();
    let estado = tabla.estado();
    assert!(estado.contains(r#""niveles":["sucursal","producto"]"#), "{estado}");
    assert!(estado.contains(r#"["Norte"]"#) && !estado.contains(r#"["Centro"]"#), "{estado}");
    assert!(estado.contains(r#""orden":{"medida":"monto","sentido":"desc","columna":["enero 2026"]}"#), "{estado}");

    // En otra tabla con los mismos datos, se reproduce con podar.
    let mut otra = tabla_de_prueba();
    otra.definir_niveles(Eje::Filas, "sucursal,producto").unwrap();
    otra.definir_medidas("monto").unwrap();
    let abiertos: Vec<Vec<String>> =
        vec![vec![], vec!["Norte".into()], vec!["Sur".into()], vec!["Ninguno".into()]];
    otra.podar(Eje::Filas, &abiertos);
    let vista = otra.vista();
    assert!(fila(&vista, "Centro").hoja && fila(&vista, "Centro").plegado);
    assert!(!fila(&vista, "Norte").hoja);

    // Sin la raíz entre los abiertos, todo queda cerrado y sin niveles.
    otra.podar(Eje::Filas, &[]);
    assert_eq!(otra.vista().filas.len(), 1);
    assert!(otra.vista().niveles_filas.is_empty());
}

#[test]
fn tabla_sin_registros() {
    let mut tabla = Tabla::nueva(0);
    tabla.definir_medidas("__recuento").unwrap();
    let vista = tabla.vista();
    assert_eq!(vista.filas.len(), 1);
    assert_eq!(vista.filas[0].valores, [None]);
}

#[test]
fn textos_en_otro_idioma() {
    let mut tabla = tabla_de_prueba();
    tabla
        .definir_textos(&[
            "total=Total",
            "ninguno=None",
            "recuento=Count",
            "meses=January|February|March|April|May|June|July|August|September|October|November|December",
            "formato_mes={m} {a}",
            "formato_trimestre=Q{n} {a}",
            "modos=value|% of total|% of row|% of column|% of parent|running total|% running total|rank|diff. vs previous row|% change vs previous row|diff. vs previous column|% change vs previous column",
        ])
        .unwrap();
    tabla.definir_niveles(Eje::Filas, "fecha:mes").unwrap();
    tabla.definir_niveles(Eje::Columnas, "fecha:trimestre").unwrap();
    tabla.definir_medidas("__recuento,monto:pct_total").unwrap();
    let vista = tabla.vista();
    let titulos: Vec<_> = vista.filas.iter().map(|f| f.titulo.as_str()).collect();
    assert_eq!(titulos, ["Total", "January 2026", "February 2026", "None"]);
    assert_eq!(vista.medidas[0].etiqueta, "Count");
    assert_eq!(vista.medidas[1].titulo, "Monto (% of total)");
    assert!(matches!(&vista.encabezados[1][0], CeldaEncabezado::Grupo { titulo, .. } if titulo == "Q1 2026"));
    // Un texto mal formado no deja la tabla a medias.
    assert!(tabla.definir_textos(&["meses=a|b"]).is_err());
    assert_eq!(tabla.vista().filas[1].titulo, "January 2026");
}

/// El camino guardado al armar el árbol da exactamente lo mismo que bajar por
/// el árbol registro por registro, con y sin filtros.
#[test]
fn camino_guardado_igual_que_recorrer() {
    let valores = |tabla: &mut Tabla| -> Vec<(String, Vec<Option<f64>>)> {
        tabla.vista().filas.iter().map(|f| (f.titulo.clone(), f.valores.clone())).collect()
    };
    let comparar = |tabla: &mut Tabla, con_camino: bool| {
        tabla.calculo = None;
        assert_eq!(tabla.filas.hojas_de_registro.is_some(), con_camino);
        let rapido = valores(tabla);
        tabla.filas.hojas_de_registro = None;
        tabla.columnas.hojas_de_registro = None;
        tabla.calculo = None;
        assert_eq!(rapido, valores(tabla));
    };

    let mut tabla = tabla_de_prueba();
    tabla.definir_niveles(Eje::Filas, "sucursal,producto").unwrap();
    tabla.definir_niveles(Eje::Columnas, "fecha:mes").unwrap();
    tabla.definir_medidas("monto,__recuento").unwrap();
    comparar(&mut tabla, true);

    tabla.filtrar(&["monto|rango|15|"]).unwrap();
    tabla.expandir_todo();
    comparar(&mut tabla, true);

    // Al cerrar un grupo el camino guardado deja de valer.
    tabla.cerrar(Eje::Filas, 1).unwrap();
    assert!(tabla.filas.hojas_de_registro.is_none());

    // Con un campo de varios valores no hay un solo camino por registro.
    let mut tabla = tabla_de_prueba();
    con_etiquetas(&mut tabla);
    tabla.definir_niveles(Eje::Filas, "etiquetas").unwrap();
    tabla.definir_niveles(Eje::Columnas, "sucursal").unwrap();
    tabla.definir_medidas("monto").unwrap();
    comparar(&mut tabla, false);
    tabla.definir_niveles(Eje::Filas, "producto").unwrap();
    tabla.definir_niveles(Eje::Columnas, "etiquetas").unwrap();
    comparar(&mut tabla, true);
}
