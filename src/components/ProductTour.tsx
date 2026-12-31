import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Defs, Mask, Path, Rect } from "react-native-svg";

export interface ProductTourTarget {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ProductTourTema {
  cardBg: string;
  bordeColor: string;
  textoPrincipal: string;
  textoSecundario: string;
  primario: string;
  textoSobrePrimario: string;
  inputBg: string;
}

interface ProductTourProps {
  visible: boolean;
  step: number;
  target: ProductTourTarget | null;
  tema: ProductTourTema;
  onNext: () => void;
  onBack: () => void;
  onFinish: () => void;
  onSkip: () => void;
}

const PASOS = [
  {
    titulo: "Balance actual",
    descripcion:
      "Aquí ves cuánto dinero tienes disponible en total o en la billetera que elijas.",
  },
  {
    titulo: "Billeteras (Todo y + Nueva)",
    descripcion:
      "Por defecto ves Todo. Toca + Nueva para crear espacios con su propio color y mantén presionado un chip para editarlo o eliminarlo.",
  },
  {
    titulo: "Fecha y Buscar",
    descripcion:
      "Filtra tus movimientos por día, tipo, categoría o monto en segundos.",
  },
  {
    titulo: "Perfil (👤)",
    descripcion:
      "Cambia entre Clean Light, Obsidian Pro y Emerald Vault, o repite esta guía cuando quieras.",
  },
  {
    titulo: "Resumen",
    descripcion:
      "Revisa tus gráficos de Velas, Dona y Barras para entender en qué se va tu dinero.",
  },
  {
    titulo: "Ahorros",
    descripcion: "Fija metas en tu chanchito y aporta desde cualquier billetera.",
  },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const darFeedbackSeleccion = () => {
  if (Platform.OS !== "web") {
    void Haptics.selectionAsync();
  }
};

export default function ProductTour({
  visible,
  step,
  target,
  tema,
  onNext,
  onBack,
  onFinish,
  onSkip,
}: ProductTourProps) {
  const [opacidad] = useState(() => new Animated.Value(0));
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [tooltipHeight, setTooltipHeight] = useState(0);
  const paso = PASOS[step] || PASOS[0];
  const tooltipWidth =
    viewport.width > 0 ? Math.min(360, viewport.width - 32) : 320;
  const estimatedTooltipHeight = tooltipHeight || 245;
  const canPlaceBelow =
    !target ||
    target.y + target.height + estimatedTooltipHeight + 20 <= viewport.height;
  const tooltipLeft = target
    ? clamp(
        target.x + target.width / 2 - tooltipWidth / 2,
        16,
        Math.max(16, viewport.width - tooltipWidth - 16),
      )
    : Math.max(16, (viewport.width - tooltipWidth) / 2);
  const tooltipTop = target
    ? clamp(
        canPlaceBelow
          ? target.y + target.height + 16
          : target.y - estimatedTooltipHeight - 16,
        16,
        Math.max(16, viewport.height - estimatedTooltipHeight - 16),
      )
    : Math.max(16, (viewport.height - estimatedTooltipHeight) / 2);
  const spotlight = target
    ? {
        x: clamp(target.x - 8, 0, viewport.width),
        y: clamp(target.y - 8, 0, viewport.height),
        width: clamp(target.width + 16, 0, viewport.width),
        height: clamp(target.height + 16, 0, viewport.height),
      }
    : null;
  const arrowLeft = target
    ? clamp(
        target.x + target.width / 2 - tooltipLeft - 10,
        22,
        tooltipWidth - 22,
      )
    : tooltipWidth / 2 - 10;

  useEffect(() => {
    if (!visible) {
      opacidad.setValue(0);
      return;
    }

    opacidad.setValue(0);
    const animacion = Animated.timing(opacidad, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    });
    animacion.start();
    return () => animacion.stop();
  }, [opacidad, step, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onSkip}
    >
      <View
        style={styles.overlay}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setViewport((current) =>
            current.width === width && current.height === height
              ? current
              : { width, height },
          );
        }}
      >
        <Animated.View
          pointerEvents="box-none"
          style={[StyleSheet.absoluteFill, { opacity: opacidad }]}
        >
          {viewport.width > 0 && viewport.height > 0 && (
            <Svg
              pointerEvents="none"
              width={viewport.width}
              height={viewport.height}
              viewBox={`0 0 ${viewport.width} ${viewport.height}`}
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <Mask
                  id="product-tour-spotlight"
                  x="0"
                  y="0"
                  width={viewport.width}
                  height={viewport.height}
                  maskUnits="userSpaceOnUse"
                  maskType="luminance"
                >
                  <Rect
                    width={viewport.width}
                    height={viewport.height}
                    fill="#FFFFFF"
                  />
                  {spotlight && (
                    <Rect
                      x={spotlight.x}
                      y={spotlight.y}
                      width={Math.min(spotlight.width, viewport.width - spotlight.x)}
                      height={Math.min(
                        spotlight.height,
                        viewport.height - spotlight.y,
                      )}
                      rx={13}
                      fill="#000000"
                    />
                  )}
                </Mask>
              </Defs>
              <Rect
                width={viewport.width}
                height={viewport.height}
                fill="rgba(0,0,0,0.75)"
                mask="url(#product-tour-spotlight)"
              />
              {spotlight && (
                <Rect
                  x={spotlight.x}
                  y={spotlight.y}
                  width={Math.min(
                    spotlight.width,
                    viewport.width - spotlight.x,
                  )}
                  height={Math.min(
                    spotlight.height,
                    viewport.height - spotlight.y,
                  )}
                  rx={13}
                  fill="none"
                  stroke={tema.primario}
                  strokeWidth={2}
                />
              )}
            </Svg>
          )}
          <Animated.View
            onLayout={(event) =>
              setTooltipHeight(event.nativeEvent.layout.height)
            }
            style={[
              styles.tooltip,
              {
                top: tooltipTop,
                left: tooltipLeft,
                width: tooltipWidth,
                backgroundColor: tema.cardBg,
                borderColor: tema.bordeColor,
              },
            ]}
          >
            {target && (
              <Svg
                width={20}
                height={10}
                style={[
                  canPlaceBelow
                    ? styles.arrowUp
                    : styles.arrowDown,
                  { left: arrowLeft },
                ]}
              >
                <Path
                  d={
                    canPlaceBelow
                      ? "M1 10 L10 1 L19 10 Z"
                      : "M1 0 L10 9 L19 0 Z"
                  }
                  fill={tema.cardBg}
                  stroke={tema.bordeColor}
                  strokeWidth={1}
                />
                <Path
                  d={canPlaceBelow ? "M2 10 L18 10" : "M2 0 L18 0"}
                  stroke={tema.cardBg}
                  strokeWidth={2}
                />
              </Svg>
            )}
            <View style={styles.tooltipTopRow}>
              <Text style={[styles.progress, { color: tema.textoSecundario }]}>
                Paso {step + 1} de {PASOS.length}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                onPress={onSkip}
                accessibilityRole="button"
              >
                <Text style={[styles.skip, { color: tema.textoSecundario }]}>
                  Omitir
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.title, { color: tema.textoPrincipal }]}>
              {paso.titulo}
            </Text>
            <Text
              style={[styles.description, { color: tema.textoSecundario }]}
            >
              {paso.descripcion}
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                onPress={onBack}
                disabled={step === 0}
                style={[
                  styles.button,
                  styles.backButton,
                  {
                    backgroundColor: tema.inputBg,
                    borderColor: tema.bordeColor,
                    opacity: step === 0 ? 0.45 : 1,
                  },
                ]}
              >
                <Text style={[styles.buttonText, { color: tema.textoPrincipal }]}>
                  Atrás
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                onPressIn={darFeedbackSeleccion}
                onPress={step === PASOS.length - 1 ? onFinish : onNext}
                style={[
                  styles.button,
                  styles.nextButton,
                  { backgroundColor: tema.primario },
                ]}
              >
                <Text
                  style={[
                    styles.buttonText,
                    { color: tema.textoSobrePrimario },
                  ]}
                >
                  {step === PASOS.length - 1 ? "Finalizar" : "Siguiente"}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "transparent",
  },
  tooltip: {
    position: "absolute",
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    elevation: 12,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
  },
  arrowUp: {
    position: "absolute",
    top: -9,
  },
  arrowDown: {
    position: "absolute",
    bottom: -9,
  },
  tooltipTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  progress: {
    fontSize: 12,
    fontWeight: "600",
  },
  skip: {
    fontSize: 13,
    fontWeight: "600",
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  title: {
    fontSize: 19,
    fontWeight: "700",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },
  actions: {
    flexDirection: "row",
  },
  button: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  backButton: {
    flex: 0.8,
    marginRight: 10,
  },
  nextButton: {
    flex: 1.2,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
