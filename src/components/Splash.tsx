import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const SPLASH_VIDEO = require("@assets/video/splash.mp4");

/** The video's paper colour. The native splash (app.json, expo-splash-screen) uses the same, so the hand-over is seamless. */
const PAPER = "#F2ECE0";

/**
 * If the video hasn't started by now, it failed or is far too slow to load: go straight into the app.
 * Counted from launch, so it only ever trims waiting time, never the animation itself.
 */
const START_TIMEOUT_MS = 6000;
/** Once playing, the most it gets to finish, in case `playToEnd` never fires. Generous: buffering (Expo Go streams it over Wi-Fi) can stretch the 3 s. */
const PLAY_GUARD_MS = 10000;
/** Rest on the last frame, the finished logo and tagline, before fading into the app. */
const HOLD_MS = 800;
/** If the first frame hasn't drawn by now, drop the native splash anyway (it's the same paper colour). */
const NATIVE_SPLASH_FALLBACK_MS = 1500;
/** Set once the intro has played on this phone. */
const INTRO_SEEN_KEY = "@souvlucky/intro-seen";

type Props = {
  /** Fonts and saved session are loaded — the app underneath can be revealed. */
  appReady: boolean;
  onFinish: () => void;
};

/**
 * The launch video (logo, tagline and waves on paper), muted, then faded into the app. It plays in full the
 * first time the app is opened; after that it only covers loading. Tap to skip.
 */
export function Splash({ appReady, onFinish }: Props) {
  const [videoDone, setVideoDone] = useState(false);
  const nativeHidden = useRef(false);
  const leaving = useRef(false);

  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  const player = useVideoPlayer(SPLASH_VIDEO, (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });

  const hideNativeSplash = useCallback(() => {
    if (nativeHidden.current) return;
    nativeHidden.current = true;
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    const finish = () => setVideoDone(true);
    let started = false;
    let guard: ReturnType<typeof setTimeout> | undefined;
    let hold: ReturnType<typeof setTimeout> | undefined;

    const playing = player.addListener("playingChange", ({ isPlaying }) => {
      if (!isPlaying || started) return;
      started = true;
      guard = setTimeout(finish, PLAY_GUARD_MS);
    });
    const ended = player.addListener("playToEnd", () => {
      clearTimeout(guard);
      hold = setTimeout(finish, HOLD_MS);
    });
    const status = player.addListener("statusChange", ({ status }) => {
      // Some platforms (notably web) ignore the play() issued before the view mounts.
      if (status === "readyToPlay" && !player.playing && player.currentTime === 0) player.play();
      if (status === "error") {
        hideNativeSplash();
        finish();
      }
    });
    const fallback = setTimeout(hideNativeSplash, NATIVE_SPLASH_FALLBACK_MS);
    const startTimeout = setTimeout(() => !started && finish(), START_TIMEOUT_MS);
    return () => {
      playing.remove();
      ended.remove();
      status.remove();
      clearTimeout(fallback);
      clearTimeout(startTimeout);
      clearTimeout(guard);
      clearTimeout(hold);
    };
  }, [player, hideNativeSplash]);

  useEffect(() => {
    AsyncStorage.getItem(INTRO_SEEN_KEY)
      .then((seen) => (seen ? setVideoDone(true) : AsyncStorage.setItem(INTRO_SEEN_KEY, "1")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!videoDone || !appReady || leaving.current) return;
    leaving.current = true;
    hideNativeSplash();
    scale.set(withTiming(1.06, { duration: 520, easing: Easing.out(Easing.cubic) }));
    opacity.set(
      withTiming(0, { duration: 520, easing: Easing.out(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(onFinish);
      }),
    );
  }, [videoDone, appReady, hideNativeSplash, onFinish, opacity, scale]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, fade]} pointerEvents={videoDone ? "none" : "auto"}>
      {/* Dark status bar text on the light paper, until the app takes over. */}
      <StatusBar style="dark" />
      <Pressable style={StyleSheet.absoluteFill} onPress={() => setVideoDone(true)} accessibilityLabel="Skip intro">
        <VideoView
          player={player}
          style={styles.video}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
          onFirstFrameRender={hideNativeSplash}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: PAPER, zIndex: 100 },
  // Explicit size as well: on web this is a <video>, which keeps its native 2160 px unless told otherwise.
  video: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
});
