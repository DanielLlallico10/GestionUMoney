import DateTimePicker from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../supabase";
import LoginScreen from "../components/LoginScreen";
import { useDailyMovementReminder } from "../hooks/use-daily-movement-reminder";
import ResumenStats from "./resumen";

// Colores para la app, con sus variantes de fondo, header, card y borde
const TEMAS = {
  morado: {
    nombre: "Morado",
    primario: "#8b5cf6",
    fondoHeader: "#7c3aed",
    fondoApp: "#0f172a",
    cardBg: "#1e293b",
    inputBg: "#0f172a",
    bordeColor: "#4c1d95",
  },
  verde: {
    nombre: "Verde",
    primario: "#10b981",
    fondoHeader: "#059669",
    fondoApp: "#064e3b",
    cardBg: "#065f46",
    inputBg: "#022c22",
    bordeColor: "#047857",
  },
  gris: {
    nombre: "Gris",
    primario: "#64748b",
    fondoHeader: "#475569",
    fondoApp: "#0f172a",
    cardBg: "#1e293b",
    inputBg: "#0f172a",
    bordeColor: "#334155",
  },
  amarillo: {
    nombre: "Amarillo",
    primario: "#f59e0b",
    fondoHeader: "#d97706",
    fondoApp: "#1c1917",
    cardBg: "#292524",
    inputBg: "#1c1917",
    bordeColor: "#78350f",
  },
};

// Barra de carga circular personalizada para mostrar el progreso de ahorro
const AnilloProgreso = ({
  porcentaje,
  colorPrimario,
  colorFondo,
  colorInterior,
  children,
}: any) => {
  const size = 220;
  const stroke = 8;
  const radius = size / 2;
  const grados = Math.min(Math.max(porcentaje, 0), 100) * 3.6;

  const rotacionDerecha = Math.min(grados, 180);
  const rotacionIzquierda = Math.max(grados - 180, 0);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: colorFondo,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
      }}
    >
      {/* Mitad Derecha */}
      <View
        style={{
          position: "absolute",
          width: radius,
          height: size,
          left: radius,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            width: size,
            height: size,
            borderRadius: radius,
            overflow: "hidden",
            position: "absolute",
            left: -radius,
            transform: [{ rotate: `${rotacionDerecha}deg` }],
          }}
        >
          <View
            style={{
              position: "absolute",
              width: radius,
              height: size,
              left: 0,
              backgroundColor: colorPrimario,
            }}
          />
        </View>
      </View>

      {/* Mitad Izquierda */}
      <View
        style={{
          position: "absolute",
          width: radius,
          height: size,
          left: 0,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            width: size,
            height: size,
            borderRadius: radius,
            overflow: "hidden",
            position: "absolute",
            left: 0,
            transform: [{ rotate: `${rotacionIzquierda}deg` }],
          }}
        >
          <View
            style={{
              position: "absolute",
              width: radius,
              height: size,
              left: radius,
              backgroundColor: colorPrimario,
            }}
          />
        </View>
      </View>

      {/* Hueco Central */}
      <View
        style={{
          width: size - stroke * 2,
          height: size - stroke * 2,
          borderRadius: radius - stroke,
          backgroundColor: colorInterior,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {children}
      </View>
    </View>
  );
};

// Pantalla principal de la app, con navegación entre Home, Resumen y Ahorros
export default function HomeScreen() {
  const [sesion, setSesion] = useState<any>(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  useDailyMovementReminder(Boolean(sesion));

  // Estado para manejar la lista de transacciones obtenidas desde Supabase
  useEffect(() => {
    // 1. Obtener sesión activa al abrir
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSesion(session);
      setCargandoSesion(false);
      if (session) {
        obtenerTransacciones();
      }
    });

    // 2. Escuchar cambios de estado de autenticación
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSesion(session);
      if (session) {
        obtenerTransacciones();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const [transacciones, setTransacciones] = useState<any[]>([]);

  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");

  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState("Antojitos");
  const [categoriaPersonalizada, setCategoriaPersonalizada] = useState("");
  const [emojiPersonalizado, setEmojiPersonalizado] = useState("📌");

  const [fechaSeleccionada, setFechaSeleccionada] = useState<Date | null>(null);
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [filtrandoPorFecha, setFiltrandoPorFecha] = useState(false);

  // Navegación inferior entre Home, Resumen y Ahorros
  const [tabActiva, setTabActiva] = useState(0);

  // Modal central tipo globo para el botón (+)
  const [modalMasVisible, setModalMasVisible] = useState(false);

  // Meta de ahorro
  const [metaAhorro, setMetaAhorro] = useState<number>(100);
  const [modalMetaVisible, setModalMetaVisible] = useState(false);
  const [nuevaMetaInput, setNuevaMetaInput] = useState("");

  // Lista de metas ya completadas traídas desde la tabla ahorros_main
  const [ahorrosMainList, setAhorrosMainList] = useState<any[]>([]);

  // Controla si la ventana para extraer metas completadas está abierta o cerrada
  const [modalExtraerVisible, setModalExtraerVisible] = useState(false);

  // Guarda temporalmente la meta que tocaste para escribirle un comentario antes de extraer
  const [metaParaExtraer, setMetaParaExtraer] = useState<any>(null);

  // Guarda el comentario opcional que escribas (ej. "Pago de matrícula")
  const [comentarioRetiro, setComentarioRetiro] = useState("");
  const [temaActual, setTemaActual] = useState<keyof typeof TEMAS>("morado");
  const [modalColoresVisible, setModalColoresVisible] = useState(false);

  // Finalidad del ahorro en curso (ej. "Ahorros para Carro")
  const [finalidadAhorro, setFinalidadAhorro] = useState("");
  const [nuevaFinalidadInput, setNuevaFinalidadInput] = useState("");

  // Menú de los 3 puntitos superiores en Ahorros
  const [modalOpcionesAhorroVisible, setModalOpcionesAhorroVisible] =
    useState(false);

  const tema = TEMAS[temaActual];

  const categoriasDisponibles = [
    { nombre: "Antojitos", emoji: "🍫" },
    { nombre: "Pasaje", emoji: "🚌" },
    { nombre: "Comida", emoji: "🍽️" },
    { nombre: "Otros", emoji: "✨" },
  ];

  async function obtenerTransacciones() {
    const { data } = await supabase
      .from("transacciones")
      .select("*")
      .order("created_at", { ascending: false });
    setTransacciones(data || []);
  }

  // 1. Trae todas las metas completadas desde Supabase
  async function obtenerAhorrosMain() {
    const { data, error } = await supabase
      .from("ahorros_main")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error) {
      setAhorrosMainList(data || []);
    }
  }

  // 2. Transfiere el dinero elegido a 'transacciones' y lo saca de 'ahorros_main'
  const confirmarExtraccionMeta = async () => {
    if (!metaParaExtraer) return;

    const nombreMeta = metaParaExtraer.concepto || "Meta completada";
    const detalleExtra = comentarioRetiro.trim()
      ? ` (${comentarioRetiro.trim()})`
      : "";

    // Paso A: Crear el ingreso en el Balance General con el nombre + comentario opcional
    const { error: errorInsert } = await supabase.from("transacciones").insert([
      {
        concepto: `Retiro ahorro: ${nombreMeta}${detalleExtra}`,
        monto: Number(metaParaExtraer.monto),
        tipo: "ingreso",
        categoria: "💰 Retiro Ahorro",
      },
    ]);

    if (errorInsert) {
      Alert.alert("Error", "No se pudo transferir el dinero a transacciones.");
      return;
    }

    // Paso B: Eliminar esa meta ya cobrada de ahorros_main
    await supabase.from("ahorros_main").delete().eq("id", metaParaExtraer.id);

    // Paso C: Limpiar estados y refrescar ambas listas
    setMetaParaExtraer(null);
    setComentarioRetiro("");
    setModalExtraerVisible(false);
    obtenerTransacciones();
    obtenerAhorrosMain();
  };

  const ahorrosList = transacciones.filter(
    (t) => t.categoria && t.categoria.startsWith("🐷"),
  );
  const transaccionesNormales = transacciones.filter(
    (t) => !t.categoria || !t.categoria.startsWith("🐷"),
  );

  const tituloMetaActivo =
    finalidadAhorro ||
    (ahorrosList[0]?.concepto?.startsWith("Depósito Ahorro - ")
      ? ahorrosList[0].concepto.replace("Depósito Ahorro - ", "")
      : "");

  const calculoBruto = transaccionesNormales.reduce((acc, curr) => {
    const valor = curr.monto || 0;
    return curr.tipo === "ingreso" ? acc + valor : acc - valor;
  }, 0);

  const totalAhorrado = ahorrosList.reduce(
    (acc, curr) => acc + (curr.monto || 0),
    0,
  );
  const totalBalance =
    parseFloat((calculoBruto - totalAhorrado).toFixed(2)) === 0
      ? 0
      : parseFloat((calculoBruto - totalAhorrado).toFixed(2));

  // Función para agregar una transacción (gasto o ingreso) con validaciones y guardado en Supabase
  const agregarTransaccion = async (tipo: "gasto" | "ingreso") => {
    if (!concepto || !monto) {
      Alert.alert(
        "Campos incompletos",
        "Por favor llena el concepto y el monto.",
      );
      return;
    }

    let montoNum = parseFloat(monto.replace(/,/g, ""));
    if (isNaN(montoNum) || montoNum <= 0) {
      Alert.alert("Monto inválido", "Ingresa una cantidad numérica válida.");
      return;
    }

    if (tipo === "gasto" && montoNum > totalBalance) {
      Alert.alert(
        "Saldo insuficiente",
        "No puedes gastar más de lo que tienes en tu balance.",
      );
      return;
    }

    let emojiFinal = "📌";
    let categoriaFinal = categoriaSeleccionada;

    if (categoriaSeleccionada === "Otros") {
      categoriaFinal = categoriaPersonalizada.trim() || "General";
      emojiFinal = emojiPersonalizado.trim() || "📌";
    } else {
      const encontrada = categoriasDisponibles.find(
        (c) => c.nombre === categoriaSeleccionada,
      );
      if (encontrada) emojiFinal = encontrada.emoji;
    }

    const { error } = await supabase.from("transacciones").insert([
      {
        concepto: concepto.trim(),
        monto: montoNum,
        tipo: tipo,
        categoria: `${emojiFinal} ${categoriaFinal}`,
      },
    ]);

    if (!error) {
      setConcepto("");
      setMonto("");
      setCategoriaPersonalizada("");
      setModalMasVisible(false);
      setTabActiva(0);
      obtenerTransacciones();
    } else {
      Alert.alert("Error", error.message);
    }
  };

  // Función para depositar dinero al chanchito de ahorro, con validaciones y llamada a función SQL en Supabase
  const depositarAlChanchito = async () => {
    if (!monto) {
      Alert.alert("Monto incompleto", "Ingresa cuánto deseas ahorrar.");
      return;
    }

    const montoNum = parseFloat(monto.replace(/,/g, ""));
    if (isNaN(montoNum) || montoNum <= 0) {
      Alert.alert("Monto inválido", "Ingresa una cantidad válida.");
      return;
    }

    if (montoNum > totalBalance) {
      Alert.alert(
        "Saldo insuficiente",
        "El monto que quieres meter al chanchito es mayor a tu balance disponible.",
      );
      return;
    }

    const { data, error } = await supabase.rpc("depositar_al_chanchito", {
      p_monto: montoNum,
      p_meta: metaAhorro,
      p_finalidad: tituloMetaActivo || "Meta del chanchito",
    });

    if (error) {
      Alert.alert(
        "No se pudo completar el depósito",
        `Verifica que hayas creado la tabla ahorros_main y la función SQL depositar_al_chanchito.\n\n${error.message}`,
      );
      return;
    }

    setMonto("");
    setModalMasVisible(false);
    setTabActiva(2);
    await obtenerTransacciones();

    if (data?.completada) {
      Alert.alert(
        "🎉 ¡LOGRASTE TU META!",
        `Se enviaron S/ ${formatearMonto(Number(data.meta))} a ahorros_main.${Number(data.excedente) > 0 ? `\n\nEl excedente de S/ ${formatearMonto(Number(data.excedente))} volvió a tu balance general.` : ""}\n\n¡Tu chanchito está listo para comenzar de nuevo!`,
      );
      setFinalidadAhorro("");
      await obtenerAhorrosMain();
    }
  };

  // Función para eliminar una transacción, con confirmación y manejo de errores
  const eliminarTransaccion = (item: any) => {
    const esIngreso = item.tipo === "ingreso";
    Alert.alert(
      "Eliminar movimiento",
      `¿Deseas eliminar «${item.concepto}» por S/ ${formatearMonto(item.monto || 0)}? ${esIngreso ? "Al eliminar este ingreso, tu balance disminuirá." : "Al eliminar este gasto, el dinero volverá a tu balance disponible."}`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, eliminar",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase
              .from("transacciones")
              .delete()
              .eq("id", item.id);
            if (error) {
              Alert.alert(
                "Error",
                `No se pudo eliminar el movimiento: ${error.message}`,
              );
              return;
            }
            await obtenerTransacciones();
          },
        },
      ],
    );
  };

  // Función para eliminar un depósito de ahorro, con confirmación y manejo de errores
  const eliminarDepositoAhorro = async (item: any) => {
    Alert.alert(
      "Retirar del Chanchito",
      `¿Deseas retirar S/ ${item.monto} y devolver el dinero a tu balance general?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, retirar",
          onPress: async () => {
            await supabase.from("transacciones").delete().eq("id", item.id);
            obtenerTransacciones();
          },
        },
      ],
    );
  };

  // Función para disolver todo el chanchito de ahorro, con confirmación y manejo de errores
  const disolverChanchito = () => {
    if (ahorrosList.length === 0) return;
    Alert.alert(
      "Disolver Chanchito 🐷",
      "¿Estás seguro? Todo el dinero acumulado regresará a tu balance general disponible.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, disolver",
          onPress: async () => {
            for (let ahorro of ahorrosList) {
              await supabase.from("transacciones").delete().eq("id", ahorro.id);
            }
            setFinalidadAhorro("");
            obtenerTransacciones();
          },
        },
      ],
    );
  };

  // Función para formatear montos numéricos a formato de moneda con dos decimales
  const formatearMonto = (valor: number) => {
    if (isNaN(valor)) return "0";
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: valor % 1 !== 0 ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(valor);
  };

  // Función para obtener una etiqueta de fecha legible según la fecha ISO proporcionada
  const obtenerEtiquetaFecha = (fecha: string | Date) => {
    if (!fecha) return "Anterior";
    const fechaTransaccion =
      fecha instanceof Date ? new Date(fecha.getTime()) : new Date(fecha);
    const hoy = new Date();
    fechaTransaccion.setHours(0, 0, 0, 0);
    hoy.setHours(0, 0, 0, 0);
    const dif = Math.round(
      (hoy.getTime() - fechaTransaccion.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (dif === 0) return "HOY";
    if (dif === 1) return "AYER";
    if (dif === 2) return "ANTEAYER";
    if (fechaTransaccion.getFullYear() !== hoy.getFullYear())
      return fechaTransaccion.toLocaleDateString();
    return fechaTransaccion
      .toLocaleDateString("es-ES", { day: "numeric", month: "short" })
      .toUpperCase();
  };

  // Filtra las transacciones normales según la fecha seleccionada si se está filtrando
  const transaccionesFiltradas =
    filtrandoPorFecha && fechaSeleccionada
      ? transaccionesNormales.filter((i) => {
          const d = new Date(i.created_at);
          return (
            d.getDate() === fechaSeleccionada.getDate() &&
            d.getMonth() === fechaSeleccionada.getMonth() &&
            d.getFullYear() === fechaSeleccionada.getFullYear()
          );
        })
      : transaccionesNormales;

  const transaccionesConSeccion = transaccionesFiltradas.map((i) => ({
    ...i,
    seccionFecha: obtenerEtiquetaFecha(i.created_at),
  }));
  const ahorrosConSeccion = ahorrosList.map((i) => ({
    ...i,
    seccionFecha: obtenerEtiquetaFecha(i.created_at),
  }));

  const porcentajeAhorro =
    metaAhorro > 0
      ? Math.min(Math.round((totalAhorrado / metaAhorro) * 100), 100)
      : 0;
  const cerrarSesion = async () => {
    Alert.alert(
      "Cerrar Sesión",
      "¿Estás seguro de que deseas salir de tu cuenta?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, salir",
          style: "destructive",
          onPress: async () => {
            await supabase.auth.signOut();
          },
        },
      ],
    );
  };

  //
  if (cargandoSesion) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: tema.fondoApp, justifyContent: "center" },
        ]}
      >
        <Text style={{ color: "#ffffff", textAlign: "center" }}>
          Cargando sesión...
        </Text>
      </View>
    );
  }

  if (!sesion) {
    return <LoginScreen onLoginSuccess={obtenerTransacciones} />;
  }
  // Si hay sesión activa, mostrar la pantalla principal de la app
  return (
    <View style={[styles.container, { backgroundColor: tema.fondoApp }]}>
      <StatusBar barStyle="light-content" />

      {/* SECCIÓN 1: HOME (CUENTAS) */}
      {tabActiva === 0 && (
        <View style={[styles.tabContent, { paddingBottom: 5 }]}>
          <View
            style={[
              styles.header,
              { backgroundColor: tema.fondoHeader, marginBottom: 8 },
            ]}
          >
            <View style={styles.headerTopRow}>
              <Text style={styles.subTitle}>Balance actual</Text>
              <TouchableOpacity
                style={[
                  styles.logoutButton,
                  { flexDirection: "row", alignItems: "center", gap: 4 },
                ]}
                onPress={cerrarSesion}
              >
                <Text style={{ fontSize: 12 }}>🚪</Text>
                <Text style={styles.logoutText}>Salir</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceAmount}>
                {formatearMonto(totalBalance)}
              </Text>
              <Text style={styles.currencyText}>PEN</Text>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 120 }}
          >
            <View style={styles.listContainer}>
              <View style={styles.listHeaderRow}>
                <Text style={styles.sectionTitle}>
                  {filtrandoPorFecha && fechaSeleccionada
                    ? `Registros de ${obtenerEtiquetaFecha(fechaSeleccionada)}`
                    : "Historial Reciente"}
                </Text>

                <View style={styles.calendarButtonsRow}>
                  <TouchableOpacity
                    style={[
                      styles.calendarButton,
                      { backgroundColor: tema.fondoHeader },
                    ]}
                    onPress={() => setMostrarCalendario(true)}
                  >
                    <Text style={styles.calendarButtonText}>📅 Buscar</Text>
                  </TouchableOpacity>
                  {filtrandoPorFecha && (
                    <TouchableOpacity
                      style={styles.clearFilterButton}
                      onPress={() => setFiltrandoPorFecha(false)}
                    >
                      <Text style={styles.clearFilterText}>Ver Todo</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {mostrarCalendario && (
                <DateTimePicker
                  value={fechaSeleccionada || new Date()}
                  mode="date"
                  display="default"
                  onChange={(e, d) => {
                    setMostrarCalendario(false);
                    if (d) {
                      setFechaSeleccionada(d);
                      setFiltrandoPorFecha(true);
                    }
                  }}
                />
              )}

              {transaccionesConSeccion.length === 0 ? (
                <View
                  style={[
                    styles.emptyContainerCard,
                    { backgroundColor: tema.cardBg },
                  ]}
                >
                  <Text style={styles.emptyText}>
                    No hubo registros ese día
                  </Text>
                  <Image
                    source={require("./Assets/ImgDecorative-Registros.png")}
                    style={styles.emptyImageSmall}
                  />
                </View>
              ) : (
                transaccionesConSeccion.map((item, index) => {
                  const esIngreso = item.tipo === "ingreso";
                  const montoFormateado = formatearMonto(item.monto || 0);
                  const mostrarEncabezado =
                    !filtrandoPorFecha &&
                    (index === 0 ||
                      transaccionesConSeccion[index - 1].seccionFecha !==
                        item.seccionFecha);
                  const partesCat = item.categoria
                    ? item.categoria.split(" ")
                    : ["📌", "General"];

                  return (
                    <View key={item.id?.toString() || index}>
                      {mostrarEncabezado && (
                        <Text
                          style={[
                            styles.dateHeaderLabel,
                            { color: tema.primario },
                          ]}
                        >
                          {item.seccionFecha}
                        </Text>
                      )}
                      <View
                        style={[
                          styles.transactionCard,
                          { backgroundColor: tema.cardBg },
                        ]}
                      >
                        <View style={styles.transactionLeft}>
                          <View
                            style={[
                              styles.categoryIconContainer,
                              { backgroundColor: tema.inputBg },
                            ]}
                          >
                            <Text style={styles.categoryEmoji}>
                              {partesCat[0]}
                            </Text>
                          </View>
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={styles.itemConcepto}>
                              {item.concepto}
                            </Text>
                            <Text style={styles.itemCategoria}>
                              {partesCat.slice(1).join(" ")}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.montoYAcciones}>
                          <Text
                            style={[
                              styles.itemMonto,
                              { color: esIngreso ? "#22c55e" : "#f43f5e" },
                            ]}
                          >
                            {esIngreso
                              ? `+ S/ ${montoFormateado}`
                              : `- S/ ${montoFormateado}`}
                          </Text>
                          <TouchableOpacity
                            onPress={() => eliminarTransaccion(item)}
                            accessibilityRole="button"
                            accessibilityLabel={`Opciones para ${item.concepto}`}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Text style={styles.threeDots}>⋮</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>
      )}

      {/* 📊 TAB 1: RESUMEN Y ESTADÍSTICAS */}
      <View style={{ flex: 1, display: tabActiva === 1 ? "flex" : "none" }}>
        <ResumenStats transacciones={transacciones} tema={tema} />
      </View>

      {/* SECCIÓN 3: AHORROS */}
      {tabActiva === 2 && (
        <ScrollView
          style={styles.tabContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Cabecera superior con título de finalidad y botón de 3 puntitos */}
          <View
            style={{
              width: "100%",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
              position: "relative",
              minHeight: 40,
            }}
          >
            <Text
              style={{
                color: "#ffffff",
                fontSize: 18,
                fontWeight: "bold",
                textAlign: "center",
                width: "75%",
                minWidth: 0,
                flexShrink: 1,
              }}
            >
              {tituloMetaActivo ? `🎯 ${tituloMetaActivo}` : "🎯 FINALIDAD"}
            </Text>

            <TouchableOpacity
              onPress={() => setModalOpcionesAhorroVisible(true)}
              style={{
                position: "absolute",
                right: 0,
                backgroundColor: tema.cardBg,
                width: 38,
                height: 38,
                borderRadius: 19,
                justifyContent: "center",
                alignItems: "center",
                borderWidth: 1,
                borderColor: tema.bordeColor,
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text
                style={{ color: "#ffffff", fontSize: 20, fontWeight: "bold" }}
              >
                ⋮
              </Text>
            </TouchableOpacity>
          </View>

          {/* Badge con el monto objetivo */}
          <View style={styles.metaSuperiorContainer}>
            <Text style={styles.metaSuperiorTextoUnido}>
              🚩 META: S/ {formatearMonto(metaAhorro)}
            </Text>
          </View>

          <View style={styles.chanchitoMainContainer}>
            {/* Círculo de progreso fluido */}
            <AnilloProgreso
              porcentaje={porcentajeAhorro}
              colorPrimario={tema.primario}
              colorFondo={tema.bordeColor}
              colorInterior={tema.cardBg}
            >
              {/* Imagen Cerdito.png extra grande ocupando el área */}
              <Image
                source={require("./Assets/Cerdito.png")}
                style={styles.cerditoImagenExtraGrande}
              />
            </AnilloProgreso>

            {ahorrosList.length > 0 && (
              <TouchableOpacity
                style={styles.disolverBtn}
                onPress={disolverChanchito}
              >
                <Text style={styles.disolverBtnText}>
                  💥 Disolver Chanchito (Retirar todo)
                </Text>
              </TouchableOpacity>
            )}

            <Text style={styles.sectionTitleHistorial}>
              Historial del Chanchito
            </Text>

            {ahorrosConSeccion.length === 0 ? (
              <Text style={styles.sinAhorrosText}>
                Aún no tienes ahorros registrados. ¡Usa el botón + para empezar!
              </Text>
            ) : (
              ahorrosConSeccion.map((item, index) => {
                const montoFormateado = formatearMonto(item.monto || 0);
                const mostrarEncabezado =
                  index === 0 ||
                  ahorrosConSeccion[index - 1].seccionFecha !==
                    item.seccionFecha;

                return (
                  <View
                    key={item.id?.toString() || index}
                    style={{ width: "100%" }}
                  >
                    {mostrarEncabezado && (
                      <Text
                        style={[
                          styles.dateHeaderLabel,
                          { color: tema.primario },
                        ]}
                      >
                        {item.seccionFecha}
                      </Text>
                    )}
                    <View
                      style={[
                        styles.transactionCard,
                        { backgroundColor: tema.cardBg },
                      ]}
                    >
                      <View style={styles.transactionLeft}>
                        <View
                          style={[
                            styles.categoryIconContainer,
                            { backgroundColor: tema.inputBg },
                          ]}
                        >
                          <Text style={styles.categoryEmoji}>🪙</Text>
                        </View>
                        <View>
                          <Text style={styles.itemConcepto}>
                            Depósito Ahorro
                          </Text>
                          <Text style={styles.itemCategoria}>
                            Ahorro registrado
                          </Text>
                        </View>
                      </View>
                      <View style={styles.montoYAcciones}>
                        <Text style={[styles.itemMonto, { color: "#22c55e" }]}>
                          + S/ {montoFormateado}
                        </Text>
                        <TouchableOpacity
                          onPress={() => eliminarDepositoAhorro(item)}
                        >
                          <Text style={styles.threeDots}>⋮</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      )}

      {/* MODAL GLOBO FLOTANTE INDEPENDIENTE */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalMasVisible}
        onRequestClose={() => setModalMasVisible(false)}
      >
        <View style={styles.modalGloboOverlay}>
          <View
            style={[
              styles.modalGloboContent,
              { backgroundColor: tema.cardBg, borderColor: tema.bordeColor },
            ]}
          >
            {/* GLOBO DE HOME */}
            {tabActiva === 0 && (
              <View>
                <Text style={styles.chanchitoFormHeader}>
                  ⚡ Registrar Movimiento
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                    },
                  ]}
                  placeholder="Concepto (ej. Almuerzo)"
                  placeholderTextColor="#94a3b8"
                  value={concepto}
                  onChangeText={setConcepto}
                />
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                    },
                  ]}
                  placeholder="Monto (ej. 15.50)"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                  value={monto}
                  onChangeText={setMonto}
                />

                <Text style={styles.labelCategoria}>Categoría:</Text>
                <View style={styles.categoriasRow}>
                  {categoriasDisponibles.map((cat) => (
                    <TouchableOpacity
                      key={cat.nombre}
                      style={[
                        styles.categoriaChip,
                        {
                          backgroundColor: tema.inputBg,
                          borderColor: tema.bordeColor,
                        },
                        categoriaSeleccionada === cat.nombre && {
                          backgroundColor: tema.primario,
                          borderColor: tema.primario,
                        },
                      ]}
                      onPress={() => setCategoriaSeleccionada(cat.nombre)}
                    >
                      <Text style={styles.chipEmoji}>{cat.emoji}</Text>
                      <Text
                        style={[
                          styles.categoriaChipText,
                          categoriaSeleccionada === cat.nombre &&
                            styles.categoriaChipTextActivo,
                        ]}
                      >
                        {cat.nombre}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {categoriaSeleccionada === "Otros" && (
                  <View style={styles.otrosContainer}>
                    <TextInput
                      style={[
                        styles.inputEmoji,
                        {
                          backgroundColor: tema.inputBg,
                          borderColor: tema.bordeColor,
                        },
                      ]}
                      placeholder="Emoji"
                      maxLength={2}
                      value={emojiPersonalizado}
                      onChangeText={setEmojiPersonalizado}
                    />
                    <TextInput
                      style={[
                        styles.inputCustomCat,
                        {
                          backgroundColor: tema.inputBg,
                          borderColor: tema.bordeColor,
                        },
                      ]}
                      placeholder="Nombre categoría"
                      placeholderTextColor="#94a3b8"
                      value={categoriaPersonalizada}
                      onChangeText={setCategoriaPersonalizada}
                    />
                  </View>
                )}

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.button, styles.buttonIngreso]}
                    onPress={() => agregarTransaccion("ingreso")}
                  >
                    <Text style={styles.buttonTextLight}>+ Ingreso</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.buttonGasto]}
                    onPress={() => agregarTransaccion("gasto")}
                  >
                    <Text style={styles.buttonTextLight}>- Gasto</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* GLOBO DE AHORROS */}
            {tabActiva === 2 && (
              <View>
                <Text style={styles.chanchitoFormHeader}>
                  🐷 Depositar a tu Chanchito
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                    },
                  ]}
                  placeholder="Monto a guardar (ej. 50)"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                  value={monto}
                  onChangeText={setMonto}
                />
                <TouchableOpacity
                  style={[styles.buttonFull, { backgroundColor: "#22c55e" }]}
                  onPress={depositarAlChanchito}
                >
                  <Text style={styles.buttonTextLight}>
                    Guardar en Chanchito
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              style={styles.cerrarGloboBtn}
              onPress={() => setModalMasVisible(false)}
            >
              <Text style={styles.cerrarGloboText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalOpcionesAhorroVisible}
        onRequestClose={() => setModalOpcionesAhorroVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg, width: "85%" },
            ]}
          >
            <Text style={styles.modalTitle}>Opciones del Chanchito 🐷</Text>

            {/* Opción 1: Configurar nombre y meta (bloqueada si ya hay ahorros) */}
            <TouchableOpacity
              style={[
                styles.buttonFull,
                {
                  backgroundColor:
                    ahorrosList.length === 0 ? tema.primario : "#334155",
                  marginBottom: 10,
                  opacity: ahorrosList.length === 0 ? 1 : 0.6,
                  width: "100%",
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                },
              ]}
              onPress={() => {
                setModalOpcionesAhorroVisible(false);
                if (ahorrosList.length > 0) {
                  Alert.alert(
                    "Meta bloqueada 🔒",
                    "Ya tienes dinero ahorrado en esta meta. Para cambiar el nombre o el monto, primero debes completarla o disolver el chanchito.",
                  );
                  return;
                }
                setNuevaFinalidadInput(finalidadAhorro);
                setNuevaMetaInput(String(metaAhorro));
                setModalMetaVisible(true);
              }}
            >
              <Text style={[styles.buttonTextLight, { textAlign: "center" }]}>
                {ahorrosList.length === 0
                  ? "✏️ Configurar Meta y Finalidad"
                  : "🔒 Meta en curso (Bloqueada)"}
              </Text>
            </TouchableOpacity>

            {/* Opción 2: Extraer metas completadas de ahorros_main */}
            <TouchableOpacity
              style={[
                styles.buttonFull,
                {
                  backgroundColor: "#10b981",
                  marginBottom: 10,
                  width: "100%",
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  alignItems: "center",
                  justifyContent: "center",
                },
              ]}
              onPress={() => {
                setModalOpcionesAhorroVisible(false);
                obtenerAhorrosMain();
                setModalExtraerVisible(true);
              }}
            >
              <Text style={[styles.buttonTextLight, { textAlign: "center" }]}>
                🏦 Extraer Metas Completadas ({ahorrosMainList.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.cerrarGloboBtn, { width: "100%" }]}
              onPress={() => setModalOpcionesAhorroVisible(false)}
            >
              <Text style={styles.cerrarGloboText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL CAMBIAR META */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalMetaVisible}
        onRequestClose={() => setModalMetaVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg },
            ]}
          >
            <Text style={styles.modalTitle}>Configurar Meta de Ahorro</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Finalidad (ej. Ahorros para Carro)"
              placeholderTextColor="#94a3b8"
              value={nuevaFinalidadInput}
              onChangeText={setNuevaFinalidadInput}
            />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Nueva meta (ej. 500)"
              placeholderTextColor="#94a3b8"
              keyboardType="decimal-pad"
              value={nuevaMetaInput}
              onChangeText={setNuevaMetaInput}
            />
            <TouchableOpacity
              style={[
                styles.cerrarModalBtn,
                {
                  backgroundColor: tema.primario,
                  width: "100%",
                  alignItems: "center",
                },
              ]}
              onPress={() => {
                const val = parseFloat(nuevaMetaInput);
                if (!isNaN(val) && val > 0) setMetaAhorro(val);
                setFinalidadAhorro(nuevaFinalidadInput.trim());
                setModalMetaVisible(false);
                setNuevaMetaInput("");
              }}
            >
              <Text style={styles.cerrarModalText}>Guardar Meta</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.cerrarGloboBtn, { width: "100%", marginTop: 10 }]}
              onPress={() => {
                setModalMetaVisible(false);
                setNuevaMetaInput("");
                setNuevaFinalidadInput("");
              }}
            >
              <Text style={styles.cerrarGloboText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalExtraerVisible}
        onRequestClose={() => {
          setModalExtraerVisible(false);
          setMetaParaExtraer(null);
          setComentarioRetiro("");
        }}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg, width: "90%" },
            ]}
          >
            <Text style={styles.modalTitle}>🏦 Metas Completadas</Text>

            {ahorrosMainList.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 18 }}>
                <Image
                  source={require("./Assets/ImgDecorative-Registros.png")}
                  style={styles.emptyImageSmall}
                />
                <Text
                  style={[
                    styles.emptyText,
                    { marginTop: 12, textAlign: "center" },
                  ]}
                >
                  Aún no tienes metas completadas para extraer
                </Text>
              </View>
            ) : metaParaExtraer ? (
              <View style={{ width: "100%" }}>
                <Text
                  style={{
                    color: "#ffffff",
                    fontSize: 16,
                    fontWeight: "bold",
                    marginBottom: 4,
                  }}
                >
                  {metaParaExtraer.concepto || "Meta completada"}
                </Text>
                <Text
                  style={{
                    color: "#22c55e",
                    fontSize: 18,
                    fontWeight: "bold",
                    marginBottom: 12,
                  }}
                >
                  S/ {formatearMonto(Number(metaParaExtraer.monto || 0))}
                </Text>

                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                      width: "100%",
                    },
                  ]}
                  placeholder="Comentario opcional (ej. Compra de repuestos)"
                  placeholderTextColor="#94a3b8"
                  value={comentarioRetiro}
                  onChangeText={setComentarioRetiro}
                />

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    style={[styles.button, { backgroundColor: "#475569" }]}
                    onPress={() => {
                      setMetaParaExtraer(null);
                      setComentarioRetiro("");
                    }}
                  >
                    <Text style={styles.buttonTextLight}>Volver</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.button, styles.buttonIngreso]}
                    onPress={confirmarExtraccionMeta}
                  >
                    <Text style={styles.buttonTextLight}>
                      Extraer al Balance
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 280, width: "100%" }}>
                {ahorrosMainList.map((meta) => (
                  <TouchableOpacity
                    key={meta.id}
                    style={[
                      styles.transactionCard,
                      {
                        backgroundColor: tema.inputBg,
                        borderWidth: 1,
                        borderColor: tema.bordeColor,
                      },
                    ]}
                    onPress={() => setMetaParaExtraer(meta)}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.itemConcepto}>
                        {meta.concepto || "Meta del chanchito"}
                      </Text>
                      <Text style={styles.itemCategoria}>
                        Toca para extraer y agregar comentario
                      </Text>
                    </View>
                    <Text style={[styles.itemMonto, { color: "#22c55e" }]}>
                      S/ {formatearMonto(Number(meta.monto || 0))}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              style={[
                styles.cerrarModalBtn,
                {
                  backgroundColor: tema.primario,
                  marginTop: 15,
                  width: "100%",
                  alignItems: "center",
                },
              ]}
              onPress={() => {
                setModalExtraerVisible(false);
                setMetaParaExtraer(null);
                setComentarioRetiro("");
              }}
            >
              <Text style={styles.cerrarModalText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL DE COLORES */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalColoresVisible}
        onRequestClose={() => setModalColoresVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg },
            ]}
          >
            <Text style={styles.modalTitle}>Elige tu estilo visual</Text>
            <View style={styles.circulosColumn}>
              {["morado", "verde", "gris", "amarillo"].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={styles.circuloRowItem}
                  onPress={() => {
                    setTemaActual(t as any);
                    setModalColoresVisible(false);
                  }}
                >
                  <View style={styles.circuloDoble}>
                    <View
                      style={[
                        styles.mitadCirculo,
                        {
                          backgroundColor:
                            TEMAS[t as keyof typeof TEMAS].fondoHeader,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.mitadCirculo,
                        { backgroundColor: "#ffffff" },
                      ]}
                    />
                  </View>
                  <Text style={styles.circuloLabel}>{t.toUpperCase()}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={[
                styles.cerrarModalBtn,
                { backgroundColor: tema.primario },
              ]}
              onPress={() => setModalColoresVisible(false)}
            >
              <Text style={styles.cerrarModalText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 3. NUEVO BOTÓN FLOTANTE (+) */}
      {tabActiva !== 1 && (
        <TouchableOpacity
          style={[styles.botonFlotante, { backgroundColor: tema.primario }]}
          onPress={() => setModalMasVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.textoBotonFlotante}>+</Text>
        </TouchableOpacity>
      )}

      {/* 4. NUEVA BARRA DE NAVEGACIÓN (3 PESTAÑAS) */}
      <View
        style={[
          styles.barraNavegacion,
          {
            backgroundColor: tema.cardBg || "#1e293b",
            borderTopColor: tema.bordeColor || "#334155",
          },
        ]}
      >
        <TouchableOpacity
          style={styles.tabBoton}
          onPress={() => setTabActiva(0)}
          onLongPress={() => setModalColoresVisible(true)}
          delayLongPress={500}
        >
          <Text style={styles.tabIcono}>🏠</Text>
          <Text
            style={[
              styles.tabTexto,
              {
                color: tabActiva === 0 ? tema.primario : "#94a3b8",
                fontWeight: tabActiva === 0 ? "bold" : "normal",
              },
            ]}
          >
            Inicio
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabBoton}
          onPress={() => setTabActiva(1)}
        >
          <Text style={styles.tabIcono}>📊</Text>
          <Text
            style={[
              styles.tabTexto,
              {
                color: tabActiva === 1 ? tema.primario : "#94a3b8",
                fontWeight: tabActiva === 1 ? "bold" : "normal",
              },
            ]}
          >
            Resumen
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabBoton}
          onPress={() => setTabActiva(2)}
        >
          <Text style={styles.tabIcono}>🐷</Text>
          <Text
            style={[
              styles.tabTexto,
              {
                color: tabActiva === 2 ? tema.primario : "#94a3b8",
                fontWeight: tabActiva === 2 ? "bold" : "normal",
              },
            ]}
          >
            Ahorros
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  botonFlotante: {
    position: "absolute",
    bottom: 100,
    right: 20,
    width: 62,
    height: 62,
    borderRadius: 31,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 10,
  },
  textoBotonFlotante: {
    fontSize: 38,
    color: "#ffffff",
    fontWeight: "bold",
    marginTop: -4,
  },
  barraNavegacion: {
    borderRadius: 25,
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#1e293b",
    height: 70,
    borderTopWidth: 1,
    borderTopColor: "#334155",
    paddingBottom: 10,
  },
  tabBoton: { alignItems: "center", justifyContent: "center", flex: 1 },
  tabIcono: { fontSize: 24, marginBottom: 2 },
  tabTexto: { color: "#94a3b8", fontSize: 10 },
  headerTopRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logoutButton: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  logoutText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 45 },
  tabContent: { flex: 1, paddingBottom: 80 },
  header: {
    borderRadius: 20,
    padding: 22,
    alignItems: "flex-start",
    elevation: 6,
  },
  subTitle: {
    fontSize: 13,
    color: "#e2e8f0",
    fontWeight: "500",
    textTransform: "uppercase",
  },
  balanceRow: { flexDirection: "row", alignItems: "baseline", marginTop: 6 },
  balanceAmount: { fontSize: 36, fontWeight: "bold", color: "#ffffff" },
  currencyText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#e2e8f0",
    marginLeft: 6,
  },
  scrollContent: { flex: 1, marginTop: 15 },
  chanchitoFormHeader: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 15,
    textAlign: "center",
  },
  input: {
    color: "#f8fafc",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  buttonFull: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 5,
  },
  otrosContainer: { flexDirection: "row", marginBottom: 12 },
  inputEmoji: {
    width: 60,
    textAlign: "center",
    color: "#f8fafc",
    borderRadius: 12,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  inputCustomCat: {
    flex: 1,
    color: "#f8fafc",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
  },
  labelCategoria: {
    color: "#cbd5e1",
    fontSize: 13,
    marginBottom: 8,
    fontWeight: "600",
  },
  categoriasRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  categoriaChip: {
    flex: 1,
    paddingVertical: 10,
    marginHorizontal: 2,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
  },
  chipEmoji: { fontSize: 16, marginBottom: 2 },
  categoriaChipText: { color: "#94a3b8", fontSize: 10, fontWeight: "600" },
  categoriaChipTextActivo: { color: "#ffffff", fontWeight: "bold" },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
  },
  button: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginHorizontal: 4,
  },
  buttonIngreso: { backgroundColor: "#22c55e" },
  buttonGasto: { backgroundColor: "#f43f5e" },
  buttonTextLight: { color: "#f8fafc", fontWeight: "bold", fontSize: 15 },
  listContainer: { marginTop: 10, paddingBottom: 20 },
  listHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "bold", color: "#f8fafc", flex: 1 },
  calendarButtonsRow: { flexDirection: "row", alignItems: "center" },
  calendarButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 5,
  },
  calendarButtonText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  clearFilterButton: {
    backgroundColor: "#f43f5e",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 5,
  },
  clearFilterText: { color: "#f8fafc", fontSize: 11, fontWeight: "bold" },
  dateHeaderLabel: {
    fontSize: 13,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 6,
    letterSpacing: 1,
  },
  transactionCard: {
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  transactionLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 10,
  },
  categoryIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  categoryEmoji: { fontSize: 20 },
  itemConcepto: { fontSize: 15, fontWeight: "600", color: "#f8fafc" },
  itemCategoria: { fontSize: 12, color: "#94a3b8", marginTop: 2 },
  itemMonto: { fontSize: 15, fontWeight: "bold" },
  montoYAcciones: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  threeDots: {
    color: "#94a3b8",
    fontSize: 22,
    fontWeight: "bold",
    marginLeft: 10,
    paddingHorizontal: 5,
  },
  emptyContainerCard: {
    borderRadius: 12,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  emptyText: { color: "#94a3b8", fontSize: 15, fontWeight: "600" },
  emptyImageSmall: { width: 45, height: 45, resizeMode: "contain" },
  chanchitoMainContainer: { alignItems: "center", paddingVertical: 10 },
  metaSuperiorContainer: { alignItems: "center", marginBottom: 8 },
  metaSuperiorTextoUnido: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ffffff",
    letterSpacing: 1,
  },
  cerditoImagenExtraGrande: { width: 200, height: 200, resizeMode: "contain" },
  cambiarMetaBtnPos: { position: "relative", bottom: 25, alignSelf: "center" },
  editarMetaText: {
    fontSize: 11,
    color: "#38bdf8",
    textDecorationLine: "underline",
    textAlign: "center",
  },
  disolverBtn: {
    backgroundColor: "#f43f5e",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  disolverBtnText: { color: "#ffffff", fontWeight: "bold", fontSize: 13 },
  sectionTitleHistorial: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#f8fafc",
    alignSelf: "flex-start",
    marginBottom: 10,
  },
  sinAhorrosText: { color: "#94a3b8", textAlign: "center", marginTop: 20 },
  bottomNav: {
    position: "absolute",
    bottom: 20,
    left: 20,
    right: 20,
    height: 65,
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    elevation: 8,
  },
  navItem: { alignItems: "center", justifyContent: "center", flex: 1 },
  navIcon: { fontSize: 20, opacity: 0.6 },
  navText: { fontSize: 11, color: "#94a3b8", marginTop: 2, fontWeight: "600" },
  navPlusButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 5,
    elevation: 5,
  },
  navPlusText: {
    fontSize: 28,
    color: "#ffffff",
    fontWeight: "bold",
    marginTop: -2,
  },
  modalGloboOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
  },
  modalGloboContent: {
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  cerrarGloboBtn: {
    width: "100%",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10, // Mismas esquinas que los otros 2 botones
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#475569", // Gris medio
    marginTop: 2, // Igualando el espacio de separación
  },
  cerrarGloboText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 15,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContentVertical: {
    width: "75%",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 15,
    textAlign: "center",
  },
  circulosColumn: { width: "100%", marginBottom: 15 },
  circuloRowItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 5,
  },
  circuloDoble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    flexDirection: "row",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#ffffff",
    marginRight: 12,
  },
  mitadCirculo: { width: "50%", height: "100%" },
  circuloLabel: { color: "#cbd5e1", fontSize: 14, fontWeight: "600" },
  cerrarModalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginTop: 5,
  },
  cerrarModalText: { color: "#ffffff", fontWeight: "bold", fontSize: 13 },

  headerMetaContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 10,
    position: "relative",
  },
  textoFinalidad: {
    fontSize: 22,
    color: "#ffffff",
    fontWeight: "bold",
    textAlign: "center",
    maxWidth: "80%", // Para que no choque con los 3 puntitos
  },
  botonOpciones: {
    position: "absolute",
    right: 10,
    padding: 10,
    backgroundColor: "#334155",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  textoOpciones: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "bold",
    lineHeight: 22,
  },
  chanchitoWrapper: {
    alignItems: "center",
    marginBottom: 25,
  },
  botonDisolver: {
    backgroundColor: "#ef4444", // Rojo estilo botón de peligro
    paddingVertical: 12,
    paddingHorizontal: 25,
  },
});
