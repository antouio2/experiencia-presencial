# -*- coding: utf-8 -*-
"""
Genera los archivos de datos (Parquet) que leen los tableros de la DEP.

Lee los Excel que estén en las carpetas de configuracion.json, busca en
cada uno las hojas que necesitan los tableros (por nombre y, si cambió,
por sus columnas), se queda solo con las columnas que el tablero usa y
escribe un .parquet por hoja en la carpeta de salida.

Uso:   python publicar_datos.py            (usa configuracion.json)
       python publicar_datos.py otra.json
"""
import sys, os, re, json, glob, unicodedata, datetime
import openpyxl
import pyarrow as pa
import pyarrow.parquet as pq
from openpyxl.utils.datetime import to_excel

AQUI = os.path.dirname(os.path.abspath(__file__))


def norm(s):
    s = unicodedata.normalize("NFD", str(s))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^A-Z0-9]+", " ", s.upper()).strip()


# id = nombre del archivo .parquet (y de la hoja que pide el tablero)
# nombres  = cómo suele llamarse la hoja
# reconoce = columnas con las que se reconoce si cambió el nombre
# columnas = las que usa el tablero (None = todas)
CONJUNTOS = {
    "portafolio": dict(
        nombres=["Tabla Portafolio", "Base Portafolio Actual"],
        reconoce=["TOTAL POBLACION ACTIVA", "PRESENCIA CANAL", "REGIONAL_NEPS"],
        columnas=['CODIGO_DANE', 'DEPARTAMENTO POBLACION', 'MUNICIPIO POBLACION', 'TOTAL POBLACION INDIGENA ACTIVA', 'POBLACION RC', 'POBLACION RS', 'TOTAL POBLACION ACTIVA', 'POBLACION DANE_2025', 'POBLACION DANE_2026', 'POBLACION DANE_2027', 'POBLACION DANE', 'ESTADO ACTUAL (OAA,PAF,PAA,CNP)', 'ESTADO ACTUAL', 'TIPO', 'ACCESO A CANAL PRESENCIAL', 'PRESENCIA CANAL', '¿CANAL RESOLUTIVO?', 'CANAL RESOLUTIVO', 'REGIONAL_NEPS', 'ZONAL_NEPS', 'DEPARTAMENTO_NEPS', 'MUNICIPIO', 'CLASIFICACION_TERRITORIAL', 'REGIMEN', 'DIRECCION', 'AÑO DE APERTURA', 'HORARIO', 'ESTADO', 'ASESOR TRADICIONAL', 'ASESOR DE SERVICIO AL CLIENTE SUPERNUMERARIO - COMUNITARIO', 'SUPERNUMERARIO TRADICIONAL', 'ANFITRION', 'PROMOTOR', 'ASESOR INDIGENA', 'COORDINADOR (REGIONAL)', 'COORDINADOR (ZONAL - OFICINA)', 'GERENTE REGIONAL', 'ANALISTA_REFERENTE']),
    "req_actual": dict(
        nombres=["Tabla requerimientos 2026", "Requerimientos 2026"],
        reconoce=["CERRADO/PENDIENTE", "INDICADOR DEP", "FECHA INGRESO DEP", "ENTE"],
        columnas=['Código', 'AÑO', 'FECHA DOCUMENTO', 'FECHA INGRESO DEP', 'Mes', 'CRITERIO', 'TIPIFICACIÓN', 'SUBTIPIFICACIÓN', 'ASUNTO', 'ENTE', 'TIPO DE SOLICITUD', 'REGIONAL', 'DEPARTAMENTO', 'MUNICIPIO', 'MODELO', 'QUIEN SOLICITA2', 'FECHA PROMESA RESPUESTA DEP', 'FECHA RESPUESTA DEP', 'FECHA PROMESA RESPUESTA NEPS', 'FECHA CIERRE SOLICITUD ENTE', 'CERRADO/PENDIENTE', 'INDICADOR DEP', 'Escalamiento', 'CANTIDAD DIAS RESPUESTA DEP', 'INDICADOR NEPS', 'CANTIDAD DIAS RESPUESTA NEPS', 'Calidad en la Resp.', 'OBSERVACIONES', 'ANALISTA ENCARGADO', 'No Semana']),
    "req_historico": dict(
        nombres=["Tabla requerimientos 2024-2025", "Requerimientos 2025"],
        reconoce=["ID DEP", "CERRADO/PENDIENTE", "FECHA INGRESO CGS"],
        columnas=['ID DEP', 'AÑO', 'FECHA DOCUMENTO', 'Mes2', 'FECHA INGRESO CGS', 'ASUNTO', 'ENTE', 'MUNICIPIO', 'DEPARTAMENTO', 'REGIONAL', 'MODELO', 'FECHA CIERRE SOLICITUD ENTE', 'CERRADO/PENDIENTE']),
    "capacidad": dict(
        nombres=["Tabla capacidad operativa", "Acum_2026"],
        reconoce=["NombreOficina", "Total Visitas Efectivas", "Medicion", "Capacidad_Mes"],
        columnas=None),
    "novedades": dict(
        nombres=["Tabla novedades", "Novedades"],
        reconoce=["NombreOficina", "Novedad", "Estado"],
        columnas=['Año', 'Mes', 'Fecha', 'NombreOficina', 'Dane', 'Regional', 'Zonal', 'Departamento', 'Municipio', 'Coordinador', 'Novedad', 'Descripción Novedad', 'Observaciones', 'Estado', 'Fecha_Cierre_Caso', 'Homo_Nov', 'Dias']),
    "mejora": dict(
        nombres=["Tabla planes de mejora", "MATRIZ"],
        reconoce=["Nombre de Oficina", "DESCRIPCIÓN DEL HALLAZGO"],
        columnas=None),
}


def valor(v):
    if v is None:
        return ""
    if isinstance(v, bool):
        return "SI" if v else "NO"
    if isinstance(v, (datetime.datetime, datetime.date)):
        x = to_excel(v)
        return str(int(x)) if float(x).is_integer() else repr(float(x))
    if isinstance(v, (datetime.time, datetime.timedelta)):
        x = to_excel(v)
        return str(int(x)) if float(x).is_integer() else repr(float(x))
    if isinstance(v, float):
        return str(int(v)) if v.is_integer() else repr(v)
    return str(v)


def encabezados(fila):
    vistos, out = {}, []
    for x in fila:
        t = ("" if x is None else str(x)).strip()
        if t:
            k = t.upper()
            if k in vistos:
                vistos[k] += 1
                t = "%s (%d)" % (t, vistos[k])
            else:
                vistos[k] = 1
        out.append(t)
    return out


def leer_hoja(ws):
    it = ws.iter_rows(values_only=True)
    try:
        enc = encabezados(next(it))
    except StopIteration:
        return [], []
    filas = []
    for r in it:
        if r is None or all(c is None or c == "" for c in r):
            continue
        filas.append([valor(c) for c in r])
    return enc, filas


def archivos(carpetas):
    lista = []
    for c in carpetas:
        c = os.path.expanduser(c)
        if os.path.isfile(c):
            lista.append(c)
            continue
        for ruta in glob.glob(os.path.join(c, "**", "*.xlsx"), recursive=True):
            if os.path.basename(ruta).startswith("~$"):
                continue
            lista.append(ruta)
    return sorted(set(lista), key=lambda p: -os.path.getmtime(p))  # el más reciente primero


def buscar(libros, conj):
    """libros: [(ruta, wb)]. Primero por nombre de hoja, luego por columnas."""
    nombres = [norm(n) for n in conj["nombres"]]
    reconoce = {norm(c) for c in conj["reconoce"]}
    for ruta, wb in libros:
        for ws in wb.worksheets:
            if norm(ws.title) in nombres and ws.sheet_state == "visible":
                return ruta, ws
    for ruta, wb in libros:
        for ws in wb.worksheets:
            if ws.sheet_state != "visible":
                continue
            try:
                enc = next(ws.iter_rows(min_row=1, max_row=1, values_only=True))
            except StopIteration:
                continue
            if reconoce <= {norm(c) for c in enc if c}:
                return ruta, ws
    return None, None


def main():
    cfg_ruta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(AQUI, "configuracion.json")
    cfg = json.load(open(cfg_ruta, encoding="utf-8"))
    salida = os.path.expanduser(cfg.get("salida", "datos"))
    if not os.path.isabs(salida):
        salida = os.path.join(AQUI, salida)
    os.makedirs(salida, exist_ok=True)

    rutas = archivos(cfg["carpetas"])
    if not rutas:
        print("No encontré ningún .xlsx en las carpetas de configuracion.json"); sys.exit(1)
    print("Archivos revisados: %d" % len(rutas))
    libros = []
    for r in rutas:
        try:
            libros.append((r, openpyxl.load_workbook(r, read_only=True, data_only=True)))
        except Exception as e:
            print("  (no se pudo abrir %s: %s)" % (os.path.basename(r), e))

    manifiesto = {"generado": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"), "conjuntos": {}}
    for cid, conj in CONJUNTOS.items():
        ruta, ws = buscar(libros, conj)
        if ws is None:
            print("  - %-14s no encontrada (se deja como estaba)" % cid)
            continue
        enc, filas = leer_hoja(ws)
        quedan = list(range(len(enc)))
        quedan = [i for i in quedan if enc[i]]
        if conj["columnas"]:
            q = {norm(c) for c in conj["columnas"]}
            quedan = [i for i in quedan if norm(enc[i]) in q]
        cols = [enc[i] for i in quedan]
        tabla = pa.table({c: pa.array([f[i] if i < len(f) else "" for f in filas], pa.string())
                          for c, i in zip(cols, quedan)})
        pq.write_table(tabla, os.path.join(salida, cid + ".parquet"), compression="snappy")
        fecha = datetime.datetime.fromtimestamp(os.path.getmtime(ruta))
        manifiesto["conjuntos"][cid] = {
            "archivo": os.path.basename(ruta), "hoja": ws.title,
            "filas": len(filas), "columnas": len(cols),
            "fecha_archivo": fecha.strftime("%Y-%m-%d"),
        }
        print("  ok %-14s %5d filas, %2d columnas  <- %s / %s" % (cid, len(filas), len(cols), os.path.basename(ruta), ws.title))
    json.dump(manifiesto, open(os.path.join(salida, "manifiesto.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Listo. Datos en: " + salida)


if __name__ == "__main__":
    main()
