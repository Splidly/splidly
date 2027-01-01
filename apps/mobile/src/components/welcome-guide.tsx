import { Stack, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo, BackHandler, Pressable, ScrollView, StyleSheet, Text,
  useColorScheme, View,
} from "react-native";
import { expenseGuideSteps, type ExpenseGuideStep } from "../lib/expense-guide";
import { useNavigationPressGuard } from "../lib/use-navigation-press-guard";
import PagerView, { type PagerViewRef } from "./guide-pager";
import { toolbarIcons } from "../lib/toolbar-icons";
import { GuideNativeText as GuideText } from "./guide-native-text";
import { AppIcon } from "./app-icon";
import { GuidePageControl } from "./guide-page-control";
import { GuideScreenshot } from "./guide-screenshot";
import { GuideSplitIllustration } from "./guide-split-illustration";
import { ErrorState, Screen } from "./ui";

const lightPalette = {
  background: "#FFFFFF", text: "#20202A", muted: "#777583", accent: "#6258D5",
  onAccent: "#FFFFFF", dot: "#DEDCE9", caption: "#FFFFFF",
  captionText: "#4E4789", visuals: ["#EEECFF", "#E8F3F6", "#F0EDFC"],
  splitAccent: "#167875", splitSurfaces: ["#EEECFF", "#E4F3F0"] satisfies [string, string],
};
const darkPalette: typeof lightPalette = {
  background: "#18181E", text: "#F5F4FA", muted: "#B2AEBD", accent: "#AAA1FF",
  onAccent: "#211B43", dot: "#494454", caption: "#302A43",
  captionText: "#E0DBFF", visuals: ["#28233E", "#1C343B", "#30263F"],
  splitAccent: "#6CCFC3", splitSurfaces: ["#3E335B", "#233D3D"],
};

const slideSideInset = 6;

function GuideSlide({ slide, index, width, palette }: {
  slide: ExpenseGuideStep; index: number; width: number; palette: typeof lightPalette;
}) {
  const isAndroid = process.env.EXPO_OS === "android";
  const screenshot = isAndroid ? slide.androidScreenshot
    : process.env.EXPO_OS === "ios" && slide.image !== undefined ? slide : undefined;
  // The pager sits between the native header and the footer, outside their insets.
  return (
    <ScrollView
      style={styles.slideScroll}
      contentInsetAdjustmentBehavior="never"
      nestedScrollEnabled
      directionalLockEnabled
      alwaysBounceVertical={false}
      bounces
      overScrollMode="auto"
      showsVerticalScrollIndicator
      testID="guide-slide-scroll"
    >
      <View testID="guide-slide-visual" style={[styles.visual, { backgroundColor: palette.visuals[index % palette.visuals.length] }]}>
        <View style={[styles.number, { backgroundColor: palette.caption }]}>
          <GuideText compact style={[styles.numberText, { color: palette.captionText }]}>{index + 1}</GuideText>
        </View>
        {screenshot ? (
          <View style={[styles.imageFrame, { width: Math.max(0, Math.min(width - 48, 230 * screenshot.crop.width / screenshot.crop.height)) }]}>
            <GuideScreenshot step={{ ...screenshot, title: slide.title }} />
          </View>
        ) : slide.example ? (
          <View style={styles.illustrationFrame}>
            <View style={[styles.exampleCard, { backgroundColor: palette.caption }]}>
              <GuideText style={[styles.exampleLabel, { color: palette.muted }]}>Example</GuideText>
              {slide.example.map(([label, value]) => (
                <View key={label} style={[styles.exampleRow, { backgroundColor: palette.visuals[index % palette.visuals.length] }]}>
                  <GuideText compact style={[styles.exampleText, { color: palette.text }]}>{label}</GuideText>
                  {value ? <GuideText compact style={[styles.exampleText, { color: palette.captionText }]}>{value}</GuideText> : null}
                </View>
              ))}
            </View>
          </View>
        ) : slide.splitIllustration ? (
          <View style={styles.illustrationFrame}>
            <GuideSplitIllustration mode={slide.splitIllustration} palette={palette} />
          </View>
        ) : slide.image !== undefined ? (
          <View style={styles.illustrationFrame}>
            <GuideText style={[styles.illustration, { color: palette.captionText }]}>{slide.illustration}</GuideText>
          </View>
        ) : null}
        <View style={[styles.caption, { backgroundColor: palette.caption }]}>
          <GuideText compact style={[styles.captionText, { color: palette.captionText }]}>{isAndroid ? slide.androidCaption ?? slide.caption : slide.caption}</GuideText>
        </View>
      </View>
      <View testID="guide-slide-copy" style={styles.copy}>
        <GuideText accessibilityRole="header" style={[styles.title, { color: palette.text }]}>{slide.title}</GuideText>
        <GuideText style={[styles.body, { color: palette.muted }]}>{isAndroid ? slide.androidInstruction ?? slide.instruction : slide.instruction}</GuideText>
      </View>
    </ScrollView>
  );
}

export function WelcomeGuide({ onComplete, replay = false, steps = expenseGuideSteps, introduction = false }: {
  onComplete: () => Promise<void>; replay?: boolean; steps?: readonly ExpenseGuideStep[]; introduction?: boolean;
}) {
  const palette = useColorScheme() === "dark" ? darkPalette : lightPalette;
  const pager = useRef<PagerViewRef | null>(null);
  const [{ width, height }, setViewport] = useState({ width: 0, height: 0 });
  const previousWidth = useRef(0);
  const [step, setStep] = useState(0);
  const stepRef = useRef(0);
  const completing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [reduceMotion, setReduceMotion] = useState(false);
  const acceptNavigationPress = useNavigationPressGuard(400);
  const lastStep = step === steps.length - 1;

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => { if (active) setReduceMotion(enabled); });
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => { active = false; listener.remove(); };
  }, []);

  // Keep the horizontal page aligned when the guide changes width.
  useEffect(() => {
    if (previousWidth.current && previousWidth.current !== width) {
      pager.current?.setPageWithoutAnimation(stepRef.current);
    }
    previousWidth.current = width;
  }, [width]);

  function selectStep(index: number) {
    stepRef.current = index;
    setStep(index);
    setError(undefined);
  }

  function goTo(index: number, fromPageControl = false) {
    if (completing.current || (!fromPageControl && !acceptNavigationPress())) return;
    const next = Math.max(0, Math.min(steps.length - 1, index));
    if (next === stepRef.current) return;
    selectStep(next);
    if (reduceMotion || fromPageControl) pager.current?.setPageWithoutAnimation(next);
    else pager.current?.setPage(next);
  }

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${step + 1} of ${steps.length}. ${steps[step]!.title}`);
  }, [step, steps]);

  const finish = useCallback(async () => {
    if (completing.current) return;
    completing.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await onComplete();
    } catch {
      completing.current = false;
      setBusy(false);
      setError("Could not close the guide. Please try again.");
    }
  }, [onComplete]);

  useFocusEffect(useCallback(() => {
    if (process.env.EXPO_OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (completing.current) return true;
      if (step === 0) {
        if (introduction) void finish();
        return introduction;
      }
      stepRef.current = step - 1;
      setStep(step - 1);
      setError(undefined);
      pager.current?.setPageWithoutAnimation(step - 1);
      return true;
    });
    return () => subscription.remove();
  }, [step, width, introduction, finish]));


  function renderBrand() {
    return (
      <View style={styles.brand}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AppIcon size={25} />
        </View>
        <GuideText compact accessibilityRole="header" style={[styles.brandText, { color: palette.text }]}>Splidly</GuideText>
      </View>
    );
  }

  const navigation = (
    <View style={styles.navigation}>
      <View style={styles.progress}>
        <GuidePageControl
          page={step}
          count={steps.length}
          activeColor={palette.accent}
          inactiveColor={palette.dot}
          disabled={busy}
          onChange={(page) => goTo(page, true)}
        />
        <GuideText compact testID="guide-progress" accessibilityLiveRegion="polite" accessibilityLabel={`Page ${step + 1} of ${steps.length}`}
          style={[styles.position, { color: palette.muted }]}>{`${step + 1} / ${steps.length}`}</GuideText>
      </View>
      <Pressable testID="guide-continue" accessibilityRole="button" disabled={busy}
        onPress={() => { if (lastStep) void finish(); else goTo(step + 1); }}
        style={({ pressed }) => [styles.next, { backgroundColor: palette.accent, opacity: pressed || busy ? 0.65 : 1 }]}>
        <Text selectable={false} style={[styles.nextText, { color: palette.onAccent }]}>{lastStep ? replay ? "Done" : "Get started" : "Next"}</Text>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.nextArrow}>
          <Text selectable={false} style={[styles.arrowText, { color: palette.onAccent }]}>{lastStep ? "✓" : "›"}</Text>
        </View>
      </Pressable>
      <Pressable testID="guide-back" accessibilityRole="button" disabled={busy || step === 0}
        accessibilityElementsHidden={step === 0} importantForAccessibility={step === 0 ? "no-hide-descendants" : "auto"}
        onPress={() => goTo(step - 1)} style={[styles.back, { opacity: step === 0 ? 0 : 1 }]}>
        <Text selectable={false} style={[styles.backText, { color: palette.muted }]}>Back</Text>
      </Pressable>
      {error ? <ErrorState message={error} /> : null}
    </View>
  );

  return (
    <>
      <Screen
        background="sheet"
        scroll={false}
        contentContainerStyle={[styles.content, { backgroundColor: palette.background }]}
        fixedFooter={navigation}
      >
        <View style={styles.pagerBleed} onLayout={({ nativeEvent }) => {
          const { width, height } = nativeEvent.layout;
          setViewport({ width, height });
        }} testID="guide-pager-container">
          {width > 0 && height > 0 ? (
            <PagerView ref={pager} width={width} scrollEnabled={!busy}
              onPageSelected={(page) => {
                if (!completing.current) selectStep(Math.max(0, Math.min(steps.length - 1, page)));
              }}>
              {steps.map((slide, index) => (
                <View key={slide.title} style={[styles.page, { width, height }]}
                  accessibilityElementsHidden={index !== step}
                  importantForAccessibility={index === step ? "auto" : "no-hide-descendants"}>
                  <GuideSlide slide={slide} index={index} width={width - 2 * slideSideInset} palette={palette} />
                </View>
              ))}
            </PagerView>
          ) : null}
        </View>
      </Screen>
      <Stack.Screen options={{
        title: "",
        headerShown: true,
        headerTransparent: false,
        headerBackVisible: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: palette.background },
        headerTintColor: palette.muted,
        gestureEnabled: false,
        contentStyle: { backgroundColor: palette.background },
        ...(process.env.EXPO_OS !== "ios" && { headerLeft: renderBrand }),
      }} />
      {process.env.EXPO_OS === "ios" ? (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.View hidesSharedBackground>{renderBrand()}</Stack.Toolbar.View>
        </Stack.Toolbar>
      ) : null}
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon={toolbarIcons.close}
          accessibilityLabel={introduction ? "Skip introduction" : "Close guide"}
          disabled={busy}
          onPress={() => void finish()}
        />
      </Stack.Toolbar>
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8, gap: 12 },
  // Extend the viewport by half the gap on each side so settled cards keep their outer alignment.
  pagerBleed: { flex: 1, marginHorizontal: -slideSideInset },
  page: { paddingHorizontal: slideSideInset },
  slideScroll: { flex: 1 },
  brand: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 8 },
  brandText: { fontSize: 20, fontWeight: "700" },
  visual: { minHeight: 330, borderRadius: 24, alignItems: "center", justifyContent: "space-between", paddingVertical: 16, gap: 8 },
  number: { alignSelf: "flex-start", marginLeft: 16, minWidth: 28, minHeight: 28, borderRadius: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 5 },
  numberText: { fontSize: 13, fontWeight: "600" },
  imageFrame: { borderRadius: 18, boxShadow: "0px 14px 28px rgba(52, 49, 75, 0.09)" },
  illustrationFrame: { width: "100%", maxWidth: 420, paddingHorizontal: 24 },
  exampleCard: { borderRadius: 18, padding: 14, gap: 8 },
  exampleLabel: { fontSize: 13, fontWeight: "600" },
  exampleRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8, padding: 10, borderRadius: 10 },
  exampleText: { fontSize: 16, fontWeight: "600" },
  illustration: { fontSize: 36, fontWeight: "700", textAlign: "center" },
  caption: { alignSelf: "flex-end", marginRight: 16, borderRadius: 24, paddingVertical: 8, paddingHorizontal: 13, maxWidth: "85%" },
  captionText: { fontSize: 12, fontWeight: "500" },
  copy: { paddingTop: 27, paddingHorizontal: 10, paddingBottom: 16, gap: 12 },
  title: { fontSize: 29, lineHeight: 33, letterSpacing: -0.9, fontWeight: "700" },
  body: { fontSize: 17, lineHeight: 26 },
  navigation: { paddingHorizontal: 10, paddingTop: 12 },
  progress: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20, minHeight: 24 },
  next: { minHeight: 52, borderRadius: 17, paddingVertical: 14, paddingHorizontal: 48, alignItems: "center", justifyContent: "center" },
  nextText: { fontSize: 17, fontWeight: "600", textAlign: "center" },
  nextArrow: { position: "absolute", right: 20 },
  arrowText: { fontSize: 23 },
  back: { minHeight: 48, alignItems: "center", justifyContent: "center" },
  backText: { fontSize: 14 },
  position: { fontSize: 12, fontVariant: ["tabular-nums"] },
});
