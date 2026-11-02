import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { UberEatsButton } from "@/components/OrderOnline";
import { Button } from "@/components/ui/Button";
import { BRANCHES } from "@/data/locations";
import { formatEventDate, postImage } from "@/data/posts";
import { goBack } from "@/lib/navigation";
import { usePost } from "@/lib/news";
import { colors, radius, space, type } from "@/theme";

export default function NewsPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { post, loading } = usePost(id);
  const { height } = useWindowDimensions();

  if (!post && loading) {
    return (
      <View style={styles.missing}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.missing}>
        <Text style={type.heading}>Post not found</Text>
        <Button label="Back" variant="secondary" onPress={() => goBack()} style={{ marginTop: space.lg }} />
      </View>
    );
  }

  const branch = BRANCHES.find((b) => b.id === post.branchId);

  return (
    // The sheet is as tall as its content (see the root layout); the cap lets long posts scroll.
    <ScrollView style={Platform.OS === "web" ? undefined : { maxHeight: height * 0.9 }} contentContainerStyle={{ paddingBottom: space.xxl }}>
      <Image source={postImage(post.image)} style={styles.hero} contentFit="cover" transition={250} />

      <Animated.View entering={FadeInDown.duration(400)} style={styles.content}>
        <View style={styles.metaRow}>
          {post.eventDate && (
            <View style={styles.pill}>
              <Ionicons name="calendar" size={13} color={colors.accent} />
              <Text style={styles.pillText}>{formatEventDate(post.eventDate)}</Text>
            </View>
          )}
          {branch && (
            <View style={styles.pill}>
              <Ionicons name="location" size={13} color={colors.accent} />
              <Text style={styles.pillText}>{branch.short}</Text>
            </View>
          )}
        </View>

        <Text style={[type.title, { marginTop: space.md }]}>{post.title}</Text>
        {post.body.split(/\n\s*\n/).map((para, i) => (
          <Text key={i} style={[type.body, { marginTop: space.md, fontSize: 16, lineHeight: 24 }]}>
            {para.trim()}
          </Text>
        ))}

        {branch && (
          <View style={{ marginTop: space.xl, gap: space.sm }}>
            <Button label={`Visit ${branch.short}`} icon="navigate" onPress={() => router.navigate("/locations")} />
            {branch.uberEatsUrl && <UberEatsButton branch={branch} />}
          </View>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // A minimum height so the content-sized sheet doesn't collapse while the post loads.
  missing: { flex: 1, minHeight: 300, alignItems: "center", justifyContent: "center", padding: space.xl },
  hero: { width: "100%", height: 240, backgroundColor: colors.skySoft },
  content: { padding: space.xl },
  metaRow: { flexDirection: "row", gap: space.sm, flexWrap: "wrap" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.skySoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  pillText: { color: colors.accent, fontWeight: "700", fontSize: 13 },
});
