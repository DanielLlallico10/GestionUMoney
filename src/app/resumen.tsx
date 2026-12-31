import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import { Fragment, useMemo, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import AlertaTemada, {
  type AlertaTemadaBoton,
  type AlertaTemadaTipo,
} from "../components/AlertaTemada";
import Svg, {
  Circle,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from "react-native-svg";

const darFeedbackSeleccion = () => {
  if (Platform.OS !== "web") {
    void Haptics.selectionAsync();
  }
};

interface Transaccion {
  id: string | number;
  concepto: string;
  monto: number | string;
  tipo: string;
  categoria?: string | null;
  fecha?: string | null;
  created_at?: string | null;
  billetera_id?: number | null;
}

interface TemaResumen {
  fondoApp: string;
  cardBg: string;
  inputBg: string;
  bordeColor: string;
  primario: string;
  botonCancelarBg: string;
  textoPrincipal: string;
  textoSecundario: string;
  textoSobrePrimario: string;
}

interface PropsResumen {
  transacciones: Transaccion[];
  tema: TemaResumen;
  billeteras?: any[];
}

type FiltroFechaPreset = "todo" | "hoy" | "semana" | "mes";
type TipoCategorias = "gastos" | "ingresos" | "ambos";
type TipoGrafico = "velas" | "dona" | "barras";

interface CategoriaDesglose {
  categoria: string;
  monto: number;
  porcentaje: string;
}

interface DatosProcesados {
  movimientos: Transaccion[];
  categoriasDesglose: CategoriaDesglose[];
}

interface VelaDiaria {
  fecha: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

const COLORES_CATEGORIAS = [
  "#8b5cf6",
  "#06b6d4",
  "#f59e0b",
  "#ef4444",
  "#10B981",
  "#ec4899",
  "#3b82f6",
  "#f97316",
];

const OPCIONES_PERIODO: { id: FiltroFechaPreset; etiqueta: string }[] = [
  { id: "todo", etiqueta: "Todo" },
  { id: "hoy", etiqueta: "Hoy" },
  { id: "semana", etiqueta: "7 días" },
  { id: "mes", etiqueta: "Este mes" },
];

const OPCIONES_TIPO_CATEGORIAS: { id: TipoCategorias; etiqueta: string }[] = [
  { id: "gastos", etiqueta: "Gastos" },
  { id: "ingresos", etiqueta: "Ingresos" },
  { id: "ambos", etiqueta: "Ambos" },
];

const OPCIONES_GRAFICO: { id: TipoGrafico; etiqueta: string }[] = [
  { id: "velas", etiqueta: "Velas" },
  { id: "dona", etiqueta: "Dona" },
  { id: "barras", etiqueta: "Barras" },
];

const obtenerClaveFecha = (fecha: Date) => {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
};

const obtenerClaveFechaTransaccion = (fecha: string) => {
  const fechaLocal = fecha.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (fechaLocal) return `${fechaLocal[3]}-${fechaLocal[2]}-${fechaLocal[1]}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return fecha;

  const valorFecha = new Date(fecha);
  if (Number.isNaN(valorFecha.getTime())) return null;
  return obtenerClaveFecha(valorFecha);
};

const obtenerNombreCategoria = (transaccion: Transaccion) => {
  const categoria = transaccion.categoria?.trim();
  if (!categoria) return "Otros";

  if (/^\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?$/u.test(categoria)) {
    return `${categoria} ${transaccion.concepto.trim() || "Sin categoría"}`;
  }

  return categoria;
};

const obtenerEtiquetaCortaFecha = (fecha: string) =>
  `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;

const crearSegmentoDona = (
  centroX: number,
  centroY: number,
  radioExterior: number,
  radioInterior: number,
  inicio: number,
  fin: number,
) => {
  const punto = (radio: number, angulo: number) => ({
    x: centroX + Math.cos(angulo) * radio,
    y: centroY + Math.sin(angulo) * radio,
  });
  const exteriorInicio = punto(radioExterior, inicio);
  const exteriorFin = punto(radioExterior, fin);
  const interiorFin = punto(radioInterior, fin);
  const interiorInicio = punto(radioInterior, inicio);
  const arcoGrande = fin - inicio > Math.PI ? 1 : 0;

  return [
    `M ${exteriorInicio.x} ${exteriorInicio.y}`,
    `A ${radioExterior} ${radioExterior} 0 ${arcoGrande} 1 ${exteriorFin.x} ${exteriorFin.y}`,
    `L ${interiorFin.x} ${interiorFin.y}`,
    `A ${radioInterior} ${radioInterior} 0 ${arcoGrande} 0 ${interiorInicio.x} ${interiorInicio.y}`,
    "Z",
  ].join(" ");
};

const obtenerEtiquetaFecha = (fecha: string | Date) => {
  if (!fecha) return "—";
  const fechaObj =
    fecha instanceof Date ? new Date(fecha.getTime()) : new Date(fecha);
  const hoy = new Date();

  // Igualamos las horas a 00:00 para comparar solo los días exactos
  fechaObj.setHours(0, 0, 0, 0);
  hoy.setHours(0, 0, 0, 0);

  const dif = Math.round(
    (hoy.getTime() - fechaObj.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (dif === 0) return "HOY";
  if (dif === 1) return "AYER";
  if (dif === 2) return "ANTEAYER";

  // Si es de otro año, devuelve la fecha completa (ej. 18/11/2025)
  if (fechaObj.getFullYear() !== hoy.getFullYear()) {
    return fechaObj.toLocaleDateString("es-PE");
  }

  // Si es del mismo año, devuelve mes corto + día (ej. NOV 18, AGO 19)
  const mes = fechaObj
    .toLocaleDateString("es-ES", { month: "short" })
    .replace(".", "")
    .toUpperCase();
  const dia = fechaObj.getDate();

  return `${mes} ${dia}`;
};

export default function ResumenStats({
  transacciones,
  tema,
  billeteras = [],
}: PropsResumen) {
  const { width: anchoPantalla } = useWindowDimensions();
  const hoyDate = new Date();
  const haceUnMesDate = new Date();
  haceUnMesDate.setDate(hoyDate.getDate() - 30);

  const [fechaInicio, setFechaInicio] = useState(haceUnMesDate);
  const [fechaFin, setFechaFin] = useState(hoyDate);
  const [rangoPersonalizadoActivo, setRangoPersonalizadoActivo] =
    useState(false);
  const [billeterasSeleccionadasIds, setBilleterasSeleccionadasIds] = useState<
    number[]
  >([]);
  const [filtroFechaPreset, setFiltroFechaPreset] =
    useState<FiltroFechaPreset>("todo");
  const [tipoGrafico, setTipoGrafico] = useState<TipoGrafico>("velas");
  const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState<
    string[]
  >([]);
  const [tipoCategorias, setTipoCategorias] = useState<TipoCategorias>("ambos");
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [tipoCategoriasBorrador, setTipoCategoriasBorrador] =
    useState<TipoCategorias>("ambos");
  const [categoriasBorrador, setCategoriasBorrador] = useState<string[]>([]);
  const [anchoContenedorGrafico, setAnchoContenedorGrafico] = useState(0);
  const [opacidadGrafico] = useState(() => new Animated.Value(1));
  const [alertaTemada, setAlertaTemada] = useState<{
    titulo: string;
    mensaje: string;
    tipo: AlertaTemadaTipo;
    botones: AlertaTemadaBoton[];
  } | null>(null);

  const mostrarAlerta = (titulo: string, mensaje: string) => {
    setAlertaTemada({
      titulo,
      mensaje,
      tipo: "error",
      botones: [{ texto: "OK" }],
    });
  };

  // Estados para el calendario
  const [showPicker, setShowPicker] = useState(false);
  const [tipoPicker, setTipoPicker] = useState<"inicio" | "fin">("inicio");

  const transaccionesFiltradas = useMemo(() => {
    const ahora = new Date();
    const hoyClave = obtenerClaveFecha(ahora);
    const inicioSemana = new Date(ahora);
    inicioSemana.setDate(inicioSemana.getDate() - 6);
    const inicioSemanaClave = obtenerClaveFecha(inicioSemana);
    const mesActual = hoyClave.slice(0, 7);

    return transacciones.filter((transaccion) => {
      if (transaccion.tipo.toLowerCase().trim() === "info") return false;
      if (
        billeterasSeleccionadasIds.length > 0 &&
        !billeterasSeleccionadasIds.includes(Number(transaccion.billetera_id))
      ) {
        return false;
      }

      const fechaCruda = transaccion.fecha ?? transaccion.created_at;
      if (!fechaCruda) return false;
      const fechaClave = obtenerClaveFechaTransaccion(fechaCruda);
      if (!fechaClave) return false;

      if (rangoPersonalizadoActivo) {
        const inicioStr = obtenerClaveFecha(fechaInicio);
        const finStr = obtenerClaveFecha(fechaFin);
        return fechaClave >= inicioStr && fechaClave <= finStr;
      }

      if (filtroFechaPreset === "hoy") return fechaClave === hoyClave;
      if (filtroFechaPreset === "semana") {
        return fechaClave >= inicioSemanaClave && fechaClave <= hoyClave;
      }
      if (filtroFechaPreset === "mes") {
        return fechaClave.slice(0, 7) === mesActual;
      }
      return true;
    });
  }, [
    transacciones,
    billeterasSeleccionadasIds,
    rangoPersonalizadoActivo,
    fechaInicio,
    fechaFin,
    filtroFechaPreset,
  ]);

  const categoriasDisponibles = useMemo(
    () =>
      Array.from(
        new Set(
          transaccionesFiltradas
            .filter((item) => {
              const tipo = item.tipo.toLowerCase().trim();
              return tipo === "ingreso" || tipo === "gasto";
            })
            .map((item) => obtenerNombreCategoria(item)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [transaccionesFiltradas],
  );

  const datosProcesados: DatosProcesados = useMemo(() => {
    const movimientos = transaccionesFiltradas.filter((item) => {
      const tipo = item.tipo.toLowerCase().trim();
      const coincideTipo =
        tipoCategorias === "ambos" ||
        (tipoCategorias === "gastos" && tipo === "gasto") ||
        (tipoCategorias === "ingresos" && tipo === "ingreso");
      const coincideCategoria =
        categoriasSeleccionadas.length === 0 ||
        categoriasSeleccionadas.includes(obtenerNombreCategoria(item));
      return (
        (tipo === "ingreso" || tipo === "gasto") &&
        coincideTipo &&
        coincideCategoria
      );
    });
    const categoriaTotales: Record<string, number> = {};

    movimientos.forEach((item) => {
      const monto = Number(item.monto);
      if (!Number.isFinite(monto)) return;

      const montoAbsoluto = Math.abs(monto);
      const categoria = obtenerNombreCategoria(item);
      categoriaTotales[categoria] =
        (categoriaTotales[categoria] || 0) + montoAbsoluto;
    });

    const totalSeleccionado = Object.values(categoriaTotales).reduce(
      (total, monto) => total + monto,
      0,
    );
    const categoriasDesglose = Object.entries(categoriaTotales)
      .map(([categoria, monto]) => ({
        categoria,
        monto,
        porcentaje:
          totalSeleccionado > 0
            ? ((monto / totalSeleccionado) * 100).toFixed(1)
            : "0",
      }))
      .sort((a, b) => b.monto - a.monto);

    return { movimientos, categoriasDesglose };
  }, [transaccionesFiltradas, categoriasSeleccionadas, tipoCategorias]);

  const { movimientos, categoriasDesglose } = datosProcesados;

  const velasDiarias = useMemo(() => {
    const eventos = movimientos
      .map((item, indice) => {
        const fechaCruda = item.fecha ?? item.created_at;
        if (!fechaCruda) return null;
        const fecha = obtenerClaveFechaTransaccion(fechaCruda);
        const monto = Number(item.monto);
        const tipo = item.tipo.toLowerCase().trim();
        if (
          !fecha ||
          !Number.isFinite(monto) ||
          (tipo !== "ingreso" && tipo !== "gasto")
        ) {
          return null;
        }
        const instante = Date.parse(fechaCruda);
        return {
          fecha,
          instante: Number.isFinite(instante) ? instante : indice,
          indice,
          delta: (tipo === "ingreso" ? 1 : -1) * Math.abs(monto),
        };
      })
      .filter((evento): evento is NonNullable<typeof evento> => evento !== null)
      .sort(
        (a, b) =>
          a.fecha.localeCompare(b.fecha) ||
          a.instante - b.instante ||
          a.indice - b.indice,
      );

    let balance = 0;
    const velas: VelaDiaria[] = [];
    eventos.forEach((evento) => {
      let vela = velas[velas.length - 1];
      if (!vela || vela.fecha !== evento.fecha) {
        vela = {
          fecha: evento.fecha,
          open: balance,
          high: balance,
          low: balance,
          close: balance,
        };
        velas.push(vela);
      }
      balance += evento.delta;
      vela.high = Math.max(vela.high, balance);
      vela.low = Math.min(vela.low, balance);
      vela.close = balance;
    });
    return velas;
  }, [movimientos]);

  const datosGrafico = useMemo(
    () =>
      categoriasDesglose.map((categoria, index) => ({
        name: categoria.categoria,
        population: categoria.monto,
        color: COLORES_CATEGORIAS[index % COLORES_CATEGORIAS.length],
        legendFontColor: "#cbd5e1",
        legendFontSize: 12,
      })),
    [categoriasDesglose],
  );
  const anchoGrafico = Math.max(
    1,
    anchoContenedorGrafico || Math.min(anchoPantalla - 64, 420),
  );
  const altoGrafico = 220;
  const totalGrafico = categoriasDesglose.reduce(
    (total, categoria) => total + categoria.monto,
    0,
  );
  const datosGraficoPositivos = datosGrafico.filter(
    (item) => item.population > 0,
  );
  const hayDatosParaGrafico = velasDiarias.length > 0;

  const renderizarGrafico = () => {
    if (tipoGrafico === "velas") {
      const margen = { izquierda: 10, derecha: 64, arriba: 18, abajo: 32 };
      const anchoArea = Math.max(
        1,
        anchoGrafico - margen.izquierda - margen.derecha,
      );
      const altoArea = altoGrafico - margen.arriba - margen.abajo;
      const valores = velasDiarias.flatMap((vela) => [vela.low, vela.high]);
      let minimo = Math.min(...valores);
      let maximo = Math.max(...valores);
      if (minimo === maximo) {
        const espacio = Math.max(1, Math.abs(minimo) * 0.05);
        minimo -= espacio;
        maximo += espacio;
      }
      const rango = maximo - minimo;
      const yDeValor = (valor: number) =>
        margen.arriba + ((maximo - valor) / rango) * altoArea;
      const paso = anchoArea / velasDiarias.length;
      const anchoCuerpo = Math.max(2, Math.min(13, paso * 0.55));
      const cantidadEtiquetas = Math.min(6, velasDiarias.length);
      const indicesEtiquetas = Array.from(
        new Set(
          Array.from({ length: cantidadEtiquetas }, (_, indice) =>
            Math.round(
              (indice * (velasDiarias.length - 1)) /
                Math.max(1, cantidadEtiquetas - 1),
            ),
          ),
        ),
      );
      const ultimaVela = velasDiarias[velasDiarias.length - 1];
      const colorUltimaVela =
        ultimaVela.close >= ultimaVela.open ? "#10b981" : "#ef4444";
      const niveles = Array.from(
        { length: 5 },
        (_, indice) => maximo - (rango * indice) / 4,
      );

      return (
        <Svg width={anchoGrafico} height={altoGrafico}>
          {niveles.map((nivel, indice) => {
            const y = yDeValor(nivel);
            return (
              <Fragment key={`nivel-${indice}`}>
                <Line
                  x1={margen.izquierda}
                  y1={y}
                  x2={anchoGrafico - margen.derecha}
                  y2={y}
                  stroke={tema.textoSecundario}
                  strokeOpacity={0.14}
                  strokeWidth={1}
                />
                <SvgText
                  x={anchoGrafico - 4}
                  y={y + 3}
                  fill={tema.textoSecundario}
                  fillOpacity={0.8}
                  fontSize={8}
                  textAnchor="end"
                >
                  {`S/ ${nivel.toFixed(0)}`}
                </SvgText>
              </Fragment>
            );
          })}
          {indicesEtiquetas.map((indice) => {
            const x = margen.izquierda + paso * (indice + 0.5);
            return (
              <Line
                key={`rejilla-${velasDiarias[indice].fecha}`}
                x1={x}
                y1={margen.arriba}
                x2={x}
                y2={margen.arriba + altoArea}
                stroke={tema.textoSecundario}
                strokeOpacity={0.1}
                strokeWidth={1}
              />
            );
          })}
          <Line
            x1={margen.izquierda}
            y1={yDeValor(ultimaVela.close)}
            x2={anchoGrafico - margen.derecha + 3}
            y2={yDeValor(ultimaVela.close)}
            stroke={colorUltimaVela}
            strokeOpacity={0.55}
            strokeDasharray="3 4"
            strokeWidth={1}
          />
          {velasDiarias.map((vela, indice) => {
            const x = margen.izquierda + paso * (indice + 0.5);
            const color = vela.close >= vela.open ? "#10b981" : "#ef4444";
            const yOpen = yDeValor(vela.open);
            const yClose = yDeValor(vela.close);
            return (
              <Fragment key={vela.fecha}>
                <Line
                  x1={x}
                  y1={yDeValor(vela.high)}
                  x2={x}
                  y2={yDeValor(vela.low)}
                  stroke={color}
                  strokeWidth={1.5}
                />
                <Rect
                  x={x - anchoCuerpo / 2}
                  y={Math.min(yOpen, yClose)}
                  width={anchoCuerpo}
                  height={Math.max(2, Math.abs(yClose - yOpen))}
                  fill={color}
                  rx={1}
                />
              </Fragment>
            );
          })}
          {indicesEtiquetas.map((indice) => {
            const x = margen.izquierda + paso * (indice + 0.5);
            return (
              <SvgText
                key={`fecha-${velasDiarias[indice].fecha}`}
                x={x}
                y={altoGrafico - 7}
                fill={tema.textoSecundario}
                fontSize={9}
                textAnchor="middle"
              >
                {obtenerEtiquetaCortaFecha(velasDiarias[indice].fecha)}
              </SvgText>
            );
          })}
          <Rect
            x={anchoGrafico - margen.derecha + 2}
            y={Math.max(
              margen.arriba,
              Math.min(
                margen.arriba + altoArea - 19,
                yDeValor(ultimaVela.close) - 9,
              ),
            )}
            width={58}
            height={18}
            rx={7}
            fill={colorUltimaVela}
          />
          <SvgText
            x={anchoGrafico - margen.derecha + 31}
            y={Math.max(
              margen.arriba + 12,
              Math.min(
                margen.arriba + altoArea - 7,
                yDeValor(ultimaVela.close) + 3,
              ),
            )}
            fill="#ffffff"
            fontSize={8}
            fontWeight="bold"
            textAnchor="middle"
          >
            {`S/ ${ultimaVela.close.toFixed(2)}`}
          </SvgText>
        </Svg>
      );
    }

    if (tipoGrafico === "dona") {
      const centroX = anchoGrafico / 2;
      const centroY = altoGrafico / 2;
      const radioExterior = Math.min(82, anchoGrafico * 0.3);
      const radioInterior = radioExterior * 0.63;
      let anguloActual = -Math.PI / 2;

      return (
        <View style={styles.donaContainer}>
          <Svg width={anchoGrafico} height={altoGrafico}>
            {datosGraficoPositivos.length === 1 ? (
              <Circle
                cx={centroX}
                cy={centroY}
                r={radioExterior}
                fill={datosGraficoPositivos[0].color}
              />
            ) : (
              datosGraficoPositivos.map((item) => {
                const inicio = anguloActual;
                const fin =
                  inicio + (item.population / totalGrafico) * 2 * Math.PI;
                anguloActual = fin;
                return (
                  <Path
                    key={item.name}
                    d={crearSegmentoDona(
                      centroX,
                      centroY,
                      radioExterior,
                      radioInterior,
                      inicio,
                      fin,
                    )}
                    fill={item.color}
                  />
                );
              })
            )}
            <Circle
              cx={centroX}
              cy={centroY}
              r={radioInterior}
              fill={tema.cardBg}
            />
          </Svg>
          <View style={styles.donaCentro}>
            <Text
              style={[styles.donaTextoTotal, { color: tema.textoSecundario }]}
            >
              Total
            </Text>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[styles.donaMontoTotal, { color: tema.textoPrincipal }]}
            >
              S/ {totalGrafico.toFixed(2)}
            </Text>
          </View>
        </View>
      );
    }

    const margenIzquierdo = 32;
    const margenSuperior = 32;
    const margenInferior = 50;
    const anchoContenido = Math.max(
      anchoGrafico,
      datosGraficoPositivos.length * 48,
    );
    const anchoArea = anchoContenido - margenIzquierdo - 8;
    const altoArea = altoGrafico - margenSuperior - margenInferior;
    const baseY = margenSuperior + altoArea;
    const maximo = Math.max(
      ...datosGraficoPositivos.map((item) => item.population),
      1,
    );
    const espacio = anchoArea / Math.max(1, datosGraficoPositivos.length);
    const anchoBarra = Math.min(34, espacio * 0.58);

    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Svg width={anchoContenido} height={altoGrafico}>
          <Line
            x1={margenIzquierdo}
            y1={baseY}
            x2={anchoContenido - 8}
            y2={baseY}
            stroke="#64748b"
            strokeWidth={1}
          />
          {datosGraficoPositivos.map((item, index) => {
            const altoBarra = (item.population / maximo) * altoArea;
            const x =
              margenIzquierdo + espacio * index + (espacio - anchoBarra) / 2;
            const y = baseY - altoBarra;
            return (
              <Fragment key={item.name}>
                <Rect
                  x={x}
                  y={y}
                  width={anchoBarra}
                  height={altoBarra}
                  rx={4}
                  fill={item.color}
                />
                <SvgText
                  x={x + anchoBarra / 2}
                  y={Math.max(14, y - 6)}
                  fill="#ffffff"
                  fontSize={9}
                  textAnchor="middle"
                >
                  {item.population.toFixed(0)}
                </SvgText>
                <SvgText
                  x={x + anchoBarra / 2}
                  y={baseY + 20}
                  fill="#cbd5e1"
                  fontSize={9}
                  textAnchor="middle"
                >
                  {item.name.length > 9
                    ? `${item.name.slice(0, 8)}…`
                    : item.name}
                </SvgText>
              </Fragment>
            );
          })}
        </Svg>
      </ScrollView>
    );
  };

  // Manejador del calendario
  const onChangeDate = (event: any, selectedDate?: Date) => {
    setShowPicker(false);
    if (!selectedDate) return;

    if (selectedDate > hoyDate) {
      mostrarAlerta("Fecha inválida", "No puedes seleccionar una fecha futura.");
      return;
    }

    if (tipoPicker === "inicio") {
      if (selectedDate > fechaFin) {
        mostrarAlerta(
          "Error",
          "La fecha de inicio no puede ser mayor a la fecha de fin.",
        );
      } else {
        setFechaInicio(selectedDate);
        setRangoPersonalizadoActivo(true);
      }
    } else {
      if (selectedDate < fechaInicio) {
        mostrarAlerta(
          "Error",
          "La fecha de fin no puede ser menor a la fecha de inicio.",
        );
      } else {
        setFechaFin(selectedDate);
        setRangoPersonalizadoActivo(true);
      }
    }
  };

  const seleccionarPeriodo = (periodo: FiltroFechaPreset) => {
    setFiltroFechaPreset(periodo);
    setRangoPersonalizadoActivo(false);
  };

  const abrirFiltrosAvanzados = () => {
    setTipoCategoriasBorrador(tipoCategorias);
    setCategoriasBorrador(categoriasSeleccionadas);
    setFiltrosAbiertos(true);
  };

  const limpiarFiltrosAvanzados = () => {
    setTipoCategoriasBorrador("ambos");
    setCategoriasBorrador([]);
  };

  const restablecerFiltros = () => {
    setBilleterasSeleccionadasIds([]);
    seleccionarPeriodo("todo");
    setCategoriasSeleccionadas([]);
    setTipoCategorias("ambos");
    setCategoriasBorrador([]);
    setTipoCategoriasBorrador("ambos");
    setShowPicker(false);
  };

  const abrirPicker = (tipo: "inicio" | "fin") => {
    setTipoPicker(tipo);
    setShowPicker(true);
  };

  const formatearFecha = (fecha: Date) => obtenerEtiquetaFecha(fecha);
  const filtrosActivos =
    tipoCategorias !== "ambos" || categoriasSeleccionadas.length > 0;

  return (
    <>
    <ScrollView
      style={[styles.container, { backgroundColor: tema.fondoApp }]}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.titulo, { color: tema.textoPrincipal }]}>
        📊 Resumen Financiero
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtroBilleteras}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPressIn={darFeedbackSeleccion}
          style={[
            styles.chipBilletera,
            {
              backgroundColor:
                billeterasSeleccionadasIds.length === 0
                  ? tema.primario
                  : tema.inputBg,
              borderColor:
                billeterasSeleccionadasIds.length === 0
                  ? tema.primario
                  : tema.bordeColor,
            },
          ]}
          onPress={() => setBilleterasSeleccionadasIds([])}
        >
          <Text
            style={[
              styles.textoChipBilletera,
              {
                color:
                  billeterasSeleccionadasIds.length === 0
                    ? tema.textoSobrePrimario
                    : tema.textoPrincipal,
              },
            ]}
          >
            🌐 Todo
          </Text>
        </TouchableOpacity>
        {billeteras.map((billetera) => {
          const billeteraId = Number(billetera.id);
          const activa = billeterasSeleccionadasIds.includes(billeteraId);

          return (
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              key={String(billetera.id)}
              style={[
                styles.chipBilletera,
                {
                  backgroundColor: activa ? tema.primario : tema.inputBg,
                  borderColor: activa ? tema.primario : tema.bordeColor,
                },
              ]}
              onPress={() =>
                setBilleterasSeleccionadasIds((seleccionadas) =>
                  seleccionadas.includes(billeteraId)
                    ? seleccionadas.filter((id) => id !== billeteraId)
                    : [...seleccionadas, billeteraId],
                )
              }
            >
              <Text
                style={[
                  styles.textoChipBilletera,
                  {
                    color: activa
                      ? tema.textoSobrePrimario
                      : tema.textoPrincipal,
                  },
                ]}
              >
                {billetera.emoji || "👛"} {billetera.nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={[styles.labelSub, { color: tema.textoSecundario }]}>
        Período
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtroBilleteras}
      >
        {OPCIONES_PERIODO.map((opcion) => {
          const activo =
            !rangoPersonalizadoActivo && filtroFechaPreset === opcion.id;
          return (
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              key={opcion.id}
              style={[
                styles.chipBilletera,
                {
                  backgroundColor: activo ? tema.primario : tema.inputBg,
                  borderColor: activo ? tema.primario : tema.bordeColor,
                },
              ]}
              onPress={() => seleccionarPeriodo(opcion.id)}
            >
              <Text
                style={[
                  styles.textoChipBilletera,
                  {
                    color: activo
                      ? tema.textoSobrePrimario
                      : tema.textoPrincipal,
                  },
                ]}
              >
                {opcion.etiqueta}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* FILTRO DE FECHAS */}
      <View
        style={[
          styles.cardFechas,
          { backgroundColor: tema.cardBg, borderColor: tema.bordeColor },
        ]}
      >
        <Text style={[styles.labelSub, { color: tema.textoSecundario }]}>
          Rango personalizado (opcional)
        </Text>
        <View style={styles.filaFechas}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPressIn={darFeedbackSeleccion}
            style={styles.botonFecha}
            onPress={() => abrirPicker("inicio")}
          >
            <Text style={[styles.labelSub, { color: tema.textoSecundario }]}>
              DESDE
            </Text>
            <Text style={[styles.textoFecha, { color: tema.primario }]}>
              {formatearFecha(fechaInicio)}
            </Text>
          </TouchableOpacity>

          <Text style={{ color: tema.textoSecundario, fontSize: 20 }}>-</Text>

          <TouchableOpacity
            activeOpacity={0.75}
            onPressIn={darFeedbackSeleccion}
            style={styles.botonFecha}
            onPress={() => abrirPicker("fin")}
          >
            <Text style={[styles.labelSub, { color: tema.textoSecundario }]}>
              HASTA
            </Text>
            <Text style={[styles.textoFecha, { color: tema.primario }]}>
              {formatearFecha(fechaFin)}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {showPicker && (
        <DateTimePicker
          value={tipoPicker === "inicio" ? fechaInicio : fechaFin}
          mode="date"
          display="default"
          onChange={onChangeDate}
          maximumDate={hoyDate}
        />
      )}

      <View
        style={[
          styles.card,
          { backgroundColor: tema.cardBg, borderColor: tema.bordeColor },
        ]}
      >
        <View style={styles.encabezadoGrafico}>
          <Text
            style={[
              styles.subtitulo,
              styles.tituloGrafico,
              { color: tema.textoPrincipal },
            ]}
          >
            Resumen del gráfico
          </Text>
          <TouchableOpacity
            activeOpacity={0.75}
            onPressIn={darFeedbackSeleccion}
            accessibilityLabel="Abrir filtros avanzados"
            accessibilityRole="button"
            style={[
              styles.botonFiltros,
              {
                backgroundColor: tema.inputBg,
                borderColor: tema.bordeColor,
              },
            ]}
            onPress={abrirFiltrosAvanzados}
          >
            <Text
              style={[styles.puntosFiltros, { color: tema.textoPrincipal }]}
            >
              ⋮
            </Text>
            {filtrosActivos && <View style={styles.insigniaFiltro} />}
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtroBilleteras}
        >
          {OPCIONES_GRAFICO.map((opcion) => {
            const activo = tipoGrafico === opcion.id;
            return (
              <TouchableOpacity
                key={opcion.id}
                style={[
                  styles.chipGrafico,
                  {
                    backgroundColor: activo ? tema.primario : tema.inputBg,
                    borderColor: activo ? tema.primario : tema.bordeColor,
                  },
                ]}
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                onPress={() => {
                  if (tipoGrafico === opcion.id) return;
                  opacidadGrafico.setValue(0.3);
                  setTipoGrafico(opcion.id);
                  Animated.timing(opacidadGrafico, {
                    toValue: 1,
                    duration: 180,
                    useNativeDriver: true,
                  }).start();
                }}
              >
                <Text
                  style={[
                    styles.textoChipBilletera,
                    {
                      color: activo
                        ? tema.textoSobrePrimario
                        : tema.textoPrincipal,
                    },
                  ]}
                >
                  {opcion.etiqueta}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <Animated.View
          style={[styles.graficoContainer, { opacity: opacidadGrafico }]}
          onLayout={(evento) => {
            const ancho = evento.nativeEvent.layout.width;
            if (ancho > 0 && ancho !== anchoContenedorGrafico) {
              setAnchoContenedorGrafico(ancho);
            }
          }}
        >
          {!hayDatosParaGrafico ? (
            <View style={styles.estadoVacioGrafico}>
              <Text
                style={[
                  styles.textoVacioTitulo,
                  { color: tema.textoPrincipal },
                ]}
              >
                Sin movimientos para este filtro
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.botonRestablecer,
                  { backgroundColor: tema.primario },
                ]}
                onPress={restablecerFiltros}
              >
                <Text
                  style={[
                    styles.textoBotonRestablecer,
                    { color: tema.textoSobrePrimario },
                  ]}
                >
                  Limpiar filtros
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {renderizarGrafico()}
              {categoriasDesglose.length > 0 && (
                <View style={styles.listaDesglose}>
                  {categoriasDesglose.map((categoria, index) => (
                    <View key={categoria.categoria} style={styles.catItem}>
                      <View style={styles.catHeader}>
                        <View style={styles.catLabel}>
                          <View
                            style={[
                              styles.leyendaColor,
                              { backgroundColor: datosGrafico[index].color },
                            ]}
                          />
                          <Text
                            style={[
                              styles.catNombre,
                              { color: tema.textoPrincipal },
                            ]}
                          >
                            {categoria.categoria}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.catMonto,
                            {
                              color: tema.textoSecundario,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          S/ {categoria.monto.toFixed(2)} ·{" "}
                          {categoria.porcentaje}%
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </Animated.View>
      </View>

      <Modal
        visible={filtrosAbiertos}
        transparent
        animationType="fade"
        onRequestClose={() => setFiltrosAbiertos(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalFiltros,
              { backgroundColor: tema.cardBg, borderColor: tema.bordeColor },
            ]}
          >
            <View style={styles.encabezadoModal}>
              <Text style={[styles.subtitulo, { color: tema.textoPrincipal }]}>
                Filtrado avanzado
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: tema.botonCancelarBg,
                }}
                accessibilityLabel="Cerrar filtros avanzados"
                onPress={() => setFiltrosAbiertos(false)}
              >
                <Text
                  style={[
                    styles.botonCerrarModal,
                    { color: "#FFFFFF" },
                  ]}
                >
                  ×
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.contenidoModal}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={[
                  styles.labelSub,
                  styles.tituloSeccionFiltro,
                  { color: tema.textoPrincipal },
                ]}
              >
                Tipos de movimiento
              </Text>
              <View style={styles.filaChips}>
                {OPCIONES_TIPO_CATEGORIAS.map((opcion) => {
                  const activo = tipoCategoriasBorrador === opcion.id;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      key={opcion.id}
                      style={[
                        styles.chipBilletera,
                        {
                          backgroundColor: activo
                            ? tema.primario
                            : tema.inputBg,
                          borderColor: activo ? tema.primario : tema.bordeColor,
                        },
                      ]}
                      onPress={() => setTipoCategoriasBorrador(opcion.id)}
                    >
                      <Text
                        style={[
                          styles.textoChipBilletera,
                          {
                            color: activo
                              ? tema.textoSobrePrimario
                              : tema.textoPrincipal,
                          },
                        ]}
                      >
                        {opcion.etiqueta}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text
                style={[
                  styles.labelSub,
                  styles.tituloSeccionFiltro,
                  { color: tema.textoPrincipal },
                ]}
              >
                Categorías
              </Text>
              <View style={styles.filaChips}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPressIn={darFeedbackSeleccion}
                  style={[
                    styles.chipBilletera,
                    {
                      backgroundColor:
                        categoriasBorrador.length === 0
                          ? tema.primario
                          : tema.inputBg,
                      borderColor:
                        categoriasBorrador.length === 0
                          ? tema.primario
                          : tema.bordeColor,
                    },
                  ]}
                  onPress={() => setCategoriasBorrador([])}
                >
                  <Text
                    style={[
                      styles.textoChipBilletera,
                      {
                        color:
                          categoriasBorrador.length === 0
                            ? tema.textoSobrePrimario
                            : tema.textoPrincipal,
                      },
                    ]}
                  >
                    Todas
                  </Text>
                </TouchableOpacity>
                {categoriasDisponibles.map((categoria) => {
                  const activa = categoriasBorrador.includes(categoria);
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      key={categoria}
                      style={[
                        styles.chipBilletera,
                        {
                          backgroundColor: activa
                            ? tema.primario
                            : tema.inputBg,
                          borderColor: activa ? tema.primario : tema.bordeColor,
                        },
                      ]}
                      onPress={() =>
                        setCategoriasBorrador((seleccionadas) =>
                          seleccionadas.includes(categoria)
                            ? seleccionadas.filter((item) => item !== categoria)
                            : [...seleccionadas, categoria],
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.textoChipBilletera,
                          {
                            color: activa
                              ? tema.textoSobrePrimario
                              : tema.textoPrincipal,
                          },
                        ]}
                      >
                        {categoria}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <View style={styles.accionesModal}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[styles.botonModal, { backgroundColor: tema.inputBg }]}
                onPress={limpiarFiltrosAvanzados}
              >
                <Text
                  style={[
                    styles.textoBotonRestablecer,
                    { color: tema.textoPrincipal },
                  ]}
                >
                  Limpiar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.botonModal,
                  { backgroundColor: tema.botonCancelarBg },
                ]}
                onPress={() => setFiltrosAbiertos(false)}
              >
                <Text
                  style={[
                    styles.textoBotonRestablecer,
                    { color: "#FFFFFF" },
                  ]}
                >
                  Cerrar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[styles.botonModal, { backgroundColor: tema.primario }]}
                onPress={() => {
                  setTipoCategorias(tipoCategoriasBorrador);
                  setCategoriasSeleccionadas(categoriasBorrador);
                  setFiltrosAbiertos(false);
                }}
              >
                <Text
                  style={[
                    styles.textoBotonRestablecer,
                    { color: tema.textoSobrePrimario },
                  ]}
                >
                  Aplicar
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
    <AlertaTemada
      visible={alertaTemada !== null}
      titulo={alertaTemada?.titulo || ""}
      mensaje={alertaTemada?.mensaje || ""}
      tipo={alertaTemada?.tipo}
      botones={alertaTemada?.botones || []}
      tema={tema}
      onCerrar={() => setAlertaTemada(null)}
    />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  titulo: { fontSize: 22, fontWeight: "700", marginBottom: 14, marginTop: 10 },
  filtroBilleteras: {
    alignItems: "center",
    paddingBottom: 12,
  },
  filaChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  chipBilletera: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8,
  },
  textoChipBilletera: { fontSize: 13, fontWeight: "600" },
  subtitulo: { fontSize: 16, fontWeight: "700", marginBottom: 14 },
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  encabezadoGrafico: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tituloGrafico: { marginBottom: 0 },
  botonFiltros: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  puntosFiltros: { color: "#ffffff", fontSize: 24, lineHeight: 27 },
  insigniaFiltro: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#f59e0b",
    borderWidth: 1,
    borderColor: "#ffffff",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
  },
  modalFiltros: {
    width: "100%",
    maxWidth: 480,
    maxHeight: "85%",
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
  },
  encabezadoModal: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  botonCerrarModal: { color: "#ffffff", fontSize: 28, lineHeight: 30 },
  contenidoModal: { flexGrow: 0, maxHeight: "65%", marginVertical: 8 },
  tituloSeccionFiltro: { marginTop: 10, marginBottom: 10 },
  accionesModal: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 8,
  },
  botonModal: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 11,
    borderRadius: 12,
  },
  estadoVacioGrafico: {
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  labelSub: { color: "#94a3b8", fontSize: 12, marginBottom: 4 },

  cardFechas: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  filaFechas: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  botonFecha: { alignItems: "center" },
  textoFecha: { fontSize: 16, fontWeight: "bold", marginTop: 2 },

  textoVacioTitulo: { fontSize: 18, fontWeight: "700", marginBottom: 6 },
  botonRestablecer: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  textoBotonRestablecer: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  chipGrafico: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    marginRight: 7,
  },
  graficoContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  listaDesglose: { width: "100%", marginTop: 14 },
  donaContainer: {
    width: "100%",
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  donaCentro: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  donaTextoTotal: { color: "#94a3b8", fontSize: 12 },
  donaMontoTotal: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    marginTop: 2,
  },
  catItem: { marginBottom: 12 },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  catLabel: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    marginRight: 8,
  },
  leyendaColor: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  catNombre: { fontSize: 14, fontWeight: "500" },
  catMonto: { fontSize: 13, fontWeight: "600" },
});
