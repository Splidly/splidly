import { androidGuideScreenshots } from "./android-guide-screenshots";
import { expenseGuideSteps, type ExpenseGuideStep, type GuideScreenshotSource } from "./expense-guide";
import { welcomeSteps } from "./welcome-steps";

function screenshot(
  visual: GuideScreenshotSource,
  title: string,
  instruction: string,
  caption: string,
  androidScreenshot: GuideScreenshotSource,
): ExpenseGuideStep {
  return { ...visual, title, instruction, caption, illustration: caption, androidScreenshot };
}

const groupToolbar = {
  image: require("../../assets/guide/ios/group.png"),
  crop: { x: 0, y: 170, width: 1206, height: 390 },
};
const groupCreate = require("../../assets/guide/ios/group-create.png");
const groupSettings = require("../../assets/guide/ios/group-settings.png");
const groupActions = require("../../assets/guide/ios/group-actions.png");
const statisticsOverview = require("../../assets/guide/ios/statistics-overview.png");
const profile = require("../../assets/guide/ios/profile.png");
const profilePreferences = { x: 0, y: 680, width: 1206, height: 465 };

export const guideSections = [
  {
    title: "Getting started",
    topics: [
      { id: "quick-tour", title: "Quick tour", subtitle: "Get to know Splidly in four slides", symbol: "play.circle", icon: "guide", steps: welcomeSteps },
    ],
  },
  {
    title: "Groups",
    topics: [
      { id: "create-group", title: "Create a group", subtitle: "Set up a place to share expenses", symbol: "person.3", icon: "guide", steps: [
        screenshot(
          { image: require("../../assets/guide/ios/groups.png"), crop: { x: 0, y: 135, width: 1206, height: 430 }, highlight: { x: 1015, y: 180, width: 146, height: 148 } },
          "Open Groups", "Tap Groups at the bottom of the app. Tap the plus at the top to open the new group form.", "Create a group", androidGuideScreenshots.groupsAdd,
        ),
        screenshot(
          { image: groupCreate, crop: { x: 0, y: 1730, width: 1206, height: 515 }, highlight: { x: 67, y: 1765, width: 1068, height: 333 } },
          "Name your group", "Enter a group name, such as Lisbon Weekend. Choose the currency the group will use to track its balances.", "Group details", androidGuideScreenshots.groupName,
        ),
        {
          ...screenshot(
            { image: groupCreate, crop: { x: 0, y: 2245, width: 1206, height: 329 }, highlight: { x: 54, y: 2294, width: 1098, height: 178 } },
            "Save the group", "Tap Create group to save. You can now open the group from Groups and invite people from its settings.", "Save the group", androidGuideScreenshots.groupCreate,
          ),
          androidInstruction: "Tap Create to save. You can now open the group from Groups and invite people from its settings.",
        },
      ] },
      { id: "manage-group", title: "Manage a group", subtitle: "Invite people, edit details and archive", symbol: "gearshape", icon: "info", steps: [
        { title: "Open group settings", instruction: "Open your group and tap the gear at the top.", caption: "Group settings", illustration: "Group settings", ...groupToolbar, highlight: { x: 1005, y: 183, width: 160, height: 144 }, androidScreenshot: androidGuideScreenshots.groupSettings },
        {
          ...screenshot(
            { image: groupSettings, crop: { x: 0, y: 175, width: 1206, height: 547 }, highlight: { x: 42, y: 420, width: 1122, height: 285 } },
            "Edit group details", "In group settings, tap the row with your group name. Edit the details and save your changes.", "Tap the group name", androidGuideScreenshots.groupEdit,
          ),
          androidInstruction: "In group settings, tap Edit next to your group name. Edit the details and save your changes.",
          androidCaption: "Tap Edit",
        },
        screenshot(
          { image: groupSettings, crop: { x: 0, y: 1255, width: 1206, height: 520 }, highlight: { x: 62, y: 1397, width: 1082, height: 171 } },
          "Invite people", "In group settings, tap Invite people and share the link. The other person opens and accepts it to join. The link is valid for seven days.", "Invitation link", androidGuideScreenshots.groupInvite,
        ),
        screenshot(
          { image: groupActions, crop: { x: 0, y: 1320, width: 1206, height: 735 }, highlight: { x: 61, y: 1867, width: 1083, height: 143 } },
          "Manage membership", "The Members section shows who has joined. In Group actions, use Leave group if you no longer want to take part. Splidly checks whether you can leave.", "Membership", androidGuideScreenshots.groupLeave,
        ),
        screenshot(
          { image: groupActions, crop: { x: 0, y: 1575, width: 1206, height: 775 }, highlight: { x: 61, y: 2020, width: 1083, height: 146 } },
          "Archive a group", "In group settings, choose Archive group and confirm. To bring it back, open Archived Groups from Groups and use Restore on the group's row.", "Archive and restore", androidGuideScreenshots.groupArchive,
        ),
      ] },
    ],
  },
  {
    title: "Expenses",
    topics: [
      { id: "add-expense", title: "Add an expense", subtitle: "Enter a cost and save it to a group", symbol: "receipt", icon: "terms", steps: expenseGuideSteps },
      { id: "split-methods", title: "Choose a split method", subtitle: "See five ways to share a cost", symbol: "divide.circle", icon: "info", steps: expenseGuideSteps.filter((step) => step.splitIllustration !== undefined || (step.image !== undefined && step.illustration === "Split")) },
    ],
  },
  {
    title: "Statistics",
    topics: [
      { id: "statistics", title: "Read group statistics", subtitle: "Understand charts, totals and member shares", symbol: "chart.bar.xaxis", icon: "info", steps: [
        { title: "Open Statistics", instruction: "Open a group and tap the bar chart at the top, beside the gear. Statistics covers only the group you opened.", caption: "Group statistics", illustration: "Statistics", ...groupToolbar, highlight: { x: 828, y: 183, width: 165, height: 144 }, androidScreenshot: androidGuideScreenshots.groupStatistics },
        screenshot(
          { image: statisticsOverview, crop: { x: 0, y: 160, width: 1206, height: 358 }, highlight: { x: 46, y: 372, width: 1114, height: 110 } },
          "Choose a timeframe", "Use the timeframe selector to switch between All time, 30 days and 1 year. Choose Custom to select dates. The totals and charts update for that timeframe.", "Timeframe", androidGuideScreenshots.statisticsRange,
        ),
        screenshot(
          { image: statisticsOverview, crop: { x: 0, y: 1340, width: 1206, height: 885 }, highlight: { x: 42, y: 1500, width: 1122, height: 713 } },
          "Read the spending charts", "Spending over time shows when costs were recorded. Tap a bar to see its total. Farther down, Where the money went groups spending by category. Tap a category to see its expenses.", "Spending over time", androidGuideScreenshots.statisticsChart,
        ),
        screenshot(
          { image: require("../../assets/guide/ios/statistics-members.png"), crop: { x: 0, y: 425, width: 1206, height: 575 }, highlight: { x: 181, y: 756, width: 936, height: 230 } },
          "Compare Paid and Share", "Under Spending by member, Paid is what someone paid up front. Share is the portion assigned to them. Alex paid 340 € and their share was 372 €. Tap Paid or Share to see the matching expenses.", "Spending by member", androidGuideScreenshots.statisticsMembers,
        ),
      ] },
    ],
  },
  {
    title: "Profile & settings",
    topics: [
      { id: "edit-profile", title: "Edit your profile", subtitle: "Update your display name and photo", symbol: "person.crop.circle", icon: "edit", steps: [
        screenshot(
          { image: profile, crop: { x: 0, y: 172, width: 1206, height: 540 }, highlight: { x: 43, y: 432, width: 1120, height: 270 } },
          "Open your profile", "Tap Profile at the bottom. Tap your name and photo at the top to open Edit profile.", "Profile", androidGuideScreenshots.profile,
        ),
        {
          ...screenshot(
            { image: require("../../assets/guide/ios/profile-edit.png"), crop: { x: 0, y: 1370, width: 1206, height: 563 }, highlight: { x: 63, y: 1608, width: 1078, height: 253 } },
            "Save your changes", "Edit your display name or choose a new photo. Tap the checkmark at the top to save.", "Edit profile", androidGuideScreenshots.profileEdit,
          ),
          androidInstruction: "Edit your display name or choose a new photo. Tap Save at the top to save your changes.",
        },
      ] },
      { id: "home-currency", title: "Change your home currency", subtitle: "Choose the currency for new balance snapshots", symbol: "dollarsign.arrow.circlepath", icon: "currency", steps: [
        screenshot(
          { image: profile, crop: profilePreferences, highlight: { x: 68, y: 813, width: 1068, height: 150 } },
          "Open Home currency", "Tap Profile. Under Preferences, tap Home currency to open the currency picker.", "Preferences", androidGuideScreenshots.profileCurrency,
        ),
        screenshot(
          { image: require("../../assets/guide/ios/profile-currency.png"), crop: { x: 0, y: 200, width: 1206, height: 880 }, highlight: { x: 42, y: 720, width: 1122, height: 150 } },
          "Select a currency", "Search for a currency and tap it. A checkmark shows the current choice. Splidly uses your selection for new balance snapshots. Existing entries keep their original currency information.", "Currency picker", androidGuideScreenshots.currencyPicker,
        ),
      ] },
      { id: "notifications", title: "Manage notifications", subtitle: "Choose which expense and payment updates you get", symbol: "bell.badge", icon: "notifications", steps: [
        screenshot(
          { image: profile, crop: profilePreferences, highlight: { x: 68, y: 969, width: 1068, height: 150 } },
          "Open Notifications", "Tap Profile, then tap Notifications under Preferences.", "Notifications", androidGuideScreenshots.profileNotifications,
        ),
        screenshot(
          { image: require("../../assets/guide/ios/profile-notifications.png"), crop: { x: 0, y: 1500, width: 1206, height: 798 }, highlight: { x: 75, y: 1675, width: 1055, height: 603 } },
          "Choose which updates you get", "Use Allow notifications to turn updates on or off. Only when involved limits updates to activity you paid for or shared. Smart summaries combines bursts of activity from the same group.", "Notification preferences", androidGuideScreenshots.notifications,
        ),
      ] },
    ],
  },
] as const;

export const guideTopics = guideSections.flatMap((section) => [...section.topics]);
