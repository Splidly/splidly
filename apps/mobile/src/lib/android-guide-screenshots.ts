import type { GuideRegion, GuideScreenshotSource } from "./expense-guide";

const groupsImage = require("../../assets/guide/android/groups.png");
const groupCreateImage = require("../../assets/guide/android/group-create.png");
const groupImage = require("../../assets/guide/android/group.png");
const groupSettingsImage = require("../../assets/guide/android/group-settings.png");
const groupActionsImage = require("../../assets/guide/android/group-actions.png");
const statisticsOverviewImage = require("../../assets/guide/android/statistics-overview.png");
const statisticsMembersImage = require("../../assets/guide/android/statistics-members.png");
const profileImage = require("../../assets/guide/android/profile.png");
const profileEditImage = require("../../assets/guide/android/profile-edit.png");
const profileCurrencyImage = require("../../assets/guide/android/profile-currency.png");
const profileNotificationsImage = require("../../assets/guide/android/profile-notifications.png");
const expenseFilledImage = require("../../assets/guide/android/expense-filled.png");
const paidByImage = require("../../assets/guide/android/paid-by.png");
const splitEvenImage = require("../../assets/guide/android/split-even.png");
const splitAmountImage = require("../../assets/guide/android/split-amount.png");
const splitPercentageImage = require("../../assets/guide/android/split-percentage.png");
const splitSharesImage = require("../../assets/guide/android/split-shares.png");
const splitItemsImage = require("../../assets/guide/android/split-items.png");
const expenseSavedImage = require("../../assets/guide/android/expense-saved.png");

const imageSize = { width: 1080, height: 2400 };

function capture(image: number, top: number, bottom: number, highlight: GuideRegion): GuideScreenshotSource {
  return { image, imageSize, crop: { x: 0, y: top, width: imageSize.width, height: bottom - top }, highlight };
}

export const androidGuideScreenshots = {
  groupsAdd: capture(groupsImage, 58, 346, { x: 898, y: 67, width: 163, height: 144 }),
  groupsRow: capture(groupsImage, 312, 691, { x: 34, y: 336, width: 1018, height: 307 }),
  groupName: capture(groupCreateImage, 744, 1318, { x: 34, y: 994, width: 1018, height: 307 }),
  groupCreate: capture(groupCreateImage, 48, 370, { x: 821, y: 62, width: 230, height: 149 }),
  groupSettings: capture(groupImage, 48, 413, { x: 917, y: 67, width: 120, height: 144 }),
  groupStatistics: capture(groupImage, 48, 413, { x: 782, y: 67, width: 130, height: 144 }),
  groupExpense: capture(groupImage, 206, 619, { x: 29, y: 427, width: 509, height: 154 }),
  groupEdit: capture(groupSettingsImage, 48, 432, { x: 835, y: 235, width: 221, height: 130 }),
  groupInvite: capture(groupSettingsImage, 1195, 1613, { x: 34, y: 1296, width: 1018, height: 182 }),
  groupLeave: capture(groupActionsImage, 1085, 1808, { x: 34, y: 1618, width: 1018, height: 163 }),
  groupArchive: capture(groupActionsImage, 1262, 2069, { x: 34, y: 1771, width: 1018, height: 149 }),
  statisticsRange: capture(statisticsOverviewImage, 48, 427, { x: 34, y: 216, width: 1018, height: 173 }),
  statisticsChart: capture(statisticsOverviewImage, 1118, 1920, { x: 29, y: 1272, width: 1027, height: 634 }),
  statisticsMembers: capture(statisticsMembersImage, 226, 758, { x: 182, y: 552, width: 826, height: 192 }),
  profile: capture(profileImage, 48, 576, { x: 34, y: 211, width: 1018, height: 355 }),
  profileGuide: capture(profileImage, 1238, 1560, { x: 34, y: 1344, width: 1018, height: 197 }),
  profileEdit: capture(profileEditImage, 58, 878, { x: 854, y: 67, width: 192, height: 163 }),
  profileCurrency: capture(profileImage, 595, 1109, { x: 38, y: 696, width: 1008, height: 197 }),
  profileNotifications: capture(profileImage, 595, 1109, { x: 38, y: 883, width: 1008, height: 197 }),
  currencyPicker: capture(profileCurrencyImage, 62, 878, { x: 34, y: 499, width: 1027, height: 216 }),
  notifications: capture(profileNotificationsImage, 58, 922, { x: 34, y: 230, width: 1022, height: 514 }),
  expenseFields: capture(expenseFilledImage, 226, 826, { x: 29, y: 240, width: 1022, height: 552 }),
  expenseAdd: capture(expenseFilledImage, 48, 518, { x: 869, y: 62, width: 182, height: 158 }),
  paidBy: capture(paidByImage, 216, 1080, { x: 34, y: 763, width: 1018, height: 168 }),
  splitChange: capture(splitEvenImage, 206, 830, { x: 821, y: 346, width: 230, height: 158 }),
  splitEven: capture(splitEvenImage, 228, 1488, { x: 34, y: 648, width: 1018, height: 773 }),
  splitAmount: capture(splitAmountImage, 350, 1536, { x: 701, y: 725, width: 350, height: 758 }),
  splitPercentage: capture(splitPercentageImage, 230, 1510, { x: 701, y: 725, width: 350, height: 745 }),
  splitShares: capture(splitSharesImage, 240, 1469, { x: 701, y: 677, width: 350, height: 706 }),
  splitItems: capture(splitItemsImage, 206, 995, { x: 34, y: 662, width: 1018, height: 163 }),
  expenseSaved: capture(expenseSavedImage, 778, 1055, { x: 38, y: 845, width: 1008, height: 182 }),
};
