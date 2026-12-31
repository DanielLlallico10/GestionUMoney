import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Rect,
  Stop,
} from "react-native-svg";

interface Hsv {
  hue: number;
  saturation: number;
  value: number;
}

interface WalletColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  textoPrincipal: string;
  textoSecundario: string;
  bordeColor: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const darFeedbackSeleccion = () => {
  if (Platform.OS !== "web") {
    void Haptics.selectionAsync();
  }
};

const hexToHsv = (hex: string): Hsv => {
  const cleanHex = hex.replace("#", "");
  const expandedHex =
    cleanHex.length === 3
      ? cleanHex
          .split("")
          .map((digit) => `${digit}${digit}`)
          .join("")
      : cleanHex;

  if (!/^[\da-fA-F]{6}$/.test(expandedHex)) {
    return { hue: 220, saturation: 0.68, value: 0.9 };
  }

  const red = parseInt(expandedHex.slice(0, 2), 16) / 255;
  const green = parseInt(expandedHex.slice(2, 4), 16) / 255;
  const blue = parseInt(expandedHex.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  let hue = 0;
  if (delta !== 0) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }

  return {
    hue: hue < 0 ? hue + 360 : hue,
    saturation: max === 0 ? 0 : delta / max,
    value: max,
  };
};

const hsvToHex = ({ hue, saturation, value }: Hsv) => {
  const chroma = value * saturation;
  const hueSection = hue / 60;
  const secondary = chroma * (1 - Math.abs((hueSection % 2) - 1));
  const offset = value - chroma;
  let red = 0;
  let green = 0;
  let blue = 0;

  if (hueSection < 1) [red, green] = [chroma, secondary];
  else if (hueSection < 2) [red, green] = [secondary, chroma];
  else if (hueSection < 3) [green, blue] = [chroma, secondary];
  else if (hueSection < 4) [green, blue] = [secondary, chroma];
  else if (hueSection < 5) [red, blue] = [secondary, chroma];
  else [red, blue] = [chroma, secondary];

  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + offset) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
};

export default function WalletColorPicker({
  color,
  onChange,
  textoPrincipal,
  textoSecundario,
  bordeColor,
}: WalletColorPickerProps) {
  const initialHsv = hexToHsv(color);
  const hsvRef = useRef(initialHsv);
  const onChangeRef = useRef(onChange);
  const [previewColor, setPreviewColor] = useState(() =>
    hsvToHex(initialHsv),
  );
  const [panelSize, setPanelSize] = useState({ width: 0, height: 0 });
  const [sliderHeight, setSliderHeight] = useState(0);
  const panelSizeRef = useRef({ width: 0, height: 0 });
  const sliderHeightRef = useRef(0);
  const lastPreviewUpdateRef = useRef(0);
  const [spectrumMarker] = useState(() => new Animated.ValueXY());
  const [brightnessMarker] = useState(() => new Animated.Value(0));

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const publishColor = useCallback((nextHsv: Hsv, force = false) => {
    const now = Date.now();
    if (!force && now - lastPreviewUpdateRef.current < 90) return;

    const nextColor = hsvToHex(nextHsv);
    lastPreviewUpdateRef.current = now;
    setPreviewColor(nextColor);
    onChangeRef.current(nextColor);
  }, []);

  const updateSpectrum = useCallback(
    (x: number, y: number, force = false) => {
      const { width, height } = panelSizeRef.current;
      if (width <= 0 || height <= 0) return;

      const nextHsv = {
        hue: (clamp(x, 0, width) / width) * 360,
        saturation: 1 - clamp(y, 0, height) / height,
        value: hsvRef.current.value,
      };
      hsvRef.current = nextHsv;
      spectrumMarker.setValue({
        x: clamp((nextHsv.hue / 360) * width, 10, width - 10),
        y: clamp((1 - nextHsv.saturation) * height, 10, height - 10),
      });
      publishColor(nextHsv, force);
    },
    [publishColor, spectrumMarker],
  );

  const updateBrightness = useCallback(
    (y: number, force = false) => {
      const height = sliderHeightRef.current;
      if (height <= 0) return;

      const nextHsv = {
        ...hsvRef.current,
        value: 1 - clamp(y, 0, height) / height,
      };
      hsvRef.current = nextHsv;
      brightnessMarker.setValue(clamp(y, 0, height));
      publishColor(nextHsv, force);
    },
    [brightnessMarker, publishColor],
  );

  const previewHsv = hexToHsv(previewColor);
  const brightestColor = hsvToHex({
    hue: previewHsv.hue,
    saturation: previewHsv.saturation,
    value: 1,
  });

  return (
    <View style={styles.container}>
      <View style={styles.pickerRow}>
        <View
          style={[styles.spectrum, { borderColor: bordeColor }]}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            panelSizeRef.current = { width, height };
            setPanelSize((current) =>
              current.width === width && current.height === height
                ? current
                : { width, height },
            );
            spectrumMarker.setValue({
              x: clamp(
                (hsvRef.current.hue / 360) * width,
                10,
                width - 10,
              ),
              y: clamp(
                (1 - hsvRef.current.saturation) * height,
                10,
                height - 10,
              ),
            });
          }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            darFeedbackSeleccion();
            updateSpectrum(
              event.nativeEvent.locationX,
              event.nativeEvent.locationY,
              true,
            );
          }}
          onResponderMove={(event) =>
            updateSpectrum(
              event.nativeEvent.locationX,
              event.nativeEvent.locationY,
            )
          }
          onResponderRelease={(event) =>
            updateSpectrum(
              event.nativeEvent.locationX,
              event.nativeEvent.locationY,
              true,
            )
          }
          onResponderTerminate={(event) =>
            updateSpectrum(
              event.nativeEvent.locationX,
              event.nativeEvent.locationY,
              true,
            )
          }
        >
          {panelSize.width > 0 && panelSize.height > 0 && (
            <Svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${panelSize.width} ${panelSize.height}`}
            >
              <Defs>
                <LinearGradient
                  id="wallet-color-hues"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <Stop offset="0%" stopColor="#FF0000" />
                  <Stop offset="17%" stopColor="#FFFF00" />
                  <Stop offset="33%" stopColor="#00FF00" />
                  <Stop offset="50%" stopColor="#00FFFF" />
                  <Stop offset="67%" stopColor="#0000FF" />
                  <Stop offset="83%" stopColor="#FF00FF" />
                  <Stop offset="100%" stopColor="#FF0000" />
                </LinearGradient>
                <LinearGradient
                  id="wallet-color-saturation"
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0} />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect
                width={panelSize.width}
                height={panelSize.height}
                fill="url(#wallet-color-hues)"
              />
              <Rect
                width={panelSize.width}
                height={panelSize.height}
                fill="url(#wallet-color-saturation)"
              />
            </Svg>
          )}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.spectrumMarker,
              {
                transform: [
                  { translateX: spectrumMarker.x },
                  { translateY: spectrumMarker.y },
                ],
              },
            ]}
          >
            <View style={styles.spectrumMarkerInner} />
          </Animated.View>
        </View>
        <View
          style={[styles.brightness, { borderColor: bordeColor }]}
          onLayout={(event) => {
            const height = event.nativeEvent.layout.height;
            sliderHeightRef.current = height;
            setSliderHeight((current) => (current === height ? current : height));
            brightnessMarker.setValue(
              (1 - hsvRef.current.value) * height,
            );
          }}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderGrant={(event) => {
            darFeedbackSeleccion();
            updateBrightness(event.nativeEvent.locationY, true);
          }}
          onResponderMove={(event) =>
            updateBrightness(event.nativeEvent.locationY)
          }
          onResponderRelease={(event) =>
            updateBrightness(event.nativeEvent.locationY, true)
          }
          onResponderTerminate={(event) =>
            updateBrightness(event.nativeEvent.locationY, true)
          }
        >
          {sliderHeight > 0 && (
            <Svg
              width="100%"
              height="100%"
              viewBox={`0 0 24 ${sliderHeight}`}
            >
              <Defs>
                <LinearGradient
                  id="wallet-color-brightness"
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <Stop offset="0%" stopColor={brightestColor} />
                  <Stop offset="100%" stopColor="#000000" />
                </LinearGradient>
              </Defs>
              <Rect
                width={24}
                height={sliderHeight}
                fill="url(#wallet-color-brightness)"
              />
            </Svg>
          )}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.brightnessMarker,
              { transform: [{ translateY: brightnessMarker }] },
            ]}
          />
        </View>
      </View>
      <View style={styles.previewRow}>
        <View
          style={[
            styles.previewSwatch,
            { backgroundColor: previewColor, borderColor: bordeColor },
          ]}
        />
        <Text style={[styles.previewLabel, { color: textoSecundario }]}>
          Color seleccionado
        </Text>
        <Text style={[styles.previewHex, { color: textoPrincipal }]}>
          {previewColor}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginBottom: 12,
  },
  pickerRow: {
    width: "100%",
    flexDirection: "row",
    height: 164,
  },
  spectrum: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  spectrumMarker: {
    position: "absolute",
    left: -10,
    top: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  spectrumMarkerInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  brightness: {
    width: 26,
    marginLeft: 10,
    borderWidth: 1,
    borderRadius: 999,
    overflow: "hidden",
  },
  brightnessMarker: {
    position: "absolute",
    top: -1,
    left: 1,
    right: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  previewSwatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 9,
  },
  previewLabel: {
    flex: 1,
    fontSize: 13,
  },
  previewHex: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
});
