import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { PressableScale } from "@/components/ui/PressableScale";
import { BRANCHES } from "@/data/locations";
import { formatEventDate, postImage, type Post } from "@/data/posts";
import { colors, fonts, radius, space, type } from "@/theme";

export function NewsCard({ post, width }: { post: Post; width: number }) {
  const branch = BRANCHES.find((b) => b.id === post.branchId);
  return (
    <PressableScale
      style={[styles.card, { width }]}
      onPress={() => router.push({ pathname: "/news/[id]", params: { id: post.id } })}
      accessibilityLabel={post.title}
    >
      <View style={styles.imageWrap}>
        <Image source={postImage(post.image)} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
        <LinearGradient colors={["rgba(29,42,87,0)", "rgba(29,42,87,0.75)"]} locations={[0.4, 1]} style={StyleSheet.absoluteFill} />
        {post.eventDate && (
          <View style={styles.datePill}>
            <Ionicons name="calendar-outline" size={12} color={colors.ink} />
            <Text style={styles.dateText}>{formatEventDate(post.eventDate)}</Text>
          </View>
        )}
        {branch && <Text style={styles.branch}>{branch.short}</Text>}
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {post.title}
        </Text>
        <Text style={styles.summary} numberOfLines={2}>
          {post.summary}
        </Text>
      </View>
    </PressableScale>
  );
}

/** A news card's outline while the feed loads: same size and shape, gently breathing. */
export function NewsCardSkeleton({ width }: { width: number }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(pulse);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <View style={[styles.card, styles.skeletonCard, { width }]} accessibilityLabel="Loading news">
      <Animated.View style={style}>
        <View style={[styles.imageWrap, styles.skeletonBlock]} />
        <View style={[styles.body, { gap: space.sm }]}>
          <View style={[styles.skeletonBar, { width: "70%", height: 18 }]} />
          <View style={[styles.skeletonBar, { width: "92%" }]} />
          <View style={[styles.skeletonBar, { width: "55%" }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, backgroundColor: colors.paper, overflow: "hidden" },
  skeletonCard: { backgroundColor: colors.surface },
  imageWrap: { height: 150, backgroundColor: colors.skySoft },
  datePill: {
    position: "absolute",
    top: space.md,
    left: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(16,26,56,0.85)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  dateText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  branch: { ...type.eyebrow, position: "absolute", left: space.md, bottom: space.md, color: colors.white },
  body: { padding: space.lg },
  title: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: colors.navy },
  summary: { fontSize: 13, lineHeight: 18, color: colors.paperMuted, marginTop: 4 },
  skeletonBlock: { backgroundColor: colors.surfaceHigh },
  skeletonBar: { height: 12, borderRadius: 6, backgroundColor: colors.surfaceHigh },
});
