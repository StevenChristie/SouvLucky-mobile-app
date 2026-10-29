import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GreekKey } from "@/components/brand/Decor";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Form";
import { haptic } from "@/lib/haptics";
import { goBack } from "@/lib/navigation";
import { useSession } from "@/lib/session";
import { acceptTerms, TERMS_VERSION, useTermsAccepted } from "@/lib/terms";
import { colors, radius, space, type } from "@/theme";

const SECTIONS: [title: string, body: string][] = [
  [
    "The SouvLucky Family",
    "The SouvLucky Family is the loyalty programme of SouvLucky Greek Kitchen. By creating an account you agree to these terms. Membership is free.",
  ],
  [
    "Your account",
    "You need a valid email address and a password to join. Each person may have one account. Keep your password private — you are responsible for activity on your account. You must give accurate details, including your date of birth if you choose to add it.",
  ],
  [
    "Collecting stamps",
    "Show your member pass when you pay at a SouvLucky branch and a staff member will scan it to add an evil eye. You can collect one stamp per visit, and no more than one stamp every two hours. Stamps are only added by SouvLucky staff.",
  ],
  [
    "Rewards",
    "• Welcome gift: one free gyro for new members, once per person.\n• Full card: ten evil eyes earn a free gyro; your card then starts again.\n• Birthday treat: if you've added your birthday, you'll receive a free baklava with any purchase, valid for 7 days from your birthday.\n\nRewards are redeemed in store by a staff member scanning your member pass. Rewards have no cash value and can't be exchanged, transferred or sold.",
  ],
  [
    "Fair use",
    "We may remove stamps or rewards, or close an account, if we believe the programme is being misused — for example duplicate accounts or stamps collected without a purchase.",
  ],
  [
    "Changes to the programme",
    "We may change these terms, the rewards or the programme from time to time. We'll let you know in the app, and you'll be asked to agree to important changes.",
  ],
  [
    "Your privacy",
    "We collect your name, email address, optional date of birth and your stamp and reward history to run the programme. We will only send you news, events and offers by email if you opt in, and you can opt out at any time in the app or using the unsubscribe link in any email.\n\nYour information is stored securely and processed in line with the Protection of Personal Information Act (POPIA). You can view and update your details in the app, and delete your account — and the information linked to it — at any time from My account.",
  ],
  [
    "Contact us",
    "Questions about the programme or your information? Speak to us at either branch, or call SouvLucky Parkmore on 081 643 2195.",
  ],
];

export default function TermsScreen() {
  const insets = useSafeAreaInsets();
  const { member } = useSession();
  const alreadyAccepted = useTermsAccepted();
  const [ticked, setTicked] = useState(alreadyAccepted);

  // Signed-in members are just reading; people signing up need to agree.
  const signingUp = !member;

  const agree = () => {
    if (!ticked) {
      haptic.warn();
      return;
    }
    haptic.success();
    acceptTerms();
    goBack("/welcome");
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.xl }]}>
        <GreekKey opacity={0.8} />
        <Text style={[type.title, { marginTop: space.lg }]}>Terms of Use</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>Version {TERMS_VERSION}</Text>

        <View style={{ marginTop: space.xl, gap: space.xl }}>
          {SECTIONS.map(([title, body], i) => (
            <View key={title} style={styles.row}>
              <Text style={styles.num}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={type.label}>{title}</Text>
                {body.split("\n\n").map((para, j) => (
                  <Text key={j} style={[type.body, { marginTop: 4 }]}>
                    {para}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Agreement — pinned to the bottom so it's always within reach. */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
        {signingUp ? (
          <>
            <Checkbox checked={ticked} onChange={setTicked}>
              I have read and agree to the SouvLucky Terms of Use and Privacy terms above.
            </Checkbox>
            <Button label="I agree" icon="checkmark-circle" onPress={agree} disabled={!ticked} style={{ marginTop: space.md }} />
            <Button label="Not now" variant="ghost" onPress={() => goBack("/welcome")} />
          </>
        ) : (
          <Button label="Close" variant="secondary" onPress={() => goBack()} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  content: { padding: space.xl, paddingBottom: space.xxl },
  row: { flexDirection: "row", gap: space.md },
  num: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.skySoft,
    color: colors.aegean,
    textAlign: "center",
    lineHeight: 26,
    fontWeight: "800",
    overflow: "hidden",
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    backgroundColor: colors.parchment,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
});
