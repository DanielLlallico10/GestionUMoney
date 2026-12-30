import DateTimePicker from "@react-native-community/datetimepicker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  Animated,
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../supabase";
import AlertaTemada, {
  type AlertaTemadaBoton,
  type AlertaTemadaTipo,
} from "../components/AlertaTemada";
import LoginScreen from "../components/LoginScreen";
import { useDailyMovementReminder } from "../hooks/use-daily-movement-reminder";
import ResumenStats from "./resumen";

const darFeedbackSeleccion = () => {
  if (Platform.OS !== "web") {
    void Haptics.selectionAsync();
  }
};

const darFeedbackImpactoMedio = () => {
  if (Platform.OS !== "web") {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }
};

const consultarTransaccionesRecientes = () =>
  supabase
    .from("transacciones")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

type BotonAlertaNativa = {
  text?: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
};

const TEMAS = {
  obsidian: {
    nombre: "Obsidian Pro",
    primario: "#6366F1",
    fondoHeader: "#131A26",
    fondoApp: "#0B0F17",
    cardBg: "#131A26",
    inputBg: "#1B2433",
    bordeColor: "rgba(255,255,255,0.08)",
    textoPrincipal: "#F8FAFC",
    textoSecundario: "#94A3B8",
    textoSobrePrimario: "#FFFFFF",
  },
  emerald: {
    nombre: "Emerald Vault",
    primario: "#10b981",
    fondoHeader: "#0F2420",
    fondoApp: "#081412",
    cardBg: "#0F2420",
    inputBg: "#15302B",
    bordeColor: "rgba(16,185,129,0.16)",
    textoPrincipal: "#ECFDF5",
    textoSecundario: "#94B8B0",
    textoSobrePrimario: "#081412",
  },
  light: {
    nombre: "Clean Light",
    primario: "#4F46E5",
    fondoHeader: "#FFFFFF",
    fondoApp: "#F4F6F9",
    cardBg: "#FFFFFF",
    inputBg: "#F1F5F9",
    bordeColor: "#E2E8F0",
    textoPrincipal: "#0F172A",
    textoSecundario: "#64748B",
    textoSobrePrimario: "#FFFFFF",
  },
};

const CLAVE_TUTORIAL_VISTO = "umoney_tutorial_visto";
const PASOS_TUTORIAL = [
  {
    titulo: "Bienvenido a UMoney",
    texto:
      "Tu dinero organizado en un solo lugar: ingresos, gastos, múltiples billeteras y metas de ahorro.",
  },
  {
    titulo: "Inicio y Billeteras",
    texto:
      "Crea espacios como Principal o Trabajo. Mantén presionado un chip 1.5s para renombrar o eliminar. Usa Buscar para filtrar por tipo, categoría, fecha o monto.",
  },
  {
    titulo: "Resumen Inteligente",
    texto:
      "Visualiza tu balance con gráficos de Velas, Dona y Barras. Toca ⋮ para filtrar por tipo de movimiento o categorías.",
  },
  {
    titulo: "Ahorros (Chanchito)",
    texto:
      "Fija una meta y aporta desde cualquier billetera. Cada depósito muestra de qué espacio salió y al completar la meta el chanchito se reinicia a 0%.",
  },
  {
    titulo: "Personaliza tu estilo",
    texto:
      "Cambia entre Obsidian Pro, Emerald Vault y Clean Light desde tu perfil (👤) cuando quieras.",
  },
];

const formatearHora = (fecha?: string | null) => {
  if (!fecha) return "";
  const fechaTransaccion = new Date(fecha);
  if (Number.isNaN(fechaTransaccion.getTime())) return "";
  return fechaTransaccion.toLocaleTimeString("es-PE", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const CATEGORIAS_PROTEGIDAS = [
  "🐷 Ahorro",
  "✅ Ahorro completado",
  "🏆 Meta completada",
  "💰 Retiro Ahorro",
  "💸 Excedente de ahorro",
  "↩️ Meta disuelta",
];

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
  const insets = useSafeAreaInsets();

  useDailyMovementReminder(Boolean(sesion));

  // Estado para manejar la lista de transacciones obtenidas desde Supabase
  useEffect(() => {
    // 1. Obtener sesión activa al abrir
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSesion(session);
      setCargandoSesion(false);
      if (session) {
        obtenerTransacciones();
        obtenerBilleteras();
        obtenerAhorrosMain();
      }
    });

    // 2. Escuchar cambios de estado de autenticación
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSesion(session);
      if (session) {
        obtenerTransacciones();
        obtenerBilleteras();
        obtenerAhorrosMain();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const [transacciones, setTransacciones] = useState<any[]>([]);
  const transaccionesCargadas = useRef(false);
  const [limiteVisible, setLimiteVisible] = useState(30);

  const [concepto, setConcepto] = useState("");
  const [monto, setMonto] = useState("");
  const [depositoEnCurso, setDepositoEnCurso] = useState(false);

  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState("Antojitos");
  const [categoriaPersonalizada, setCategoriaPersonalizada] = useState("");
  const [emojiPersonalizado, setEmojiPersonalizado] = useState("📌");

  const [fechaSeleccionada, setFechaSeleccionada] = useState<Date | null>(null);
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [filtrandoPorFecha, setFiltrandoPorFecha] = useState(false);
  const [modalFiltrosVisible, setModalFiltrosVisible] = useState(false);
  const [filtroTexto, setFiltroTexto] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "ingreso" | "gasto">(
    "todos",
  );
  const [mostrarInfoFiltros, setMostrarInfoFiltros] = useState(true);
  const [filtroCategorias, setFiltroCategorias] = useState<string[]>([]);
  const [filtroFechaPreset, setFiltroFechaPreset] = useState<
    "todo" | "hoy" | "semana" | "mes"
  >("todo");
  const [filtroMontoMin, setFiltroMontoMin] = useState("");
  const [filtroMontoMax, setFiltroMontoMax] = useState("");

  // Navegación inferior entre Home, Resumen y Ahorros
  const [tabActiva, setTabActiva] = useState(0);
  const tabTransition = useRef(new Animated.Value(1)).current;
  const previousTab = useRef(tabActiva);

  // Modal central tipo globo para el botón (+)
  const [modalMasVisible, setModalMasVisible] = useState(false);

  // Meta de ahorro
  const [metaAhorro, setMetaAhorro] = useState<number>(100);
  const [chanchitoBounceCount, setChanchitoBounceCount] = useState(0);
  const chanchitoScale = useRef(new Animated.Value(1)).current;
  const [modalMetaVisible, setModalMetaVisible] = useState(false);
  const [nuevaMetaInput, setNuevaMetaInput] = useState("");
  const [comentarioMetaAhorro, setComentarioMetaAhorro] = useState("");
  const [nuevoComentarioMetaInput, setNuevoComentarioMetaInput] = useState("");

  // Lista de metas ya completadas traídas desde la tabla ahorros_main
  const [ahorrosMainList, setAhorrosMainList] = useState<any[]>([]);
  const [billeteras, setBilleteras] = useState<any[]>([]);
  const [billeteraActivaId, setBilleteraActivaId] = useState<number | null>(
    null,
  );
  const [billeteraDepositoId, setBilleteraDepositoId] = useState<number | null>(
    null,
  );
  const [modalBilleteraVisible, setModalBilleteraVisible] = useState(false);
  const [billeteraSeleccionada, setBilleteraSeleccionada] = useState<
    any | null
  >(null);
  const [modalOpcionesBilleteraVisible, setModalOpcionesBilleteraVisible] =
    useState(false);
  const [nuevaBilleteraNombre, setNuevaBilleteraNombre] = useState("");
  const [nuevaBilleteraEmoji, setNuevaBilleteraEmoji] = useState("👛");
  const [nuevaBilleteraColor, setNuevaBilleteraColor] = useState("");

  // Controla si la ventana para extraer metas completadas está abierta o cerrada
  const [modalExtraerVisible, setModalExtraerVisible] = useState(false);

  // Guarda temporalmente la meta completada seleccionada para extraer
  const [metaParaExtraer, setMetaParaExtraer] = useState<any>(null);

  const [temaActual, setTemaActual] = useState<keyof typeof TEMAS>("obsidian");
  const [modalColoresVisible, setModalColoresVisible] = useState(false);
  const [modalPerfilVisible, setModalPerfilVisible] = useState(false);
  const [modalTutorialVisible, setModalTutorialVisible] = useState(false);
  const [pasoTutorial, setPasoTutorial] = useState(0);
  const tutorialVistoRef = useRef(false);
  const [alertaTemada, setAlertaTemada] = useState<{
    titulo: string;
    mensaje: string;
    tipo: AlertaTemadaTipo;
    botones: AlertaTemadaBoton[];
  } | null>(null);

  // Finalidad del ahorro en curso (ej. "Ahorros para Carro")
  const [finalidadAhorro, setFinalidadAhorro] = useState("");
  const [nuevaFinalidadInput, setNuevaFinalidadInput] = useState("");

  // Menú de los 3 puntitos superiores en Ahorros
  const [modalOpcionesAhorroVisible, setModalOpcionesAhorroVisible] =
    useState(false);

  useEffect(() => {
    if (previousTab.current === tabActiva) return;
    previousTab.current = tabActiva;
    tabTransition.setValue(0);
    const animation = Animated.timing(tabTransition, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
      tabTransition.setValue(1);
    };
  }, [tabActiva, tabTransition]);

  useEffect(() => {
    if (chanchitoBounceCount === 0) return;
    darFeedbackImpactoMedio();
    chanchitoScale.setValue(1);
    const animation = Animated.sequence([
      Animated.timing(chanchitoScale, {
        toValue: 1.06,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.spring(chanchitoScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 7,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [chanchitoBounceCount, chanchitoScale]);

  const tema = TEMAS[temaActual];
  const cambiarPestana = (pestana: number) => {
    setLimiteVisible(30);
    setTabActiva(pestana);
  };
  const cambiarBilleteraActiva = (billeteraId: number | null) => {
    setLimiteVisible(30);
    setBilleteraActivaId(billeteraId);
  };
  const mostrarAlerta = useCallback(
    (
      titulo: string,
      mensaje = "",
      botones?: BotonAlertaNativa[],
      tipo?: AlertaTemadaTipo,
    ) => {
      const tipoInferido: AlertaTemadaTipo =
        botones?.some((boton) => boton.style === "destructive")
          ? "advertencia"
          : /error|inválido|incompleto|insuficiente|no disponible|no se pudo|requerida|bloqueada/i.test(
                titulo,
              )
            ? "error"
            : "info";
      setAlertaTemada({
        titulo,
        mensaje,
        tipo: tipo || tipoInferido,
        botones: (botones?.length ? botones : [{ text: "OK" }]).map(
          (boton) => ({
            texto: boton.text || "OK",
            estilo: boton.style,
            onPress: boton.onPress,
          }),
        ),
      });
    },
    [],
  );
  useEffect(() => {
    const userId = sesion?.user?.id;
    if (!userId) return;

    let vigente = true;
    AsyncStorage.getItem(CLAVE_TUTORIAL_VISTO)
      .then((visto) => {
        if (visto === "true") {
          tutorialVistoRef.current = true;
        } else if (vigente && !tutorialVistoRef.current) {
          setPasoTutorial(0);
          setModalTutorialVisible(true);
        }
      })
      .catch((error: unknown) => {
        console.error("No se pudo consultar el estado del tutorial:", error);
        if (vigente) {
          mostrarAlerta(
            "No se pudo cargar la guía",
            "No fue posible comprobar si ya viste la guía rápida.",
            undefined,
            "error",
          );
        }
      });

    return () => {
      vigente = false;
    };
  }, [mostrarAlerta, sesion?.user?.id]);

  const finalizarTutorial = async () => {
    try {
      await AsyncStorage.setItem(CLAVE_TUTORIAL_VISTO, "true");
      tutorialVistoRef.current = true;
      setModalTutorialVisible(false);
    } catch (error: unknown) {
      console.error("No se pudo guardar el estado del tutorial:", error);
      mostrarAlerta(
        "No se pudo guardar la guía",
        "Inténtalo nuevamente para guardar que ya viste la guía rápida.",
        undefined,
        "error",
      );
    }
  };

  const estiloTransicionPestana = {
    opacity: tabTransition,
    transform: [
      {
        translateY: tabTransition.interpolate({
          inputRange: [0, 1],
          outputRange: [8, 0],
        }),
      },
    ],
  };
  const opcionesTipoFiltro: {
    valor: "todos" | "ingreso" | "gasto";
    texto: string;
  }[] = [
    { valor: "todos", texto: "Todos" },
    { valor: "ingreso", texto: "Ingresos" },
    { valor: "gasto", texto: "Gastos" },
  ];
  const opcionesFechaFiltro: {
    valor: "todo" | "hoy" | "semana" | "mes";
    texto: string;
  }[] = [
    { valor: "todo", texto: "Todo" },
    { valor: "hoy", texto: "Hoy" },
    { valor: "semana", texto: "7 días" },
    { valor: "mes", texto: "Este mes" },
  ];

  const categoriasDisponibles = [
    { nombre: "Antojitos", emoji: "🍫" },
    { nombre: "Pasaje", emoji: "🚌" },
    { nombre: "Comida", emoji: "🍽️" },
    { nombre: "Otros", emoji: "✨" },
  ];

  async function obtenerTransacciones() {
    const { data } = await consultarTransaccionesRecientes();
    setTransacciones(data || []);
    transaccionesCargadas.current = true;
  }

  useFocusEffect(
    useCallback(() => {
      setLimiteVisible(30);
      if (!sesion || tabActiva !== 0 || !transaccionesCargadas.current) return;

      let enfocado = true;
      const tarea = requestIdleCallback(async () => {
        const { data, error } = await consultarTransaccionesRecientes();
        if (!enfocado) return;
        if (error) {
          mostrarAlerta("Error al actualizar transacciones", error.message);
          return;
        }
        setTransacciones(data || []);
      });

      return () => {
        enfocado = false;
        cancelIdleCallback(tarea);
      };
    }, [mostrarAlerta, sesion, tabActiva]),
  );

  async function obtenerBilleteras() {
    const { data, error } = await supabase
      .from("billeteras")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      mostrarAlerta("Error al cargar billeteras", error.message);
      return;
    }

    setBilleteras(data || []);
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

  const abrirOpcionesBilletera = (billetera: any) => {
    setBilleteraSeleccionada(billetera);
    setModalOpcionesBilleteraVisible(true);
  };

  const editarBilleteraSeleccionada = () => {
    if (!billeteraSeleccionada) return;

    setNuevaBilleteraNombre(billeteraSeleccionada.nombre || "");
    setNuevaBilleteraEmoji(billeteraSeleccionada.emoji || "👛");
    setNuevaBilleteraColor(billeteraSeleccionada.color || "");
    setModalOpcionesBilleteraVisible(false);
    setModalBilleteraVisible(true);
  };

  const finalizarEliminacionBilletera = async (billetera: any) => {
    if (Number(billeteraActivaId) === Number(billetera.id)) {
      cambiarBilleteraActiva(null);
    }
    setModalOpcionesBilleteraVisible(false);
    setBilleteraSeleccionada(null);
    await Promise.all([
      obtenerBilleteras(),
      obtenerTransacciones(),
      obtenerAhorrosMain(),
    ]);
  };

  const eliminarBilleteraSeleccionada = () => {
    if (!billeteraSeleccionada) return;

    const billetera = billeteraSeleccionada;
    const id = Number(billetera.id);
    const cantidadTransacciones = transacciones.filter(
      (transaccion) => Number(transaccion.billetera_id) === id,
    ).length;
    const cantidadMetas = ahorrosMainList.filter(
      (meta) => Number(meta.billetera_id) === id,
    ).length;
    const cantidadMovimientos = cantidadTransacciones + cantidadMetas;

    const eliminarFilaBilletera = async () => {
      const { error } = await supabase
        .from("billeteras")
        .delete()
        .eq("id", billetera.id);

      if (error) {
        mostrarAlerta("Error al eliminar billetera", error.message);
        return;
      }

      await finalizarEliminacionBilletera(billetera);
    };

    if (cantidadMovimientos === 0) {
      setModalOpcionesBilleteraVisible(false);
      mostrarAlerta(
        "Eliminar billetera",
        `¿Quieres eliminar la billetera ${billetera.nombre}?`,
        [
          { text: "Cancelar", style: "cancel" },
          {
            text: "Eliminar",
            style: "destructive",
            onPress: eliminarFilaBilletera,
          },
        ],
      );
      return;
    }

    setModalOpcionesBilleteraVisible(false);
    mostrarAlerta(
      "Billetera con movimientos",
      `Esta billetera tiene ${cantidadTransacciones} transacciones y ${cantidadMetas} metas (${cantidadMovimientos} registros en total). ¿Qué deseas hacer?`,
      [
        {
          text: "Mover a Principal",
          onPress: async () => {
            const principal = billeteras.find(
              (item) =>
                item.es_principal && Number(item.id) !== Number(billetera.id),
            );
            if (!principal) {
              mostrarAlerta(
                "Billetera principal no disponible",
                "No se encontró una billetera Principal para mover los movimientos.",
              );
              return;
            }

            const { error: errorTransacciones } = await supabase
              .from("transacciones")
              .update({ billetera_id: principal.id })
              .eq("billetera_id", billetera.id);
            if (errorTransacciones) {
              mostrarAlerta(
                "Error al mover transacciones",
                errorTransacciones.message,
              );
              return;
            }

            const { error: errorAhorros } = await supabase
              .from("ahorros_main")
              .update({ billetera_id: principal.id })
              .eq("billetera_id", billetera.id);
            if (errorAhorros) {
              mostrarAlerta("Error al mover metas", errorAhorros.message);
              return;
            }

            await eliminarFilaBilletera();
          },
        },
        {
          text: "Eliminar todo",
          style: "destructive",
          onPress: async () => {
            const { error: errorTransacciones } = await supabase
              .from("transacciones")
              .delete()
              .eq("billetera_id", billetera.id);
            if (errorTransacciones) {
              mostrarAlerta(
                "Error al eliminar transacciones",
                errorTransacciones.message,
              );
              return;
            }

            const { error: errorAhorros } = await supabase
              .from("ahorros_main")
              .delete()
              .eq("billetera_id", billetera.id);
            if (errorAhorros) {
              mostrarAlerta("Error al eliminar metas", errorAhorros.message);
              return;
            }

            await eliminarFilaBilletera();
          },
        },
        { text: "Cancelar", style: "cancel" },
      ],
    );
  };

  const crearBilletera = async () => {
    const nombre = nuevaBilleteraNombre.trim();
    const emoji = nuevaBilleteraEmoji.trim() || "👛";
    const color = nuevaBilleteraColor.trim();

    if (!nombre) {
      mostrarAlerta("Nombre incompleto", "Ingresa un nombre para la billetera.");
      return;
    }

    if (color && !/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) {
      mostrarAlerta("Color inválido", "Usa un color hexadecimal como #8b5cf6.");
      return;
    }

    if (billeteraSeleccionada) {
      const { error } = await supabase
        .from("billeteras")
        .update({ nombre, emoji, color })
        .eq("id", billeteraSeleccionada.id);

      if (error) {
        mostrarAlerta("Error al renombrar billetera", error.message);
        return;
      }

      setModalBilleteraVisible(false);
      setBilleteraSeleccionada(null);
      setNuevaBilleteraNombre("");
      setNuevaBilleteraEmoji("👛");
      setNuevaBilleteraColor("");
      await obtenerBilleteras();
      return;
    }

    const { data, error } = await supabase
      .from("billeteras")
      .insert({
        nombre,
        emoji,
        color: color || tema.primario,
        es_principal: !billeteras.some((billetera) => billetera.es_principal),
      })
      .select("*")
      .single();

    if (error) {
      mostrarAlerta("Error al crear billetera", error.message);
      return;
    }

    setModalBilleteraVisible(false);
    setNuevaBilleteraNombre("");
    setNuevaBilleteraEmoji("👛");
    setNuevaBilleteraColor("");
    if (data?.id != null) {
      cambiarBilleteraActiva(Number(data.id));
    }
    await obtenerBilleteras();
  };

  // 2. Transfiere el dinero elegido a 'transacciones' y lo saca de 'ahorros_main'
  const confirmarExtraccionMeta = async () => {
    if (!metaParaExtraer) return;

    const nombreMeta = metaParaExtraer.concepto || "Meta completada";

    // Paso A: Crear el ingreso en el Balance General
    const { data: ingresoCreado, error: errorInsert } = await supabase
      .from("transacciones")
      .insert({
        concepto: `Retiro ahorro: ${nombreMeta}`,
        monto: Number(metaParaExtraer.monto),
        tipo: "ingreso",
        categoria: "💰 Retiro Ahorro",
        billetera_id: metaParaExtraer.billetera_id,
      })
      .select("id")
      .single();

    if (errorInsert) {
      mostrarAlerta("Error", "No se pudo transferir el dinero a transacciones.");
      return;
    }

    // Paso B: Eliminar esa meta ya cobrada de ahorros_main
    const { error: errorEliminar } = await supabase
      .from("ahorros_main")
      .delete()
      .eq("id", metaParaExtraer.id);
    if (errorEliminar) {
      const { error: errorReversion } = await supabase
        .from("transacciones")
        .delete()
        .eq("id", ingresoCreado.id);
      mostrarAlerta(
        "Error",
        `No se pudo actualizar la meta completada: ${errorEliminar.message}${errorReversion ? `\nTampoco se pudo revertir el ingreso: ${errorReversion.message}` : ""}`,
      );
      return;
    }

    // Paso C: Limpiar estados y refrescar ambas listas
    darFeedbackImpactoMedio();
    setMetaParaExtraer(null);
    setModalExtraerVisible(false);
    obtenerTransacciones();
    obtenerAhorrosMain();
  };

  const transaccionesBilleteraActiva =
    billeteraActivaId === null
      ? transacciones
      : transacciones.filter(
          (transaccion) =>
            Number(transaccion.billetera_id) === billeteraActivaId,
        );
  const ahorrosList = transacciones.filter((t) => t.categoria === "🐷 Ahorro");
  const transaccionesInicio = transaccionesBilleteraActiva.filter(
    (t) =>
      !t.categoria ||
      !t.categoria.startsWith("🐷") ||
      t.categoria === "🐷 Ahorro",
  );
  const billeteraPrincipal = billeteras.find(
    (billetera) => billetera.es_principal,
  );
  const billeteraOperacionId =
    billeteraActivaId ??
    (billeteraPrincipal?.id != null ? Number(billeteraPrincipal.id) : null);

  const tituloMetaActivo =
    finalidadAhorro ||
    (ahorrosList[0]?.concepto?.startsWith("Depósito Ahorro - ")
      ? ahorrosList[0].concepto.replace("Depósito Ahorro - ", "")
      : "");

  const validarFinalidadMeta = () => {
    if (tituloMetaActivo.trim()) return true;

    mostrarAlerta(
      "Finalidad requerida",
      "Define primero una finalidad para tu meta de ahorro.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Configurar",
          onPress: () => {
            setNuevaFinalidadInput(finalidadAhorro);
            setNuevaMetaInput(String(metaAhorro));
            setNuevoComentarioMetaInput(comentarioMetaAhorro);
            setModalMetaVisible(true);
          },
        },
      ],
    );
    return false;
  };

  const calculoBruto = transaccionesBilleteraActiva.reduce((acc, curr) => {
    const valor = curr.monto || 0;
    if (curr.tipo === "ingreso") return acc + valor;
    if (curr.tipo === "gasto") return acc - valor;
    return acc;
  }, 0);

  const totalAhorrado = ahorrosList.reduce(
    (acc, curr) => acc + (curr.monto || 0),
    0,
  );
  const totalBalance =
    parseFloat(calculoBruto.toFixed(2)) === 0
      ? 0
      : parseFloat(calculoBruto.toFixed(2));

  const balanceBilleteraDeposito = transacciones
    .filter(
      (transaccion) =>
        billeteraDepositoId !== null &&
        Number(transaccion.billetera_id) === billeteraDepositoId,
    )
    .reduce((balance, transaccion) => {
      if (transaccion.tipo === "info") return balance;
      const montoTransaccion = Number(transaccion.monto || 0);
      if (transaccion.tipo === "ingreso") return balance + montoTransaccion;
      if (transaccion.tipo === "gasto") return balance - montoTransaccion;
      return balance;
    }, 0);

  // Función para agregar una transacción (gasto o ingreso) con validaciones y guardado en Supabase
  const agregarTransaccion = async (tipo: "gasto" | "ingreso") => {
    if (!concepto || !monto) {
      mostrarAlerta(
        "Campos incompletos",
        "Por favor llena el concepto y el monto.",
      );
      return;
    }

    let montoNum = parseFloat(monto.replace(/,/g, ""));
    if (isNaN(montoNum) || montoNum <= 0) {
      mostrarAlerta("Monto inválido", "Ingresa una cantidad numérica válida.");
      return;
    }

    if (tipo === "gasto" && montoNum > totalBalance) {
      mostrarAlerta(
        "Saldo insuficiente",
        "No puedes gastar más de lo que tienes en tu balance.",
      );
      return;
    }

    if (billeteraOperacionId === null) {
      mostrarAlerta(
        "Billetera principal no disponible",
        "Crea una billetera para registrar movimientos desde la vista Todo.",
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
        billetera_id: billeteraOperacionId,
      },
    ]);

    if (!error) {
      setConcepto("");
      setMonto("");
      setCategoriaPersonalizada("");
      setModalMasVisible(false);
      cambiarPestana(0);
      obtenerTransacciones();
    } else {
      mostrarAlerta("Error", error.message);
    }
  };

  // Función para depositar dinero al chanchito de ahorro, con validaciones y llamada a función SQL en Supabase
  const depositarAlChanchito = async () => {
    if (depositoEnCurso) return;
    if (!validarFinalidadMeta()) return;

    if (!monto) {
      mostrarAlerta("Monto incompleto", "Ingresa cuánto deseas ahorrar.");
      return;
    }

    const montoNum = parseFloat(monto.replace(/,/g, ""));
    if (isNaN(montoNum) || montoNum <= 0) {
      mostrarAlerta("Monto inválido", "Ingresa una cantidad válida.");
      return;
    }

    if (billeteraDepositoId === null) {
      mostrarAlerta(
        "Billetera no disponible",
        "Selecciona una billetera para depositar al chanchito.",
      );
      return;
    }

    if (montoNum > balanceBilleteraDeposito) {
      mostrarAlerta(
        "Saldo insuficiente",
        "El monto que quieres meter al chanchito es mayor al balance disponible de esa billetera.",
      );
      return;
    }

    setDepositoEnCurso(true);
    try {
      const { data, error } = await supabase.rpc("depositar_al_chanchito", {
        p_monto: montoNum,
        p_meta: metaAhorro,
        p_finalidad: tituloMetaActivo.trim(),
        p_billetera_id: billeteraDepositoId,
        p_comentario: comentarioMetaAhorro || null,
      });

      if (error) {
        mostrarAlerta(
          "No se pudo completar el depósito",
          `Verifica que hayas creado la tabla ahorros_main y la función SQL depositar_al_chanchito.\n\n${error.message}`,
        );
        return;
      }

      setMonto("");
      setModalMasVisible(false);
      cambiarPestana(2);
      setChanchitoBounceCount((count) => count + 1);

      if (data?.completada) {
        setFinalidadAhorro("");
        setComentarioMetaAhorro("");
        setNuevaFinalidadInput("");
        setNuevoComentarioMetaInput("");
      }

      await Promise.all([obtenerTransacciones(), obtenerAhorrosMain()]);

      if (data?.completada) {
        const sobrante = Number(data.sobrante || 0);
        mostrarAlerta(
          "🎉 ¡LOGRASTE TU META!",
          `Se aplicaron S/ ${formatearMonto(Number(data.aplicado || 0))} a tu meta.${sobrante > 0 ? `\n\nSolo se tomó lo necesario para completar la meta. Los S/ ${formatearMonto(sobrante)} adicionales no fueron descontados.` : ""}\n\n¡Tu chanchito está listo para comenzar de nuevo!`,
          undefined,
          "exito",
        );
      }
    } finally {
      setDepositoEnCurso(false);
    }
  };

  // Función para eliminar una transacción, con confirmación y manejo de errores
  const eliminarTransaccion = (item: any) => {
    const esIngreso = item.tipo === "ingreso";
    mostrarAlerta(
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
              mostrarAlerta(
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
    mostrarAlerta(
      "Retirar del Chanchito",
      `¿Deseas retirar S/ ${item.monto} y devolver el dinero a tu balance general?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, retirar",
          style: "destructive",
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
    mostrarAlerta(
      "Disolver Chanchito 🐷",
      "¿Estás seguro? Todo el dinero acumulado regresará a tu balance general disponible.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Sí, disolver",
          style: "destructive",
          onPress: async () => {
            const ahorrosPorBilletera = new Map<
              number | null,
              { monto: number }
            >();
            for (const ahorro of ahorrosList) {
              const billeteraId =
                ahorro.billetera_id == null
                  ? null
                  : Number(ahorro.billetera_id);
              const grupo = ahorrosPorBilletera.get(billeteraId) || {
                monto: 0,
              };
              grupo.monto += Number(ahorro.monto || 0);
              ahorrosPorBilletera.set(billeteraId, grupo);
            }

            const ingresosMetaDisuelta = Array.from(
              ahorrosPorBilletera.entries(),
            ).map(([billeteraId, grupo]) => ({
              tipo: "ingreso",
              categoria: "↩️ Meta disuelta",
              concepto: `Meta disuelta: ${tituloMetaActivo || "Chanchito"}`,
              monto: grupo.monto,
              billetera_id: billeteraId,
            }));
            const { data: ingresosInsertados, error: errorIngreso } =
              await supabase
                .from("transacciones")
                .insert(ingresosMetaDisuelta)
                .select("id");

            if (errorIngreso) {
              mostrarAlerta(
                "Error",
                `No se pudo devolver el ahorro al balance: ${errorIngreso.message}`,
              );
              return;
            }

            const { error: errorEliminar } = await supabase
              .from("transacciones")
              .delete()
              .in(
                "id",
                ahorrosList.map((ahorro) => ahorro.id),
              );

            if (errorEliminar) {
              const idsIngresos = (ingresosInsertados || []).map(
                (ingreso) => ingreso.id,
              );
              const { error: errorReversion } = idsIngresos.length
                ? await supabase
                    .from("transacciones")
                    .delete()
                    .in("id", idsIngresos)
                : { error: null };
              mostrarAlerta(
                "Error",
                `No se pudieron retirar los depósitos del chanchito: ${errorEliminar.message}${errorReversion ? `\nTampoco se pudo revertir el ingreso: ${errorReversion.message}` : ""}`,
              );
              return;
            }
            setFinalidadAhorro("");
            setComentarioMetaAhorro("");
            setNuevoComentarioMetaInput("");
            await obtenerTransacciones();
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
      ? transaccionesInicio.filter((i) => {
          const d = new Date(i.created_at);
          return (
            d.getDate() === fechaSeleccionada.getDate() &&
            d.getMonth() === fechaSeleccionada.getMonth() &&
            d.getFullYear() === fechaSeleccionada.getFullYear()
          );
        })
      : transaccionesInicio;

  const cantidadFiltrosActivos = [
    filtroTexto.trim() !== "",
    filtroTipo !== "todos",
    !mostrarInfoFiltros,
    filtroCategorias.length > 0,
    filtroFechaPreset !== "todo",
    filtroMontoMin.trim() !== "" || filtroMontoMax.trim() !== "",
  ].filter(Boolean).length;
  const categoriasFiltroDisponibles = Array.from(
    new Set(
      transaccionesInicio
        .map((item) => item.categoria)
        .filter(
          (categoria): categoria is string =>
            typeof categoria === "string" && categoria.trim() !== "",
        ),
    ),
  ).sort((a, b) => a.localeCompare(b));

  const limpiarFiltros = () => {
    setLimiteVisible(30);
    setFiltroTexto("");
    setFiltroTipo("todos");
    setMostrarInfoFiltros(true);
    setFiltroCategorias([]);
    setFiltroFechaPreset("todo");
    setFiltroMontoMin("");
    setFiltroMontoMax("");
    setFechaSeleccionada(null);
    setFiltrandoPorFecha(false);
    setMostrarCalendario(false);
  };

  const montoMinimo =
    filtroMontoMin.trim() && Number.isFinite(Number(filtroMontoMin))
      ? Number(filtroMontoMin)
      : null;
  const montoMaximo =
    filtroMontoMax.trim() && Number.isFinite(Number(filtroMontoMax))
      ? Number(filtroMontoMax)
      : null;
  const ahora = new Date();
  const transaccionesFiltradasAvanzadas = transaccionesFiltradas.filter(
    (item) => {
      const textoFiltro = filtroTexto.trim().toLowerCase();
      const coincideTexto =
        !textoFiltro ||
        String(item.concepto || "")
          .toLowerCase()
          .includes(textoFiltro) ||
        String(item.categoria || "")
          .toLowerCase()
          .includes(textoFiltro);
      const coincideTipo = filtroTipo === "todos" || item.tipo === filtroTipo;
      const coincideInfo =
        item.tipo !== "info" ||
        (billeteraActivaId === null && mostrarInfoFiltros);
      const coincideCategoria =
        filtroCategorias.length === 0 ||
        filtroCategorias.includes(item.categoria);
      const fechaItem = new Date(item.created_at || item.fecha);
      let coincideFecha = true;

      if (filtroFechaPreset === "hoy") {
        coincideFecha =
          !Number.isNaN(fechaItem.getTime()) &&
          fechaItem.getDate() === ahora.getDate() &&
          fechaItem.getMonth() === ahora.getMonth() &&
          fechaItem.getFullYear() === ahora.getFullYear();
      } else if (filtroFechaPreset === "semana") {
        const haceSieteDias = ahora.getTime() - 7 * 24 * 60 * 60 * 1000;
        coincideFecha =
          !Number.isNaN(fechaItem.getTime()) &&
          fechaItem.getTime() >= haceSieteDias &&
          fechaItem.getTime() <= ahora.getTime();
      } else if (filtroFechaPreset === "mes") {
        coincideFecha =
          !Number.isNaN(fechaItem.getTime()) &&
          fechaItem.getMonth() === ahora.getMonth() &&
          fechaItem.getFullYear() === ahora.getFullYear();
      }

      const monto = Number(item.monto);
      const coincideMonto =
        (montoMinimo === null || monto >= montoMinimo) &&
        (montoMaximo === null || monto <= montoMaximo);

      return (
        coincideTexto &&
        coincideTipo &&
        coincideInfo &&
        coincideCategoria &&
        coincideFecha &&
        coincideMonto
      );
    },
  );

  const transaccionesVisibles = transaccionesFiltradasAvanzadas.slice(
    0,
    limiteVisible,
  );
  const transaccionesConSeccion = transaccionesVisibles.map((i) => ({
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
    mostrarAlerta(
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
        <Text style={{ color: tema.textoPrincipal, textAlign: "center" }}>
          Cargando sesión...
        </Text>
      </View>
    );
  }

  if (!sesion) {
    return (
      <LoginScreen
        onLoginSuccess={obtenerTransacciones}
        tema={tema}
        esTemaClaro={tema.nombre === "Clean Light"}
      />
    );
  }
  // Si hay sesión activa, mostrar la pantalla principal de la app
  return (
    <View style={[styles.container, { backgroundColor: tema.fondoApp }]}>
      <StatusBar
        barStyle={temaActual === "light" ? "dark-content" : "light-content"}
      />
      <View style={styles.appHeader}>
        <View style={styles.appBrand}>
          <Image
            source={
              tema.nombre === "Clean Light"
                ? require("./Assets/icon-black.png")
                : require("./Assets/icon-white.png")
            }
            style={{ width: 38, height: 38, resizeMode: "contain" }}
          />
        </View>
        <TouchableOpacity
          activeOpacity={0.75}
          onPressIn={darFeedbackSeleccion}
          style={[
            styles.profileButton,
            { backgroundColor: tema.cardBg, borderColor: tema.bordeColor },
          ]}
          onPress={() => setModalPerfilVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Abrir menú de perfil"
        >
          <Text style={styles.profileButtonText}>👤</Text>
        </TouchableOpacity>
      </View>

      {/* SECCIÓN 1: HOME (CUENTAS) */}
      {tabActiva === 0 && (
        <Animated.View
          style={[
            styles.tabContent,
            { paddingBottom: 5 },
            estiloTransicionPestana,
          ]}
        >
          <View
            style={[
              styles.header,
              {
                backgroundColor: tema.fondoHeader,
                borderColor: tema.bordeColor,
                marginBottom: 8,
              },
            ]}
          >
            <View style={styles.headerTopRow}>
              <Text style={[styles.subTitle, { color: tema.textoSecundario }]}>
                Balance actual
              </Text>
            </View>
            <View style={styles.balanceRow}>
              <Text
                style={[styles.balanceAmount, { color: tema.textoPrincipal }]}
              >
                {formatearMonto(totalBalance)}
              </Text>
              <Text
                style={[styles.currencyText, { color: tema.textoSecundario }]}
              >
                PEN
              </Text>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 120 }}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.billeterasChips}
            >
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.billeteraChip,
                  {
                    backgroundColor:
                      billeteraActivaId === null ? tema.primario : tema.cardBg,
                    borderColor:
                      billeteraActivaId === null
                        ? tema.primario
                        : tema.bordeColor,
                  },
                ]}
                onPress={() => cambiarBilleteraActiva(null)}
              >
                <Text
                  style={[
                    styles.billeteraChipText,
                    {
                      color:
                        billeteraActivaId === null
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
                const activa = billeteraActivaId === billeteraId;
                const colorBilletera = billetera.color || tema.primario;

                return (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
                    key={String(billetera.id)}
                    style={[
                      styles.billeteraChip,
                      {
                        backgroundColor: activa ? colorBilletera : tema.cardBg,
                        borderColor: activa ? colorBilletera : tema.bordeColor,
                      },
                    ]}
                    onPress={() => cambiarBilleteraActiva(billeteraId)}
                    delayLongPress={1500}
                    onLongPress={() => {
                      darFeedbackImpactoMedio();
                      abrirOpcionesBilletera(billetera);
                    }}
                  >
                    <Text
                      style={[
                        styles.billeteraChipText,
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
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.billeteraChip,
                  {
                    backgroundColor: tema.inputBg,
                    borderColor: tema.bordeColor,
                  },
                ]}
                onPress={() => {
                  setBilleteraSeleccionada(null);
                  setNuevaBilleteraNombre("");
                  setNuevaBilleteraEmoji("👛");
                  setNuevaBilleteraColor("");
                  setModalBilleteraVisible(true);
                }}
              >
                <Text
                  style={[styles.billeteraChipText, { color: tema.primario }]}
                >
                  + Nueva
                </Text>
              </TouchableOpacity>
            </ScrollView>
            <View style={styles.listContainer}>
              <View style={styles.listHeaderRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: tema.textoPrincipal },
                    ]}
                  >
                    {filtrandoPorFecha && fechaSeleccionada
                      ? `Registros de ${obtenerEtiquetaFecha(fechaSeleccionada)}`
                      : "Historial Reciente"}
                  </Text>
                  {cantidadFiltrosActivos > 0 && (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      onPress={limpiarFiltros}
                      style={{ alignSelf: "flex-start", marginTop: 4 }}
                    >
                      <Text
                        style={{
                          color: tema.primario,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        Limpiar filtros
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.calendarButtonsRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
                    style={[
                      styles.calendarButton,
                      { backgroundColor: tema.primario },
                    ]}
                    onPress={() => setMostrarCalendario(true)}
                  >
                    <Text
                      style={[
                        styles.calendarButtonText,
                        { color: tema.textoSobrePrimario },
                      ]}
                    >
                      📅 Fecha
                    </Text>
                  </TouchableOpacity>
                  {filtrandoPorFecha && (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      style={styles.clearFilterButton}
                      onPress={() => {
                        setLimiteVisible(30);
                        setFiltrandoPorFecha(false);
                      }}
                    >
                      <Text style={styles.clearFilterText}>Ver Todo</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
                    style={[
                      styles.calendarButton,
                      { backgroundColor: tema.primario, marginLeft: 6 },
                    ]}
                    onPress={() => setModalFiltrosVisible(true)}
                  >
                    <Text
                      style={[
                        styles.calendarButtonText,
                        { color: tema.textoSobrePrimario },
                      ]}
                    >
                      🔎 Buscar
                      {cantidadFiltrosActivos > 0
                        ? ` (${cantidadFiltrosActivos})`
                        : ""}
                    </Text>
                  </TouchableOpacity>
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
                      setLimiteVisible(30);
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
                    {
                      backgroundColor: tema.cardBg,
                      flexDirection: "column",
                      alignItems: "stretch",
                      gap: 12,
                    },
                  ]}
                >
                  <Text
                    style={[styles.emptyText, { color: tema.textoSecundario }]}
                  >
                    {transaccionesBilleteraActiva.length > 0 &&
                    (cantidadFiltrosActivos > 0 || filtrandoPorFecha)
                      ? "No se encontraron movimientos con estos filtros"
                      : "No hubo registros ese día"}
                  </Text>
                  {transaccionesBilleteraActiva.length > 0 &&
                  (cantidadFiltrosActivos > 0 || filtrandoPorFecha) ? (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      style={[
                        styles.cerrarGloboBtn,
                        { backgroundColor: tema.inputBg, marginTop: 0 },
                      ]}
                      onPress={limpiarFiltros}
                    >
                      <Text style={styles.cerrarGloboText}>
                        Limpiar filtros
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Image
                      source={require("./Assets/ImgDecorative-Registros.png")}
                      style={styles.emptyImageSmall}
                    />
                  )}
                </View>
              ) : (
                <>
                  {transaccionesConSeccion.map((item, index) => {
                    const esInformativa = item.tipo === "info";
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
                            {
                              backgroundColor: esInformativa
                                ? tema.inputBg
                                : tema.cardBg,
                              borderWidth: 1,
                              borderColor: esInformativa
                                ? tema.primario
                                : tema.bordeColor,
                            },
                          ]}
                        >
                          <View style={styles.transactionLeft}>
                            <View
                              style={[
                                styles.categoryIconContainer,
                                {
                                  backgroundColor: esInformativa
                                    ? tema.bordeColor
                                    : tema.inputBg,
                                },
                              ]}
                            >
                              <Text style={styles.categoryEmoji}>
                                {partesCat[0]}
                              </Text>
                            </View>
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={[
                                  styles.itemConcepto,
                                  { color: tema.textoPrincipal },
                                ]}
                              >
                                {item.concepto}
                              </Text>
                              <Text
                                style={[
                                  styles.itemCategoria,
                                  { color: tema.textoSecundario },
                                ]}
                              >
                                {esInformativa
                                  ? "Meta lograda"
                                  : partesCat.slice(1).join(" ")}
                              </Text>
                              <Text
                                style={{
                                  color: tema.textoSecundario,
                                  fontSize: 11,
                                }}
                              >
                                {formatearHora(item.created_at || item.fecha)}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.montoYAcciones}>
                            {esInformativa ? (
                              <Text
                                style={{
                                  color: "#fbbf24",
                                  fontSize: 13,
                                  fontWeight: "600",
                                  textAlign: "right",
                                  fontVariant: ["tabular-nums"],
                                }}
                              >
                                Meta: S/ {montoFormateado}
                              </Text>
                            ) : (
                              <Text
                                style={[
                                  styles.itemMonto,
                                  {
                                    color: esIngreso ? "#10B981" : "#EF4444",
                                  },
                                ]}
                              >
                                {esIngreso
                                  ? `+ S/ ${montoFormateado}`
                                  : `- S/ ${montoFormateado}`}
                              </Text>
                            )}
                            {!esInformativa &&
                              !CATEGORIAS_PROTEGIDAS.includes(
                                item.categoria,
                              ) && (
                                <TouchableOpacity
                                  activeOpacity={0.75}
                                  onPressIn={darFeedbackSeleccion}
                                  onPress={() => eliminarTransaccion(item)}
                                  accessibilityRole="button"
                                  accessibilityLabel={`Opciones para ${item.concepto}`}
                                  hitSlop={{
                                    top: 8,
                                    bottom: 8,
                                    left: 8,
                                    right: 8,
                                  }}
                                >
                                  <Text style={styles.threeDots}>⋮</Text>
                                </TouchableOpacity>
                              )}
                          </View>
                        </View>
                      </View>
                    );
                  })}
                  {transaccionesFiltradasAvanzadas.length > limiteVisible && (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      onPress={() =>
                        setLimiteVisible((limiteActual) => limiteActual + 30)
                      }
                      style={[
                        styles.botonCargarMas,
                        {
                          backgroundColor: tema.inputBg,
                          borderColor: tema.bordeColor,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.textoBotonCargarMas,
                          { color: tema.primario },
                        ]}
                      >
                        Cargar más movimientos
                      </Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      )}

      {/* 📊 TAB 1: RESUMEN Y ESTADÍSTICAS */}
      <Animated.View
        style={[
          { flex: 1, display: tabActiva === 1 ? "flex" : "none" },
          estiloTransicionPestana,
        ]}
      >
        <ResumenStats
          transacciones={transacciones}
          tema={tema}
          billeteras={billeteras}
        />
      </Animated.View>

      {/* SECCIÓN 3: AHORROS */}
      {tabActiva === 2 && (
        <Animated.ScrollView
          style={[styles.tabContent, estiloTransicionPestana]}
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
                color: tema.textoPrincipal,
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
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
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
                style={{
                  color: tema.textoPrincipal,
                  fontSize: 20,
                  fontWeight: "bold",
                }}
              >
                ⋮
              </Text>
            </TouchableOpacity>
          </View>

          {/* Badge con el monto objetivo */}
          <View style={styles.metaSuperiorContainer}>
            <Text
              style={[
                styles.metaSuperiorTextoUnido,
                { color: tema.textoPrincipal },
              ]}
            >
              🚩 META: S/ {formatearMonto(metaAhorro)}
            </Text>
          </View>

          <View style={styles.chanchitoMainContainer}>
            {/* Círculo de progreso fluido */}
            <Animated.View style={{ transform: [{ scale: chanchitoScale }] }}>
              <AnilloProgreso
                porcentaje={porcentajeAhorro}
                colorPrimario={tema.primario}
                colorFondo={tema.bordeColor}
                colorInterior={tema.cardBg}
              >
                <Image
                  source={require("./Assets/Cerdito.png")}
                  style={styles.cerditoImagenExtraGrande}
                />
              </AnilloProgreso>
            </Animated.View>

            {ahorrosList.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={styles.disolverBtn}
                onPress={disolverChanchito}
              >
                <Text style={styles.disolverBtnText}>
                  💥 Disolver Chanchito (Retirar todo)
                </Text>
              </TouchableOpacity>
            )}

            <Text
              style={[
                styles.sectionTitleHistorial,
                { color: tema.textoPrincipal },
              ]}
            >
              Historial del Chanchito
            </Text>

            {ahorrosConSeccion.length === 0 ? (
              <Text
                style={[styles.sinAhorrosText, { color: tema.textoSecundario }]}
              >
                Aún no tienes ahorros registrados. ¡Usa el botón + para empezar!
              </Text>
            ) : (
              ahorrosConSeccion.map((item, index) => {
                const montoFormateado = formatearMonto(item.monto || 0);
                const billeteraOrigen = billeteras.find(
                  (billetera) =>
                    item.billetera_id != null &&
                    Number(billetera.id) === Number(item.billetera_id),
                );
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
                        {
                          backgroundColor: tema.cardBg,
                          borderColor: tema.bordeColor,
                        },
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
                          <Text
                            style={[
                              styles.itemConcepto,
                              { color: tema.textoPrincipal },
                            ]}
                          >
                            Depósito Ahorro
                          </Text>
                          <Text
                            style={[
                              styles.itemCategoria,
                              { color: tema.textoSecundario },
                            ]}
                          >
                            Ahorro registrado
                          </Text>
                          {billeteraOrigen && (
                            <Text
                              style={{
                                color: tema.textoSecundario,
                                fontSize: 11,
                                marginTop: 2,
                              }}
                            >
                              Extraído de: {billeteraOrigen.emoji || "👛"}{" "}
                              {billeteraOrigen.nombre}
                            </Text>
                          )}
                          <Text
                            style={{
                              color: tema.textoSecundario,
                              fontSize: 11,
                            }}
                          >
                            {formatearHora(item.created_at || item.fecha)}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.montoYAcciones}>
                        <Text style={[styles.itemMonto, { color: "#10B981" }]}>
                          + S/ {montoFormateado}
                        </Text>
                        {!CATEGORIAS_PROTEGIDAS.includes(item.categoria) && (
                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPressIn={darFeedbackSeleccion}
                            onPress={() => eliminarDepositoAhorro(item)}
                          >
                            <Text style={styles.threeDots}>⋮</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </Animated.ScrollView>
      )}

      {/* MODAL GLOBO FLOTANTE INDEPENDIENTE */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalMasVisible}
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setModalMasVisible(false)}
      >
        <View style={styles.modalGloboOverlay}>
          <View
            style={[
              styles.modalGloboContent,
              {
                backgroundColor: tema.cardBg,
                borderColor: tema.bordeColor,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            {/* GLOBO DE HOME */}
            {tabActiva === 0 && (
              <View>
                <Text
                  style={[
                    styles.chanchitoFormHeader,
                    { color: tema.textoPrincipal },
                  ]}
                >
                  ⚡ Registrar Movimiento
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    { color: tema.textoPrincipal },
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                    },
                  ]}
                  placeholder="Concepto (ej. Almuerzo)"
                  placeholderTextColor={tema.textoSecundario}
                  value={concepto}
                  onChangeText={setConcepto}
                />
                <TextInput
                  style={[
                    styles.input,
                    { color: tema.textoPrincipal },
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                    },
                  ]}
                  placeholder="Monto (ej. 15.50)"
                  placeholderTextColor={tema.textoSecundario}
                  keyboardType="decimal-pad"
                  value={monto}
                  onChangeText={setMonto}
                />

                <Text
                  style={[
                    styles.labelCategoria,
                    { color: tema.textoSecundario },
                  ]}
                >
                  Categoría:
                </Text>
                <View style={styles.categoriasRow}>
                  {categoriasDisponibles.map((cat) => (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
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
                          { color: tema.textoSecundario },
                          categoriaSeleccionada === cat.nombre && [
                            styles.categoriaChipTextActivo,
                            { color: tema.textoSobrePrimario },
                          ],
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
                        { color: tema.textoPrincipal },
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
                        { color: tema.textoPrincipal },
                        {
                          backgroundColor: tema.inputBg,
                          borderColor: tema.bordeColor,
                        },
                      ]}
                      placeholder="Nombre categoría"
                      placeholderTextColor={tema.textoSecundario}
                      value={categoriaPersonalizada}
                      onChangeText={setCategoriaPersonalizada}
                    />
                  </View>
                )}

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
                    style={[styles.button, styles.buttonIngreso]}
                    onPress={() => agregarTransaccion("ingreso")}
                  >
                    <Text
                      style={[styles.buttonTextLight, { color: "#081412" }]}
                    >
                      + Ingreso
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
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
                <Text
                  style={[
                    styles.chanchitoFormHeader,
                    { color: tema.textoPrincipal },
                  ]}
                >
                  🐷 Depositar a tu Chanchito
                </Text>
                <Text
                  style={[
                    styles.labelCategoria,
                    { color: tema.textoSecundario },
                  ]}
                >
                  Extraer dinero de:
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.billeterasChips}
                >
                  {billeteras.map((billetera) => {
                    const billeteraId = Number(billetera.id);
                    const seleccionada = billeteraDepositoId === billeteraId;
                    const colorBilletera = billetera.color || tema.primario;

                    return (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPressIn={darFeedbackSeleccion}
                        key={String(billetera.id)}
                        style={[
                          styles.billeteraChip,
                          {
                            backgroundColor: seleccionada
                              ? colorBilletera
                              : tema.inputBg,
                            borderColor: seleccionada
                              ? colorBilletera
                              : tema.bordeColor,
                          },
                        ]}
                        onPress={() => setBilleteraDepositoId(billeteraId)}
                      >
                        <Text
                          style={[
                            styles.billeteraChipText,
                            {
                              color:
                                billeteraDepositoId === billeteraId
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
                <TextInput
                  style={[
                    styles.input,
                    { color: tema.textoPrincipal },
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                    },
                  ]}
                  placeholder="Monto a guardar (ej. 50)"
                  placeholderTextColor={tema.textoSecundario}
                  keyboardType="decimal-pad"
                  value={monto}
                  onChangeText={setMonto}
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPressIn={darFeedbackSeleccion}
                  style={[
                    styles.buttonFull,
                    {
                      backgroundColor: "#10B981",
                      opacity: depositoEnCurso ? 0.6 : 1,
                    },
                  ]}
                  onPress={depositarAlChanchito}
                  disabled={depositoEnCurso}
                >
                  <Text style={[styles.buttonTextLight, { color: "#081412" }]}>
                    {depositoEnCurso ? "Guardando..." : "Guardar en Chanchito"}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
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
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              Opciones del Chanchito 🐷
            </Text>

            {/* Opción 1: Configurar nombre y meta (bloqueada si ya hay ahorros) */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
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
                  mostrarAlerta(
                    "Meta bloqueada 🔒",
                    "Ya tienes dinero ahorrado en esta meta. Para cambiar el nombre o el monto, primero debes completarla o disolver el chanchito.",
                  );
                  return;
                }
                setNuevaFinalidadInput(finalidadAhorro);
                setNuevaMetaInput(String(metaAhorro));
                setNuevoComentarioMetaInput(comentarioMetaAhorro);
                setModalMetaVisible(true);
              }}
            >
              <Text
                style={[
                  styles.buttonTextLight,
                  {
                    color:
                      ahorrosList.length === 0
                        ? tema.textoSobrePrimario
                        : "#ffffff",
                    textAlign: "center",
                  },
                ]}
              >
                {ahorrosList.length === 0
                  ? "✏️ Configurar Meta y Finalidad"
                  : "🔒 Meta en curso (Bloqueada)"}
              </Text>
            </TouchableOpacity>

            {/* Opción 2: Extraer metas completadas de ahorros_main */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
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
              <Text
                style={[
                  styles.buttonTextLight,
                  { color: "#081412", textAlign: "center" },
                ]}
              >
                🏦 Extraer Metas Completadas ({ahorrosMainList.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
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
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              Configurar Meta de Ahorro
            </Text>
            <TextInput
              style={[
                styles.input,
                { color: tema.textoPrincipal },
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Finalidad (ej. Ahorros para Carro)"
              placeholderTextColor={tema.textoSecundario}
              value={nuevaFinalidadInput}
              onChangeText={setNuevaFinalidadInput}
            />
            <TextInput
              style={[
                styles.input,
                { color: tema.textoPrincipal },
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Nueva meta (ej. 500)"
              placeholderTextColor={tema.textoSecundario}
              keyboardType="decimal-pad"
              value={nuevaMetaInput}
              onChangeText={setNuevaMetaInput}
            />
            <TextInput
              style={[
                styles.input,
                { color: tema.textoPrincipal },
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Comentario opcional (motivo de la meta)"
              placeholderTextColor={tema.textoSecundario}
              value={nuevoComentarioMetaInput}
              onChangeText={setNuevoComentarioMetaInput}
            />
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.cerrarModalBtn,
                {
                  backgroundColor: tema.primario,
                  width: "100%",
                  alignItems: "center",
                },
              ]}
              onPress={() => {
                if (!nuevaFinalidadInput.trim()) {
                  mostrarAlerta(
                    "Finalidad requerida",
                    "Ingresa una finalidad para tu meta de ahorro.",
                  );
                  return;
                }
                const val = parseFloat(nuevaMetaInput);
                if (!isNaN(val) && val > 0) setMetaAhorro(val);
                setFinalidadAhorro(nuevaFinalidadInput.trim());
                setComentarioMetaAhorro(nuevoComentarioMetaInput.trim());
                setModalMetaVisible(false);
                setNuevaMetaInput("");
                setNuevoComentarioMetaInput("");
              }}
            >
              <Text
                style={[
                  styles.cerrarModalText,
                  { color: tema.textoSobrePrimario },
                ]}
              >
                Guardar Meta
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[styles.cerrarGloboBtn, { width: "100%", marginTop: 10 }]}
              onPress={() => {
                setModalMetaVisible(false);
                setNuevaMetaInput("");
                setNuevaFinalidadInput("");
                setNuevoComentarioMetaInput("");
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
        }}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg, width: "90%" },
            ]}
          >
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              🏦 Metas Completadas
            </Text>

            {ahorrosMainList.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 18 }}>
                <Image
                  source={require("./Assets/ImgDecorative-Registros.png")}
                  style={styles.emptyImageSmall}
                />
                <Text
                  style={[
                    styles.emptyText,
                    {
                      color: tema.textoSecundario,
                      marginTop: 12,
                      textAlign: "center",
                    },
                  ]}
                >
                  Aún no tienes metas completadas para extraer
                </Text>
              </View>
            ) : metaParaExtraer ? (
              <View style={{ width: "100%" }}>
                <Text
                  style={{
                    color: tema.textoPrincipal,
                    fontSize: 16,
                    fontWeight: "bold",
                    marginBottom: 4,
                  }}
                >
                  {metaParaExtraer.concepto || "Meta completada"}
                </Text>
                <Text
                  style={{
                    color: "#10B981",
                    fontSize: 18,
                    fontWeight: "bold",
                    marginBottom: 12,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  S/ {formatearMonto(Number(metaParaExtraer.monto || 0))}
                </Text>

                {metaParaExtraer.comentario?.trim() ? (
                  <View
                    style={{
                      width: "100%",
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 12,
                    }}
                  >
                    <Text
                      style={{
                        color: tema.textoSecundario,
                        fontSize: 11,
                        marginBottom: 4,
                      }}
                    >
                      Comentario de la meta
                    </Text>
                    <Text
                      style={{
                        color: tema.textoPrincipal,
                        fontSize: 14,
                      }}
                    >
                      {metaParaExtraer.comentario.trim()}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.buttonRow}>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
                    style={[styles.button, { backgroundColor: "#475569" }]}
                    onPress={() => {
                      setModalExtraerVisible(false);
                      setMetaParaExtraer(null);
                    }}
                  >
                    <Text
                      style={[styles.buttonTextLight, { color: "#ffffff" }]}
                    >
                      Volver / Cancelar
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
                    style={[styles.button, styles.buttonIngreso]}
                    onPress={confirmarExtraccionMeta}
                  >
                    <Text
                      style={[styles.buttonTextLight, { color: "#081412" }]}
                    >
                      Extraer al Balance
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 280, width: "100%" }}>
                {ahorrosMainList.map((meta) => (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPressIn={darFeedbackSeleccion}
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
                      <Text
                        style={[
                          styles.itemConcepto,
                          { color: tema.textoPrincipal },
                        ]}
                      >
                        {meta.concepto || "Meta del chanchito"}
                      </Text>
                      <Text
                        style={[
                          styles.itemCategoria,
                          { color: tema.textoSecundario },
                        ]}
                      >
                        Toca para ver la meta
                      </Text>
                    </View>
                    <Text style={[styles.itemMonto, { color: "#10B981" }]}>
                      S/ {formatearMonto(Number(meta.monto || 0))}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {!metaParaExtraer && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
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
                }}
              >
                <Text
                  style={[
                    styles.cerrarModalText,
                    { color: tema.textoSobrePrimario },
                  ]}
                >
                  Cerrar
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalPerfilVisible}
        onRequestClose={() => setModalPerfilVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg },
            ]}
          >
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              Perfil
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.buttonFull,
                { backgroundColor: tema.primario, width: "100%" },
              ]}
              onPress={() => {
                setModalPerfilVisible(false);
                setModalColoresVisible(true);
              }}
            >
              <Text
                style={[
                  styles.buttonTextLight,
                  { color: tema.textoSobrePrimario },
                ]}
              >
                🎨 Tema visual
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.buttonFull,
                {
                  backgroundColor: tema.inputBg,
                  borderWidth: 1,
                  borderColor: tema.bordeColor,
                  width: "100%",
                  marginTop: 10,
                },
              ]}
              onPress={() => {
                setModalPerfilVisible(false);
                setPasoTutorial(0);
                setModalTutorialVisible(true);
              }}
            >
              <Text
                style={[
                  styles.tutorialProfileText,
                  { color: tema.textoPrincipal },
                ]}
              >
                Ver guía rápida
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.buttonFull,
                { backgroundColor: "#ef4444", width: "100%", marginTop: 10 },
              ]}
              onPress={() => {
                setModalPerfilVisible(false);
                cerrarSesion();
              }}
            >
              <Text style={styles.buttonTextLight}>🚪 Cerrar sesión</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[styles.cerrarGloboBtn, { width: "100%", marginTop: 10 }]}
              onPress={() => setModalPerfilVisible(false)}
            >
              <Text style={styles.cerrarGloboText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={modalTutorialVisible}
        onRequestClose={() => void finalizarTutorial()}
      >
        <View style={styles.tutorialOverlay}>
          <View
            style={[
              styles.tutorialCard,
              { backgroundColor: tema.cardBg, borderColor: tema.bordeColor },
            ]}
          >
            <View style={styles.tutorialTopRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                onPress={() => void finalizarTutorial()}
                accessibilityRole="button"
                accessibilityLabel="Saltar guía rápida"
              >
                <Text
                  style={[
                    styles.tutorialSkipText,
                    { color: tema.textoSecundario },
                  ]}
                >
                  Saltar
                </Text>
              </TouchableOpacity>
            </View>
            {pasoTutorial === 0 && (
              <Image
                source={
                  tema.nombre === "Clean Light"
                    ? require("./Assets/icon-black.png")
                    : require("./Assets/icon-white.png")
                }
                style={styles.tutorialLogo}
              />
            )}
            <Text
              style={[
                styles.tutorialTitle,
                { color: tema.textoPrincipal },
              ]}
            >
              {PASOS_TUTORIAL[pasoTutorial].titulo}
            </Text>
            <Text
              style={[
                styles.tutorialDescription,
                { color: tema.textoSecundario },
              ]}
            >
              {PASOS_TUTORIAL[pasoTutorial].texto}
            </Text>
            <View style={styles.tutorialProgress}>
              {PASOS_TUTORIAL.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.tutorialDot,
                    {
                      backgroundColor:
                        index === pasoTutorial
                          ? tema.primario
                          : tema.bordeColor,
                    },
                  ]}
                />
              ))}
            </View>
            <View style={styles.tutorialNavigation}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                disabled={pasoTutorial === 0}
                style={[
                  styles.tutorialButton,
                  styles.tutorialBackButton,
                  {
                    backgroundColor: tema.inputBg,
                    borderColor: tema.bordeColor,
                    opacity: pasoTutorial === 0 ? 0.5 : 1,
                  },
                ]}
                onPress={() =>
                  setPasoTutorial((paso) => Math.max(paso - 1, 0))
                }
              >
                <Text
                  style={[
                    styles.tutorialButtonText,
                    { color: tema.textoPrincipal },
                  ]}
                >
                  Atrás
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.tutorialButton,
                  { backgroundColor: tema.primario },
                ]}
                onPress={() => {
                  if (pasoTutorial === PASOS_TUTORIAL.length - 1) {
                    void finalizarTutorial();
                  } else {
                    setPasoTutorial((paso) =>
                      Math.min(paso + 1, PASOS_TUTORIAL.length - 1),
                    );
                  }
                }}
              >
                <Text
                  style={[
                    styles.tutorialButtonText,
                    { color: tema.textoSobrePrimario },
                  ]}
                >
                  {pasoTutorial === PASOS_TUTORIAL.length - 1
                    ? "¡Empezar!"
                    : "Siguiente"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalOpcionesBilleteraVisible}
        onRequestClose={() => {
          setModalOpcionesBilleteraVisible(false);
          setBilleteraSeleccionada(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg },
            ]}
          >
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              {billeteraSeleccionada
                ? `${billeteraSeleccionada.emoji || "👛"} ${billeteraSeleccionada.nombre}`
                : "Opciones de billetera"}
            </Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.buttonFull,
                { backgroundColor: tema.primario, width: "100%" },
              ]}
              onPress={editarBilleteraSeleccionada}
            >
              <Text
                style={[
                  styles.buttonTextLight,
                  { color: tema.textoSobrePrimario },
                ]}
              >
                ✏️ Renombrar
              </Text>
            </TouchableOpacity>
            {billeteraSeleccionada?.es_principal ? (
              <Text
                style={{
                  color: tema.textoSecundario,
                  textAlign: "center",
                  marginTop: 12,
                }}
              >
                No se puede eliminar la billetera principal.
              </Text>
            ) : (
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.buttonFull,
                  {
                    backgroundColor: "#ef4444",
                    width: "100%",
                    marginTop: 10,
                  },
                ]}
                onPress={eliminarBilleteraSeleccionada}
              >
                <Text style={styles.buttonTextLight}>🗑️ Eliminar</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[styles.cerrarGloboBtn, { width: "100%", marginTop: 10 }]}
              onPress={() => {
                setModalOpcionesBilleteraVisible(false);
                setBilleteraSeleccionada(null);
              }}
            >
              <Text style={styles.cerrarGloboText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalBilleteraVisible}
        onRequestClose={() => setModalBilleteraVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              { backgroundColor: tema.cardBg },
            ]}
          >
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              {billeteraSeleccionada ? "Editar billetera" : "Nueva billetera"}
            </Text>
            <TextInput
              style={[
                styles.input,
                { color: tema.textoPrincipal },
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Nombre (ej. Viajes)"
              placeholderTextColor={tema.textoSecundario}
              value={nuevaBilleteraNombre}
              onChangeText={setNuevaBilleteraNombre}
              maxLength={40}
            />
            <TextInput
              style={[
                styles.input,
                { color: tema.textoPrincipal },
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder="Emoji (ej. ✈️)"
              placeholderTextColor={tema.textoSecundario}
              value={nuevaBilleteraEmoji}
              onChangeText={setNuevaBilleteraEmoji}
              maxLength={8}
            />
            <TextInput
              style={[
                styles.input,
                { color: tema.textoPrincipal },
                {
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  width: "100%",
                },
              ]}
              placeholder={`Color opcional (ej. ${tema.primario})`}
              placeholderTextColor={tema.textoSecundario}
              value={nuevaBilleteraColor}
              onChangeText={setNuevaBilleteraColor}
              autoCapitalize="none"
              maxLength={7}
            />
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.cerrarModalBtn,
                {
                  backgroundColor: tema.primario,
                  width: "100%",
                  alignItems: "center",
                },
              ]}
              onPress={crearBilletera}
            >
              <Text
                style={[
                  styles.cerrarModalText,
                  { color: tema.textoSobrePrimario },
                ]}
              >
                {billeteraSeleccionada ? "Guardar cambios" : "Crear billetera"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[styles.cerrarGloboBtn, { width: "100%", marginTop: 10 }]}
              onPress={() => {
                setModalBilleteraVisible(false);
                setBilleteraSeleccionada(null);
                setNuevaBilleteraNombre("");
                setNuevaBilleteraEmoji("👛");
                setNuevaBilleteraColor("");
              }}
            >
              <Text style={styles.cerrarGloboText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalFiltrosVisible}
        onRequestClose={() => setModalFiltrosVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContentVertical,
              {
                backgroundColor: tema.cardBg,
                width: "92%",
                maxHeight: "88%",
                alignItems: "stretch",
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              Filtros de movimientos
            </Text>
            <ScrollView
              style={{ width: "100%", flexShrink: 1 }}
              contentContainerStyle={{ paddingBottom: 8 }}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                style={[
                  styles.input,
                  { color: tema.textoPrincipal },
                  {
                    backgroundColor: tema.inputBg,
                    borderColor: tema.bordeColor,
                    width: "100%",
                  },
                ]}
                placeholder="Buscar concepto o categoría"
                placeholderTextColor={tema.textoSecundario}
                value={filtroTexto}
                onChangeText={(texto) => {
                  setLimiteVisible(30);
                  setFiltroTexto(texto);
                }}
                autoCapitalize="none"
              />

              <Text
                style={[styles.labelCategoria, { color: tema.textoSecundario }]}
              >
                Tipo
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {opcionesTipoFiltro.map((opcion) => {
                  const activo = filtroTipo === opcion.valor;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      key={opcion.valor}
                      style={{
                        backgroundColor: activo ? tema.primario : tema.inputBg,
                        borderColor: activo ? tema.primario : tema.bordeColor,
                        borderWidth: 1,
                        borderRadius: 999,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        marginRight: 8,
                        marginBottom: 8,
                      }}
                      onPress={() => {
                        setLimiteVisible(30);
                        setFiltroTipo(opcion.valor);
                      }}
                    >
                      <Text
                        style={{
                          color: activo
                            ? tema.textoSobrePrimario
                            : tema.textoPrincipal,
                          fontWeight: "600",
                        }}
                      >
                        {opcion.texto}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={{
                  backgroundColor: tema.inputBg,
                  borderColor: tema.bordeColor,
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 12,
                  marginVertical: 8,
                }}
                onPress={() => {
                  setLimiteVisible(30);
                  setMostrarInfoFiltros((actual) => !actual);
                }}
              >
                <Text style={{ color: tema.textoPrincipal }}>
                  {mostrarInfoFiltros ? "☑" : "☐"} Mostrar tarjetas informativas
                  (Metas logradas)
                </Text>
              </TouchableOpacity>

              <Text
                style={[styles.labelCategoria, { color: tema.textoSecundario }]}
              >
                Fecha
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {opcionesFechaFiltro.map((opcion) => {
                  const activo = filtroFechaPreset === opcion.valor;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPressIn={darFeedbackSeleccion}
                      key={opcion.valor}
                      style={{
                        backgroundColor: activo ? tema.primario : tema.inputBg,
                        borderColor: activo ? tema.primario : tema.bordeColor,
                        borderWidth: 1,
                        borderRadius: 999,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        marginRight: 8,
                        marginBottom: 8,
                      }}
                      onPress={() => {
                        setLimiteVisible(30);
                        setFiltroFechaPreset(opcion.valor);
                      }}
                    >
                      <Text
                        style={{
                          color: activo
                            ? tema.textoSobrePrimario
                            : tema.textoPrincipal,
                          fontWeight: "600",
                        }}
                      >
                        {opcion.texto}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text
                style={[styles.labelCategoria, { color: tema.textoSecundario }]}
              >
                Categorías
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {categoriasFiltroDisponibles.length > 0 ? (
                  categoriasFiltroDisponibles.map((categoria) => {
                    const activa = filtroCategorias.includes(categoria);
                    return (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPressIn={darFeedbackSeleccion}
                        key={categoria}
                        style={{
                          backgroundColor: activa
                            ? tema.primario
                            : tema.inputBg,
                          borderColor: activa ? tema.primario : tema.bordeColor,
                          borderWidth: 1,
                          borderRadius: 999,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          marginRight: 8,
                          marginBottom: 8,
                        }}
                        onPress={() => {
                          setLimiteVisible(30);
                          setFiltroCategorias((actuales) =>
                            activa
                              ? actuales.filter((item) => item !== categoria)
                              : [...actuales, categoria],
                          );
                        }}
                      >
                        <Text
                          style={{
                            color: activa
                              ? tema.textoSobrePrimario
                              : tema.textoPrincipal,
                            fontWeight: "600",
                          }}
                        >
                          {categoria}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                ) : (
                  <Text
                    style={{
                      color: tema.textoSecundario,
                      marginBottom: 10,
                    }}
                  >
                    No hay categorías disponibles.
                  </Text>
                )}
              </View>

              <Text
                style={[styles.labelCategoria, { color: tema.textoSecundario }]}
              >
                Rango de monto
              </Text>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <TextInput
                  style={[
                    styles.input,
                    { color: tema.textoPrincipal },
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                      width: "48%",
                    },
                  ]}
                  placeholder="Mín. (S/)"
                  placeholderTextColor={tema.textoSecundario}
                  value={filtroMontoMin}
                  onChangeText={(montoMinimo) => {
                    setLimiteVisible(30);
                    setFiltroMontoMin(montoMinimo);
                  }}
                  keyboardType="decimal-pad"
                />
                <TextInput
                  style={[
                    styles.input,
                    { color: tema.textoPrincipal },
                    {
                      backgroundColor: tema.inputBg,
                      borderColor: tema.bordeColor,
                      width: "48%",
                    },
                  ]}
                  placeholder="Máx. (S/)"
                  placeholderTextColor={tema.textoSecundario}
                  value={filtroMontoMax}
                  onChangeText={(montoMaximo) => {
                    setLimiteVisible(30);
                    setFiltroMontoMax(montoMaximo);
                  }}
                  keyboardType="decimal-pad"
                />
              </View>
            </ScrollView>

            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.buttonFull,
                { backgroundColor: tema.primario, width: "100%" },
              ]}
              onPress={() => {
                setLimiteVisible(30);
                setModalFiltrosVisible(false);
              }}
            >
              <Text
                style={[
                  styles.buttonTextLight,
                  { color: tema.textoSobrePrimario },
                ]}
              >
                Aplicar
              </Text>
            </TouchableOpacity>
            <View
              style={{
                width: "100%",
                flexDirection: "row",
                alignItems: "center",
                marginTop: 10,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.cerrarGloboBtn,
                  {
                    flex: 1,
                    width: "auto",
                    marginTop: 0,
                    marginRight: 6,
                    backgroundColor: tema.inputBg,
                  },
                ]}
                onPress={limpiarFiltros}
              >
                <Text
                  style={[
                    styles.cerrarGloboText,
                    { color: tema.textoPrincipal },
                  ]}
                >
                  Limpiar todo
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                style={[
                  styles.cerrarGloboBtn,
                  {
                    flex: 1,
                    width: "auto",
                    marginTop: 0,
                    marginLeft: 6,
                  },
                ]}
                onPress={() => setModalFiltrosVisible(false)}
              >
                <Text
                  style={[
                    styles.cerrarGloboText,
                    { color: tema.textoPrincipal },
                  ]}
                >
                  Cerrar
                </Text>
              </TouchableOpacity>
            </View>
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
            <Text style={[styles.modalTitle, { color: tema.textoPrincipal }]}>
              Elige tu estilo visual
            </Text>
            <View style={styles.circulosColumn}>
              {(["obsidian", "emerald", "light"] as const).map((t) => (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPressIn={darFeedbackSeleccion}
                  key={t}
                  style={styles.circuloRowItem}
                  onPress={() => {
                    setTemaActual(t);
                    setModalColoresVisible(false);
                  }}
                >
                  <View
                    style={[
                      styles.circuloDoble,
                      { borderColor: tema.bordeColor },
                    ]}
                  >
                    <View
                      style={[
                        styles.mitadCirculo,
                        {
                          backgroundColor: TEMAS[t].primario,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.mitadCirculo,
                        { backgroundColor: TEMAS[t].fondoApp },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.circuloLabel,
                      { color: tema.textoPrincipal },
                    ]}
                  >
                    {TEMAS[t].nombre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              style={[
                styles.cerrarModalBtn,
                { backgroundColor: tema.primario },
              ]}
              onPress={() => setModalColoresVisible(false)}
            >
              <Text
                style={[
                  styles.cerrarModalText,
                  { color: tema.textoSobrePrimario },
                ]}
              >
                Cerrar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 3. NUEVO BOTÓN FLOTANTE (+) */}
      {tabActiva !== 1 && (tabActiva !== 0 || billeteraActivaId !== null) && (
        <TouchableOpacity
          style={[styles.botonFlotante, { backgroundColor: tema.primario }]}
          onPress={() => {
            if (tabActiva === 2) {
              if (!validarFinalidadMeta()) return;
              setBilleteraDepositoId(
                billeteraActivaId ??
                  (billeteraPrincipal?.id != null
                    ? Number(billeteraPrincipal.id)
                    : null),
              );
            }
            setModalMasVisible(true);
          }}
          activeOpacity={0.75}
          onPressIn={darFeedbackSeleccion}
        >
          <Text
            style={[
              styles.textoBotonFlotante,
              { color: tema.textoSobrePrimario },
            ]}
          >
            +
          </Text>
        </TouchableOpacity>
      )}

      {/* 4. NUEVA BARRA DE NAVEGACIÓN (3 PESTAÑAS) */}
      <View
        style={[
          styles.barraNavegacion,
          {
            backgroundColor: tema.cardBg,
            borderColor: tema.bordeColor,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPressIn={darFeedbackSeleccion}
          style={[
            styles.tabBoton,
            tabActiva === 0 && { backgroundColor: tema.inputBg },
          ]}
          onPress={() => cambiarPestana(0)}
          accessibilityRole="button"
          accessibilityState={{ selected: tabActiva === 0 }}
        >
          <Text style={styles.tabIcono}>🏠</Text>
          <Text
            style={[
              styles.tabTexto,
              {
                color: tabActiva === 0 ? tema.primario : tema.textoSecundario,
                fontWeight: tabActiva === 0 ? "700" : "500",
              },
            ]}
          >
            Inicio
          </Text>
          <View
            style={[
              styles.tabIndicador,
              {
                backgroundColor:
                  tabActiva === 0 ? tema.primario : "transparent",
              },
            ]}
          />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          onPressIn={darFeedbackSeleccion}
          style={[
            styles.tabBoton,
            tabActiva === 1 && { backgroundColor: tema.inputBg },
          ]}
          onPress={() => cambiarPestana(1)}
          accessibilityRole="button"
          accessibilityState={{ selected: tabActiva === 1 }}
        >
          <Text style={styles.tabIcono}>📊</Text>
          <Text
            style={[
              styles.tabTexto,
              {
                color: tabActiva === 1 ? tema.primario : tema.textoSecundario,
                fontWeight: tabActiva === 1 ? "700" : "500",
              },
            ]}
          >
            Resumen
          </Text>
          <View
            style={[
              styles.tabIndicador,
              {
                backgroundColor:
                  tabActiva === 1 ? tema.primario : "transparent",
              },
            ]}
          />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          onPressIn={darFeedbackSeleccion}
          style={[
            styles.tabBoton,
            tabActiva === 2 && { backgroundColor: tema.inputBg },
          ]}
          onPress={() => cambiarPestana(2)}
          accessibilityRole="button"
          accessibilityState={{ selected: tabActiva === 2 }}
        >
          <Text style={styles.tabIcono}>🐷</Text>
          <Text
            style={[
              styles.tabTexto,
              {
                color: tabActiva === 2 ? tema.primario : tema.textoSecundario,
                fontWeight: tabActiva === 2 ? "700" : "500",
              },
            ]}
          >
            Ahorros
          </Text>
          <View
            style={[
              styles.tabIndicador,
              {
                backgroundColor:
                  tabActiva === 2 ? tema.primario : "transparent",
              },
            ]}
          />
        </TouchableOpacity>
      </View>
      <AlertaTemada
        visible={alertaTemada !== null}
        titulo={alertaTemada?.titulo || ""}
        mensaje={alertaTemada?.mensaje || ""}
        tipo={alertaTemada?.tipo}
        botones={alertaTemada?.botones || []}
        tema={tema}
        onCerrar={() => setAlertaTemada(null)}
      />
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
    borderRadius: 999,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    height: 76,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 6,
    elevation: 3,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  tabBoton: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tabIndicador: {
    width: 18,
    height: 3,
    borderRadius: 999,
    marginTop: 3,
  },
  tabIcono: { fontSize: 24, marginBottom: 2 },
  tabTexto: { fontSize: 10 },
  appHeader: {
    minHeight: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  appBrand: { flexDirection: "row", alignItems: "center" },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  profileButtonText: { fontSize: 20 },
  billeterasChips: {
    alignItems: "center",
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  billeteraChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8,
  },
  billeteraChipText: { color: "#ffffff", fontSize: 13, fontWeight: "600" },
  headerTopRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 45 },
  tabContent: { flex: 1, paddingBottom: 80 },
  header: {
    borderRadius: 16,
    padding: 22,
    alignItems: "flex-start",
    borderWidth: 1,
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  subTitle: {
    fontSize: 13,
    color: "#e2e8f0",
    fontWeight: "500",
    textTransform: "uppercase",
  },
  balanceRow: { flexDirection: "row", alignItems: "baseline", marginTop: 6 },
  balanceAmount: {
    fontSize: 36,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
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
    borderRadius: 12,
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
    borderRadius: 999,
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
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginHorizontal: 4,
  },
  buttonIngreso: { backgroundColor: "#10B981" },
  buttonGasto: { backgroundColor: "#EF4444" },
  buttonTextLight: { color: "#f8fafc", fontWeight: "700", fontSize: 15 },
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
    borderRadius: 999,
    marginLeft: 5,
  },
  calendarButtonText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
  clearFilterButton: {
    backgroundColor: "#EF4444",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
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
  botonCargarMas: {
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
    marginTop: 4,
    marginBottom: 14,
  },
  textoBotonCargarMas: { fontSize: 14, fontWeight: "600" },
  transactionCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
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
  itemMonto: {
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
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
    borderRadius: 16,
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
    fontWeight: "700",
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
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
    backgroundColor: "#EF4444",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  disolverBtnText: { color: "#ffffff", fontWeight: "bold", fontSize: 13 },
  sectionTitleHistorial: {
    fontSize: 16,
    fontWeight: "700",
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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    padding: 20,
    marginBottom: 0,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  cerrarGloboBtn: {
    width: "100%",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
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
  tutorialOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 22,
  },
  tutorialCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  tutorialTopRow: {
    width: "100%",
    alignItems: "flex-end",
    minHeight: 24,
    marginBottom: 8,
  },
  tutorialSkipText: {
    fontSize: 14,
    fontWeight: "600",
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  tutorialLogo: {
    width: 64,
    height: 64,
    resizeMode: "contain",
    marginBottom: 14,
  },
  tutorialTitle: {
    fontSize: 21,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  tutorialDescription: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    marginBottom: 18,
  },
  tutorialProgress: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    marginBottom: 14,
  },
  tutorialDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginHorizontal: 4,
  },
  tutorialNavigation: {
    width: "100%",
    flexDirection: "row",
  },
  tutorialButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tutorialBackButton: {
    marginRight: 10,
  },
  tutorialButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  tutorialProfileText: {
    fontSize: 14,
    fontWeight: "600",
  },
  modalContentVertical: {
    width: "75%",
    borderRadius: 16,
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
    marginRight: 12,
  },
  mitadCirculo: { width: "50%", height: "100%" },
  circuloLabel: { color: "#cbd5e1", fontSize: 14, fontWeight: "600" },
  cerrarModalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 12,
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
