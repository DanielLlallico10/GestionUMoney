import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../supabase";

interface TemaLogin {
  fondoApp: string;
  cardBg: string;
  inputBg: string;
  bordeColor: string;
  textoPrincipal: string;
  textoSecundario: string;
  primario: string;
  textoSobrePrimario: string;
}

interface PropsLogin {
  onLoginSuccess: () => void;
  tema: TemaLogin;
  esTemaClaro: boolean;
}

const darFeedbackSeleccion = () => {
  if (Platform.OS !== "web") {
    void Haptics.selectionAsync();
  }
};

export default function LoginScreen({
  onLoginSuccess,
  tema,
  esTemaClaro,
}: PropsLogin) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [esRegistro, setEsRegistro] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [campoEnfocado, setCampoEnfocado] = useState<
    "email" | "password" | null
  >(null);
  const [opacidadEntrada] = useState(() => new Animated.Value(0));
  const [desplazamientoEntrada] = useState(() => new Animated.Value(16));
  const [escalaLogo] = useState(() => new Animated.Value(0.9));

  useEffect(() => {
    opacidadEntrada.setValue(0);
    desplazamientoEntrada.setValue(16);
    escalaLogo.setValue(0.9);

    const animacion = Animated.parallel([
      Animated.timing(opacidadEntrada, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(desplazamientoEntrada, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(escalaLogo, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    animacion.start(({ finished }) => {
      if (!finished) {
        opacidadEntrada.setValue(1);
        desplazamientoEntrada.setValue(0);
        escalaLogo.setValue(1);
      }
    });

    return () => {
      animacion.stop();
      opacidadEntrada.setValue(1);
      desplazamientoEntrada.setValue(0);
      escalaLogo.setValue(1);
    };
  }, [desplazamientoEntrada, escalaLogo, opacidadEntrada]);

  const manejarAutenticacion = async () => {
    if (!email || !password) {
      Alert.alert(
        "Campos incompletos",
        "Por favor ingresa tu correo y contraseña.",
      );
      return;
    }

    setCargando(true);

    if (esRegistro) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        Alert.alert("Error al registrarse", error.message);
      } else {
        Alert.alert(
          "¡Cuenta creada!",
          "Te hemos registrado con éxito. Ya puedes iniciar sesión.",
        );
        setEsRegistro(false);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        Alert.alert("Error al ingresar", error.message);
      } else {
        onLoginSuccess();
      }
    }

    setCargando(false);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: tema.fondoApp }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: tema.cardBg,
              borderColor: tema.bordeColor,
            },
            {
              opacity: opacidadEntrada,
              transform: [{ translateY: desplazamientoEntrada }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.contenedorLogo,
              {
                backgroundColor: tema.inputBg,
                borderColor: tema.bordeColor,
                transform: [{ scale: escalaLogo }],
              },
            ]}
          >
            <Image
              source={
                esTemaClaro
                  ? require("../app/Assets/icon-black.png")
                  : require("../app/Assets/icon-white.png")
              }
              style={styles.logo}
            />
          </Animated.View>

          <Text style={[styles.titulo, { color: tema.textoPrincipal }]}>
            UMoney
          </Text>
          <Text style={[styles.subtitulo, { color: tema.textoSecundario }]}>
            {esRegistro
              ? "Tu dinero organizado en un solo lugar"
              : "Bienvenido de vuelta"}
          </Text>

          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: tema.inputBg,
                borderColor:
                  campoEnfocado === "email" ? tema.primario : tema.bordeColor,
                color: tema.textoPrincipal,
              },
            ]}
            placeholder="Correo electrónico"
            placeholderTextColor={tema.textoSecundario}
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            onFocus={() => setCampoEnfocado("email")}
            onBlur={() => setCampoEnfocado(null)}
          />

          <View
            style={[
              styles.passwordInputContainer,
              {
                backgroundColor: tema.inputBg,
                borderColor:
                  campoEnfocado === "password"
                    ? tema.primario
                    : tema.bordeColor,
              },
            ]}
          >
            <TextInput
              style={[styles.passwordInput, { color: tema.textoPrincipal }]}
              placeholder="Contraseña"
              placeholderTextColor={tema.textoSecundario}
              secureTextEntry={!mostrarContrasena}
              value={password}
              onChangeText={setPassword}
              onFocus={() => setCampoEnfocado("password")}
              onBlur={() => setCampoEnfocado(null)}
            />
            <TouchableOpacity
              activeOpacity={0.75}
              onPressIn={darFeedbackSeleccion}
              accessibilityRole="button"
              accessibilityLabel={
                mostrarContrasena
                  ? "Ocultar contraseña"
                  : "Mostrar contraseña"
              }
              onPress={() => setMostrarContrasena((visible) => !visible)}
              style={styles.togglePassword}
            >
              <Text style={[styles.togglePasswordText, { color: tema.primario }]}>
                {mostrarContrasena ? "Ocultar" : "Mostrar"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            onPressIn={darFeedbackSeleccion}
            style={[
              styles.botonPrincipal,
              {
                backgroundColor: tema.primario,
                opacity: cargando ? 0.7 : 1,
              },
            ]}
            onPress={manejarAutenticacion}
            disabled={cargando}
          >
            <Text
              style={[
                styles.textoBoton,
                { color: tema.textoSobrePrimario },
              ]}
            >
              {cargando
                ? "Cargando..."
                : esRegistro
                  ? "Registrarse"
                  : "Iniciar Sesión"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPressIn={darFeedbackSeleccion}
            onPress={() => setEsRegistro((registro) => !registro)}
            style={styles.toggleBtn}
          >
            <Text style={[styles.toggleTexto, { color: tema.textoSecundario }]}>
              {esRegistro ? "¿Ya tienes cuenta? " : "¿No tienes cuenta? "}
              <Text style={{ color: tema.primario, fontWeight: "600" }}>
                {esRegistro ? "Inicia sesión" : "Regístrate gratis"}
              </Text>
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contenido: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    paddingVertical: 32,
  },
  card: {
    width: "100%",
    maxWidth: 460,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
  },
  contenedorLogo: {
    width: 96,
    height: 96,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 16,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 18,
    resizeMode: "contain",
  },
  titulo: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 0.4,
    marginBottom: 5,
  },
  subtitulo: {
    fontSize: 14,
    marginBottom: 24,
    textAlign: "center",
  },
  input: {
    width: "100%",
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
    marginBottom: 12,
    borderWidth: 1,
  },
  passwordInputContainer: {
    width: "100%",
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
  },
  togglePassword: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  togglePasswordText: {
    fontSize: 13,
    fontWeight: "600",
  },
  botonPrincipal: {
    width: "100%",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  textoBoton: {
    fontWeight: "700",
    fontSize: 15,
  },
  toggleBtn: {
    marginTop: 20,
    paddingVertical: 6,
  },
  toggleTexto: {
    fontSize: 13,
    textAlign: "center",
  },
});
