import { expenseSplitModeLabels } from "./expense-split";
import { androidGuideScreenshots } from "./android-guide-screenshots";

export type GuideRegion = { x: number; y: number; width: number; height: number };
export type SplitIllustration = "equal" | "exact" | "percentage" | "shares" | "itemized";
type GuideExample = readonly (readonly [string, string])[];

export type ExpenseGuideStep = {
  title: string;
  instruction: string;
  androidInstruction?: string;
  androidCaption?: string;
  androidScreenshot?: GuideScreenshotSource;
  caption: string;
} & (
  | (GuideScreenshotSource & { illustration: string; splitIllustration?: never; example?: never })
  | { image?: never; splitIllustration: SplitIllustration; example?: never }
  | { image?: never; splitIllustration?: never; example: GuideExample }
);

export type GuideScreenshotSource = {
  image: number;
  imageSize?: { width: number; height: number };
  crop: GuideRegion;
  highlight: GuideRegion;
};

// Coordinates refer to the unchanged 1206 x 2622 iPhone screenshots.
export const guideImageSize = { width: 1206, height: 2622 };
export const expenseGuideSteps: readonly ExpenseGuideStep[] = [
  {
    title: "Open your group",
    instruction: "Tap Groups at the bottom of the app, then tap the group you want to add the expense to.",
    caption: "Tap your group", illustration: "Groups",
    image: require("../../assets/guide/ios/groups.png"),
    crop: { x: 0, y: 548, width: 1206, height: 582 },
    highlight: { x: 32, y: 589, width: 1142, height: 312 },
    androidScreenshot: androidGuideScreenshots.groupsRow,
  },
  {
    title: "Start a new expense",
    instruction: "In your group, tap Add expense to start entering what you paid for.",
    caption: "Add expense", illustration: "+",
    image: require("../../assets/guide/ios/group.png"),
    crop: { x: 0, y: 350, width: 1206, height: 600 },
    highlight: { x: 45, y: 605, width: 545, height: 165 },
    androidScreenshot: androidGuideScreenshots.groupExpense,
  },
  {
    title: "Enter the expense",
    instruction: "Enter a name at the top, such as Groceries. Enter the full amount below it. In this example, enter 10 €.",
    caption: "Name and amount", illustration: "10 €",
    image: require("../../assets/guide/ios/expense-filled.png"),
    crop: { x: 0, y: 440, width: 1206, height: 640 },
    highlight: { x: 70, y: 780, width: 730, height: 160 },
    androidScreenshot: androidGuideScreenshots.expenseFields,
  },
  {
    title: "Who paid?",
    instruction: "Open Paid by and select the person who paid. A checkmark shows who is selected. Tap Save at the top to confirm.",
    caption: "Select who paid", illustration: "Paid by",
    image: require("../../assets/guide/ios/paid-by.png"),
    crop: { x: 0, y: 470, width: 1206, height: 890 },
    highlight: { x: 60, y: 995, width: 1080, height: 170 },
    androidScreenshot: androidGuideScreenshots.paidBy,
  },
  {
    title: "Choose who shares the cost",
    instruction: "Tap Split and choose who shares the cost. Under Split method, tap Change to see the available ways to split it.",
    caption: "Change the split", illustration: "Split",
    image: require("../../assets/guide/ios/split.png"),
    crop: { x: 0, y: 370, width: 1206, height: 665 },
    highlight: { x: 924, y: 541, width: 214, height: 105 },
    androidScreenshot: androidGuideScreenshots.splitChange,
  },
  {
    title: "Split the cost evenly",
    instruction: "Everyone selected pays the same amount. If two people share 10 €, they pay 5 € each.",
    caption: expenseSplitModeLabels.equal, splitIllustration: "equal",
    androidInstruction: "Everyone selected pays the same amount. Here, five people share 10 €, so each person pays 2 €.",
    androidScreenshot: androidGuideScreenshots.splitEven,
  },
  {
    title: "Enter a specific amount",
    instruction: "Choose Custom amount if you know how much each person should pay. For example, enter 8 € for one person and 2 € for the other. The amounts must add up to 10 €.",
    caption: expenseSplitModeLabels.exact, splitIllustration: "exact",
    androidInstruction: "Choose Custom amount to enter each person’s amount. Here, everyone starts at 2 €. Change the amounts as needed and make sure they still add up to 10 €.",
    androidScreenshot: androidGuideScreenshots.splitAmount,
  },
  {
    title: "Split by percentage",
    instruction: "Choose Percentage and enter a percentage for each person. On a 10 € expense, 70% is 7 € and 30% is 3 €. The percentages must add up to 100%.",
    caption: expenseSplitModeLabels.percentage, splitIllustration: "percentage",
    androidInstruction: "Choose Percentage to enter each person’s percentage. In this example, 20% of 10 € is 2 €. The percentages must add up to 100%.",
    androidScreenshot: androidGuideScreenshots.splitPercentage,
  },
  {
    title: "Split by shares",
    instruction: "Choose Shares and enter a whole number for each person. With 3 shares for one person and 2 for the other, 10 € is divided into five 2 € shares. The two people pay 6 € and 4 €.",
    caption: expenseSplitModeLabels.shares, splitIllustration: "shares",
    androidInstruction: "Choose Shares and enter a whole number for each person. Here, everyone has one share. Give someone two shares and their portion will be twice as large as the portion of someone with one share.",
    androidScreenshot: androidGuideScreenshots.splitShares,
  },
  {
    title: "Split individual items",
    instruction: "Tap Add item for each line on the receipt. Use For to choose who shares each item. Under Split, divide it evenly or tap Customize… to change the split. Splidly adds up each person’s share across the items. In this example, the items must total 10 €.",
    caption: expenseSplitModeLabels.itemized, splitIllustration: "itemized",
    androidScreenshot: androidGuideScreenshots.splitItems,
  },
  {
    title: "Review and save",
    instruction: "Tap Save to confirm the split. Check the expense details, then tap Save expense at the bottom.",
    androidInstruction: "Tap Save to confirm the split. Check the expense details, then tap Add at the top.",
    androidCaption: "Tap Add",
    androidScreenshot: androidGuideScreenshots.expenseAdd,
    caption: "Save expense", illustration: "✓",
    image: require("../../assets/guide/ios/expense-filled.png"),
    crop: { x: 0, y: 2130, width: 1206, height: 450 },
    highlight: { x: 30, y: 2280, width: 1146, height: 208 },
  },
  {
    title: "Find your saved expense",
    instruction: "Your expense now appears in the group under Today. Tap the Groceries entry in this example to see its details.",
    androidInstruction: "Find the expense under its date in the group’s list. Tap the Groceries entry in this example to see its details.",
    androidScreenshot: androidGuideScreenshots.expenseSaved,
    caption: "Saved expense", illustration: "Groceries",
    image: require("../../assets/guide/ios/expense-saved.png"),
    crop: { x: 0, y: 1000, width: 1206, height: 355 },
    highlight: { x: 30, y: 1095, width: 1146, height: 216 },
  },
];
