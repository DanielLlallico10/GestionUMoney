import * as Haptics from "expo-haptics";
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export type AlertaTemadaTipo = "info" | "exito" | "error" | "advertencia";
export type AlertaTemadaEstiloBoton = "default" | "cancel" | "destructive";

export interface AlertaTemadaBoton {
  texto: string;
  estilo?: AlertaTemadaEstiloBoton;
  onPress?: () => void;
}

interface TemaAlerta {
  cardBg: string;
  inputBg: string;
  bordeColor: string;
  textoPrincipal: string;
  textoSecundario: string;
  primario: string;
  botonCancelarBg: string;
  textoSobrePrimario: string;
}

interface PropsAlertaTemada {
  visible: boolean;
  titulo: string;
  mensaje: string;
  tipo?: AlertaTemadaTipo;
  botones: AlertaTemadaBoton[];
  tema: TemaAlerta;
  onCerrar: () => void;
}

export default function AlertaTemada({
  visible,
  titulo,
  mensaje,
  tipo = "info",
  botones,
  tema,
  onCerrar,
}: PropsAlertaTemada) {
  const colorAcento =
    tipo === "exito"
      ? "#10B981"
      : tipo === "error"
        ? "#EF4444"
        : tema.primario;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCerrar}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: tema.cardBg,
              borderColor: tema.bordeColor,
              borderTopColor: colorAcento,
            },
          ]}
        >
          <Text style={[styles.titulo, { color: tema.textoPrincipal }]}>
            {titulo}
          </Text>
          {mensaje ? (
            <Text style={[styles.mensaje, { color: tema.textoSecundario }]}>
              {mensaje}
            </Text>
          ) : null}
          <View style={styles.botones}>
            {botones.map((boton, index) => {
              const esCancelar = boton.estilo === "cancel";
              const esDestructivo = boton.estilo === "destructive";
              return (
                <TouchableOpacity
                  key={`${boton.texto}-${index}`}
                  activeOpacity={0.75}
                  style={[
                    styles.boton,
                    {
                      backgroundColor: esCancelar
                        ? tema.botonCancelarBg
                        : esDestructivo
                          ? "#EF4444"
                          : tema.primario,
                      borderColor: esCancelar
                        ? tema.botonCancelarBg
                        : esDestructivo
                          ? "#EF4444"
                          : tema.primario,
                    },
                    esCancelar && styles.botonCancelar,
                  ]}
                  onPress={() => {
                    if (Platform.OS !== "web") {
                      void Haptics.selectionAsync();
                    }
                    onCerrar();
                    boton.onPress?.();
                  }}
                >
                  <Text
                    style={[
                      styles.textoBoton,
                      {
                        color: esCancelar
                          ? "#FFFFFF"
                          : tema.textoSobrePrimario,
                      },
                    ]}
                  >
                    {boton.texto}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 3,
  },
  titulo: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
  },
  mensaje: {
    fontSize: 14,
    lineHeight: 21,
  },
  botones: {
    marginTop: 20,
    gap: 10,
  },
  boton: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  botonCancelar: {
    borderWidth: 1,
  },
  textoBoton: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
});
