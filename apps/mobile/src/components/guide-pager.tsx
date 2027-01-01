import { useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { ScrollView, type ScrollViewInstance } from "react-native";

export type PagerViewRef = {
  setPage: (page: number) => void;
  setPageWithoutAnimation: (page: number) => void;
};

type GuidePagerProps = {
  ref: Ref<PagerViewRef>;
  width: number;
  children: ReactNode;
  scrollEnabled: boolean;
  onPageSelected: (page: number) => void;
};

export default function GuidePager({ ref, width, children, scrollEnabled, onPageSelected }: GuidePagerProps) {
  const scroll = useRef<ScrollViewInstance | null>(null);
  useImperativeHandle(ref, () => ({
    setPage: (page) => scroll.current?.scrollTo({ x: page * width, animated: true }),
    setPageWithoutAnimation: (page) => scroll.current?.scrollTo({ x: page * width, animated: false }),
  }), [width]);

  // The parent Screen scrolls vertically. Let the horizontal pager take its
  // height from the slides so an embedded native host cannot clip their text.
  return (
    <ScrollView
      ref={scroll}
      horizontal
      pagingEnabled
      directionalLockEnabled
      nestedScrollEnabled
      bounces={false}
      scrollEnabled={scrollEnabled}
      contentInsetAdjustmentBehavior="never"
      showsHorizontalScrollIndicator={false}
      style={{ width }}
      contentContainerStyle={{ alignItems: "flex-start" }}
      testID="guide-pager"
      onMomentumScrollEnd={({ nativeEvent }) => {
        if (width > 0) onPageSelected(Math.round(nativeEvent.contentOffset.x / width));
      }}
    >
      {children}
    </ScrollView>
  );
}
