//! Núcleo de la tabla dinámica, expuesto a JavaScript sin `wasm-bindgen`.
//!
//! El intercambio es a mano y por memoria compartida:
//! 1. JS pide memoria con [`reservar`], copia ahí los datos y llama a la función.
//! 2. La respuesta (la vista, bytes del xlsx o texto de error) queda en un búfer
//!    que JS lee con [`salida_ptr`] y [`salida_len`]. La vista es JSON más sus
//!    valores como `f64` crudos (ver [`modelo::vista_bytes`]).
//! 3. JS devuelve la memoria con [`liberar`].
//!
//! Cada instancia de WebAssembly guarda una sola tabla: la capa web crea una
//! instancia por tabla y así cada una libera su memoria al descartarse.

pub mod decimal;
pub mod fechas;
pub mod hash;
pub mod json;
pub mod modelo;
pub mod textos;
pub mod xlsx;

use std::alloc::{Layout, alloc, dealloc};
use std::cell::RefCell;

use modelo::{Agregador, Columna, Dimension, Eje, Medida, Tabla, vista_bytes};

/// Alineación de 8 bytes: alcanza para leer `f64`, `i32` y `u32` directamente.
const ALINEACION: usize = 8;

thread_local! {
    static TABLA: RefCell<Option<Tabla>> = const { RefCell::new(None) };
    static SALIDA: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

fn responder(resultado: Result<Vec<u8>, String>) -> i32 {
    let (estado, bytes) = match resultado {
        Ok(bytes) => (0, bytes),
        Err(error) => (1, error.into_bytes()),
    };
    SALIDA.with_borrow_mut(|salida| *salida = bytes);
    estado
}

fn con_tabla(accion: impl FnOnce(&mut Tabla) -> Result<Vec<u8>, String>) -> i32 {
    let resultado = TABLA.with_borrow_mut(|tabla| match tabla.as_mut() {
        Some(tabla) => accion(tabla),
        None => Err("La tabla no está iniciada.".into()),
    });
    responder(resultado)
}

/// # Safety
/// `ptr` debe apuntar a `largo` bytes válidos.
unsafe fn texto(ptr: *const u8, largo: usize) -> String {
    if largo == 0 {
        return String::new();
    }
    let bytes = unsafe { std::slice::from_raw_parts(ptr, largo) };
    String::from_utf8_lossy(bytes).into_owned()
}

/// # Safety
/// `ptr` debe apuntar a `cantidad` valores de `T` alineados.
unsafe fn copiar<T: Copy>(ptr: *const T, cantidad: usize) -> Vec<T> {
    if cantidad == 0 {
        return Vec::new();
    }
    unsafe { std::slice::from_raw_parts(ptr, cantidad) }.to_vec()
}

/// El nombre llega como `nombre\0etiqueta`, para no sumar parámetros.
fn nombre_y_etiqueta(crudo: String) -> (String, String) {
    match crudo.split_once('\0') {
        Some((nombre, etiqueta)) => (nombre.to_string(), etiqueta.to_string()),
        None => (crudo.clone(), crudo),
    }
}

fn registros() -> usize {
    TABLA.with_borrow(|tabla| tabla.as_ref().map_or(0, |t| t.registros()))
}

#[unsafe(no_mangle)]
pub extern "C" fn reservar(tamanio: usize) -> *mut u8 {
    if tamanio == 0 {
        return ALINEACION as *mut u8;
    }
    let disposicion = Layout::from_size_align(tamanio, ALINEACION).expect("tamaño válido");
    unsafe { alloc(disposicion) }
}

/// # Safety
/// `ptr` y `tamanio` tienen que venir de una llamada previa a [`reservar`].
#[unsafe(no_mangle)]
pub unsafe extern "C" fn liberar(ptr: *mut u8, tamanio: usize) {
    if tamanio == 0 {
        return;
    }
    unsafe { dealloc(ptr, Layout::from_size_align_unchecked(tamanio, ALINEACION)) };
}

#[unsafe(no_mangle)]
pub extern "C" fn salida_ptr() -> *const u8 {
    SALIDA.with_borrow(|salida| salida.as_ptr())
}

#[unsafe(no_mangle)]
pub extern "C" fn salida_len() -> usize {
    SALIDA.with_borrow(|salida| salida.len())
}

/// Descarta la tabla anterior y prepara una nueva con `cantidad` registros.
#[unsafe(no_mangle)]
pub extern "C" fn iniciar(cantidad: usize) {
    TABLA.with_borrow_mut(|tabla| *tabla = Some(Tabla::nueva(cantidad)));
}

/// Campo codificado por diccionario (texto, relación, booleano, selección).
/// `diccionario` trae cada etiqueta terminada en `\0`, en el orden en que se
/// tienen que ver los grupos. Con `con_inicios != 0` es un campo de varios
/// valores: `inicios` trae `registros + 1` posiciones dentro de `codigos`.
///
/// # Safety
/// Los punteros deben apuntar a memoria reservada con los largos indicados:
/// `cantidad_codigos` valores en `codigos` y, si corresponde, un `u32` más
/// que registros en `inicios`.
#[unsafe(no_mangle)]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn agregar_texto(
    nombre_ptr: *const u8,
    nombre_len: usize,
    codigos_ptr: *const u32,
    cantidad_codigos: usize,
    inicios_ptr: *const u32,
    con_inicios: u32,
    diccionario_ptr: *const u8,
    diccionario_len: usize,
) -> i32 {
    let (nombre, etiqueta) = nombre_y_etiqueta(unsafe { texto(nombre_ptr, nombre_len) });
    let codigos = unsafe { copiar(codigos_ptr, cantidad_codigos) };
    let inicios = (con_inicios != 0).then(|| unsafe { copiar(inicios_ptr, registros() + 1) });
    let diccionario = unsafe { texto(diccionario_ptr, diccionario_len) };
    let mut etiquetas: Vec<String> = diccionario.split('\0').map(str::to_string).collect();
    // El último separador deja un trozo vacío que no es una etiqueta.
    etiquetas.pop();
    con_tabla(|tabla| {
        let columna = Columna::Texto { codigos, inicios, etiquetas };
        tabla.agregar_dimension(Dimension { nombre, etiqueta, columna }).map(|()| Vec::new())
    })
}

/// Campo de fecha y hora en minutos locales desde 1970-01-01 00:00.
///
/// # Safety
/// `minutos_ptr` debe tener un `i32` por registro.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn agregar_fechahora(
    nombre_ptr: *const u8,
    nombre_len: usize,
    minutos_ptr: *const i32,
) -> i32 {
    let (nombre, etiqueta) = nombre_y_etiqueta(unsafe { texto(nombre_ptr, nombre_len) });
    let minutos = unsafe { copiar(minutos_ptr, registros()) };
    con_tabla(|tabla| {
        tabla
            .agregar_dimension(Dimension { nombre, etiqueta, columna: Columna::FechaHora { minutos } })
            .map(|()| Vec::new())
    })
}

/// Campo de fecha en días desde 1970-01-01.
///
/// # Safety
/// `dias_ptr` debe tener un `i32` por registro.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn agregar_fecha(
    nombre_ptr: *const u8,
    nombre_len: usize,
    dias_ptr: *const i32,
) -> i32 {
    let (nombre, etiqueta) = nombre_y_etiqueta(unsafe { texto(nombre_ptr, nombre_len) });
    let dias = unsafe { copiar(dias_ptr, registros()) };
    con_tabla(|tabla| {
        tabla
            .agregar_dimension(Dimension { nombre, etiqueta, columna: Columna::Fecha { dias } })
            .map(|()| Vec::new())
    })
}

/// Campo numérico que se puede usar como medida.
///
/// # Safety
/// `valores_ptr` debe tener un `f64` por registro.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn agregar_medida(
    nombre_ptr: *const u8,
    nombre_len: usize,
    valores_ptr: *const f64,
    agregador: u32,
    decimales: u32,
) -> i32 {
    let (nombre, etiqueta) = nombre_y_etiqueta(unsafe { texto(nombre_ptr, nombre_len) });
    let valores = unsafe { copiar(valores_ptr, registros()) };
    let Some(agregador) = Agregador::desde_codigo(agregador) else {
        return responder(Err(format!("Agregador desconocido en «{nombre}».")));
    };
    con_tabla(|tabla| {
        tabla
            .agregar_medida(Medida { nombre, etiqueta, valores, agregador, decimales })
            .map(|()| Vec::new())
    })
}

fn ejecutar_comando(tabla: &mut Tabla, comando: &str) -> Result<Vec<u8>, String> {
    let partes: Vec<&str> = comando.split('\t').collect();
    let argumento = |i: usize| {
        partes.get(i).copied().ok_or_else(|| format!("Falta un argumento en «{}».", partes[0]))
    };
    let numero = |i: usize| -> Result<usize, String> {
        let texto = argumento(i)?;
        texto.parse().map_err(|_| format!("Número inválido: «{texto}»."))
    };
    match partes[0] {
        "tabla" => {}
        "filas" => tabla.definir_niveles(Eje::Filas, argumento(1)?)?,
        "columnas" => tabla.definir_niveles(Eje::Columnas, argumento(1)?)?,
        "medidas" => tabla.definir_medidas(argumento(1)?)?,
        // Todo junto al cargar: filas, columnas, medidas y orden inicial con un
        // solo cálculo y una sola vista (antes eran tres o cuatro).
        // configurar \t filas \t columnas \t medidas [\t medida de orden \t asc|desc]
        "configurar" => {
            tabla.definir_niveles(Eje::Filas, argumento(1)?)?;
            tabla.definir_niveles(Eje::Columnas, argumento(2)?)?;
            tabla.definir_medidas(argumento(3)?)?;
            if let Some(medida) = partes.get(4).copied().filter(|m| !m.is_empty()) {
                let sentido = match partes.get(5).copied() {
                    Some("asc") => Some(true),
                    Some("desc") => Some(false),
                    _ => None,
                };
                tabla.ordenar(0, medida, sentido)?;
            }
        }
        "expandir" => tabla.expandir(Eje::desde_texto(argumento(1)?)?, numero(2)?)?,
        "agrupar" => tabla.agrupar(Eje::desde_texto(argumento(1)?)?, numero(2)?, argumento(3)?)?,
        "cerrar" => tabla.cerrar(Eje::desde_texto(argumento(1)?)?, numero(2)?)?,
        "invertir" => tabla.invertir(),
        "sin_orden" => tabla.quitar_orden(),
        "textos" => tabla.definir_textos(&partes[1..])?,
        "expandir_todo" => tabla.expandir_todo(),
        "ordenar" => {
            let sentido = match partes.get(3).copied() {
                None | Some("") => None,
                Some("asc") => Some(true),
                Some("desc") => Some(false),
                Some(otro) => return Err(format!("Sentido de orden desconocido: «{otro}».")),
            };
            tabla.ordenar(numero(1)?, argumento(2)?, sentido)?;
        }
        "filtro" => return tabla.filtro(numero(1)?, numero(2)?).map(String::into_bytes),
        "filtrar" => tabla.filtrar(&partes[1..])?,
        "estado" => return Ok(tabla.estado().into_bytes()),
        "podar" => {
            // podar \t eje \t cantidad \t ruta… ; cada ruta son etiquetas separadas por \x1f.
            let eje = Eje::desde_texto(argumento(1)?)?;
            let cantidad = numero(2)?;
            let abiertos = (0..cantidad)
                .map(|i| {
                    let ruta = argumento(3 + i)?;
                    Ok(if ruta.is_empty() {
                        Vec::new()
                    } else {
                        ruta.split('\u{1f}').map(str::to_string).collect()
                    })
                })
                .collect::<Result<Vec<Vec<String>>, String>>()?;
            tabla.podar(eje, &abiertos);
        }
        "ordenar_ruta" => {
            let ascendente = argumento(2)? != "desc";
            let columna: Vec<String> = partes[3..].iter().map(|t| t.to_string()).collect();
            tabla.ordenar_por_etiquetas(argumento(1)?, ascendente, &columna)?;
        }
        "xlsx" => {
            let titulo = partes.get(1).copied().unwrap_or("");
            let titulo = if titulo.trim().is_empty() { tabla.textos().hoja.clone() } else { titulo.to_string() };
            return Ok(xlsx::generar(&tabla.vista(), &titulo));
        }
        otro => return Err(format!("Comando desconocido: «{otro}».")),
    }
    Ok(vista_bytes(&tabla.vista()))
}

/// Ejecuta un comando de texto separado por tabuladores. Los que cambian la
/// tabla devuelven la vista nueva en JSON, para ahorrar un viaje.
///
/// # Safety
/// `ptr` debe apuntar a `largo` bytes válidos.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ejecutar(ptr: *const u8, largo: usize) -> i32 {
    let comando = unsafe { texto(ptr, largo) };
    con_tabla(|tabla| ejecutar_comando(tabla, &comando))
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn correr(comando: &str) -> (i32, String) {
        let estado = unsafe { ejecutar(comando.as_ptr(), comando.len()) };
        let salida = SALIDA.with_borrow(|s| String::from_utf8_lossy(s).into_owned());
        (estado, salida)
    }

    #[test]
    fn recorrido_completo_por_la_interfaz() {
        iniciar(2);
        let nombre = "zona\0Zona";
        let codigos = [1u32, 0];
        let diccionario = "Este\0Oeste\0";
        let estado = unsafe {
            agregar_texto(
                nombre.as_ptr(),
                nombre.len(),
                codigos.as_ptr(),
                codigos.len(),
                std::ptr::null(),
                0,
                diccionario.as_ptr(),
                diccionario.len(),
            )
        };
        assert_eq!(estado, 0);
        let nombre = "monto\0Monto";
        let valores = [5.0f64, 7.0];
        let estado = unsafe { agregar_medida(nombre.as_ptr(), nombre.len(), valores.as_ptr(), 0, 2) };
        assert_eq!(estado, 0);

        assert_eq!(correr("filas\tzona").0, 0);
        let (estado, vista) = correr("medidas\tmonto");
        assert_eq!(estado, 0);
        assert!(vista.contains(r#""titulo":"Oeste""#), "{vista}");
        // Los valores van aparte, como f64 crudos después del JSON (y alineados a 8).
        let numeros = SALIDA.with_borrow(|s| {
            let largo = u32::from_le_bytes(s[..4].try_into().unwrap()) as usize;
            assert_eq!(u32::from_le_bytes(s[4..8].try_into().unwrap()), 1);
            let inicio = (8 + largo).next_multiple_of(8);
            s[inicio..].chunks(8).map(|b| f64::from_le_bytes(b.try_into().unwrap())).collect::<Vec<_>>()
        });
        assert_eq!(numeros, [12.0, 7.0, 5.0]); // Total, Este, Oeste

        let (estado, error) = correr("volar");
        assert_eq!(estado, 1);
        assert!(error.contains("volar"));

        let (estado, _) = correr("xlsx");
        assert_eq!(estado, 0);
        assert_eq!(SALIDA.with_borrow(|s| s[..2].to_vec()), b"PK");
    }

    /// Carga zona × canal con un monto, en el estado global de la interfaz.
    fn cargar_zona_canal() {
        iniciar(4);
        for (nombre, codigos, diccionario) in [
            ("zona\0Zona", [0u32, 1, 0, 1], "Este\0Oeste\0"),
            ("canal\0Canal", [0u32, 0, 1, 1], "Local\0Web\0"),
        ] {
            let estado = unsafe {
                agregar_texto(
                    nombre.as_ptr(),
                    nombre.len(),
                    codigos.as_ptr(),
                    codigos.len(),
                    std::ptr::null(),
                    0,
                    diccionario.as_ptr(),
                    diccionario.len(),
                )
            };
            assert_eq!(estado, 0);
        }
        let nombre = "monto\0Monto";
        let valores = [5.0f64, 7.0, 11.0, 2.0];
        assert_eq!(unsafe { agregar_medida(nombre.as_ptr(), nombre.len(), valores.as_ptr(), 0, 2) }, 0);
    }

    #[test]
    fn configurar_da_la_misma_vista_que_los_comandos_sueltos() {
        cargar_zona_canal();
        correr("filas\tzona");
        correr("columnas\tcanal");
        correr("medidas\tmonto,__recuento");
        let (estado, sueltos) = correr("ordenar\t0\tmonto\tdesc");
        assert_eq!(estado, 0);

        cargar_zona_canal();
        let (estado, junto) = correr("configurar\tzona\tcanal\tmonto,__recuento\tmonto\tdesc");
        assert_eq!(estado, 0, "{junto}");
        assert_eq!(junto, sueltos);

        // Sin orden también coincide.
        cargar_zona_canal();
        correr("filas\tzona");
        correr("columnas\t");
        let (_, sueltos) = correr("medidas\tmonto");
        cargar_zona_canal();
        let (_, junto) = correr("configurar\tzona\t\tmonto");
        assert_eq!(junto, sueltos);
    }
}
