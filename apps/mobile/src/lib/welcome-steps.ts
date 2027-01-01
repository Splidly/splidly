import type { ExpenseGuideStep } from "./expense-guide";
import { androidGuideScreenshots } from "./android-guide-screenshots";

export const welcomeSteps = [
  {
    title: "Welcome to Splidly",
    instruction: "Share a meal, take a trip or split household costs. Splidly keeps track of who paid and what each person owes.",
    caption: "Shared expenses",
    example: [["Dinner", "€40"], ["Alex paid", "€40"], ["Sam’s share", "€20"]],
  },
  {
    title: "Start with Friends or Groups",
    instruction: "Use Friends for expenses between two people. Use Groups to keep everyone’s expenses together for a trip, household or event.",
    caption: "Friends and groups",
    example: [["Friends", "Alex"], ["Groups", "Lisbon Weekend"]],
  },
  {
    title: "Add, split and settle up",
    instruction: "When someone pays, add the expense and choose how to split it. Splidly works out who owes whom. When you pay someone back, use Settle up to record it.",
    caption: "Track your balances",
    example: [["Add expense", "Dinner"], ["Sam owes Alex", "€20"], ["Settle up", "Record a payment"]],
  },
  {
    title: "Open the guide anytime",
    instruction: "In Profile, find the Help section and tap Step-by-step guide.",
    caption: "Find the guide",
    illustration: "Step-by-step guide",
    image: require("../../assets/guide/ios/profile.png"),
    crop: { x: 0, y: 1272, width: 1206, height: 290 },
    highlight: { x: 39, y: 1374, width: 1128, height: 174 },
    androidScreenshot: androidGuideScreenshots.profileGuide,
  },
] as const satisfies readonly ExpenseGuideStep[];
