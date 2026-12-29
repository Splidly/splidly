import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Run the production cell and balance measurement against real UIKit using
// Mac Catalyst. No iOS Simulator, app launch, or developer database is needed.
const source = readFileSync(new URL("../apps/mobile/modules/splidly-swipe/ios/ActivityListController.swift", import.meta.url), "utf8");
function declaration(signature) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, `Missing ${signature}`);
  let end = source.indexOf("{", start) + 1;
  let depth = 1;
  while (depth && end < source.length) {
    if (source[end] === "{") depth++;
    if (source[end] === "}") depth--;
    end++;
  }
  assert.equal(depth, 0);
  return source.slice(start, end);
}
function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  assert.equal(result.status, 0, `${command} failed`);
  return result.stdout.trim();
}
const sdk = run("xcrun", ["--sdk", "macosx", "--show-sdk-path"]);
const directory = mkdtempSync(join(tmpdir(), "splidly-member-sizing-"));
try {
  const swift = join(directory, "MemberCellTests.swift");
  const executable = join(directory, "member-cell-tests");
  writeFileSync(swift, `import UIKit

${declaration("private final class ActivityListCell:")}

// Record serialization is irrelevant to sizing; use the same rendered fields.
private struct ActivityBalanceRecord {
  var label: String
  var value: String
  var color: UIColor = .secondaryLabel
}
@MainActor private struct BalanceFactory {
  let traitCollection: UITraitCollection
  ${declaration("private func balanceView(").replace("private func", "func")}
}

@MainActor private final class MemberDataSource: NSObject, UICollectionViewDataSource {
  var minimumHeights: [IndexPath: CGFloat] = [:]
  func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int { 3 }
  func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
    let cell = collectionView.dequeueReusableCell(withReuseIdentifier: "member", for: indexPath) as! ActivityListCell
    var content = UIListContentConfiguration.valueCell()
    content.text = "Demo User (You)"
    content.directionalLayoutMargins.top = 8
    content.directionalLayoutMargins.bottom = 8
    cell.contentConfiguration = content
    let all = [ActivityBalanceRecord(label: "You owe", value: "3.00 €"),
      ActivityBalanceRecord(label: "You lent", value: "90.00 €")]
    let balances = indexPath.item == 1 ? all : indexPath.item == 0 ? Array(all.prefix(1))
      : [ActivityBalanceRecord(label: "Settled", value: "")]
    let balance = BalanceFactory(traitCollection: collectionView.traitCollection).balanceView(balances)
    let minimum = balance.bounds.height + content.directionalLayoutMargins.top + content.directionalLayoutMargins.bottom
    minimumHeights[indexPath] = minimum
    cell.setAccessoryMinimumHeight(minimum)
    cell.accessories = [.customView(configuration: .init(customView: balance,
      placement: .trailing(), reservedLayoutWidth: .custom(balance.bounds.width), maintainsFixedSize: true)),
      .outlineDisclosure(options: .init(style: .cell), actionHandler: {})]
    return cell
  }
}

@main struct MemberCellTests {
  @MainActor static func main() {
    var failures: [String] = []
    func check(_ condition: Bool, _ message: String) {
      if !condition { failures.append(message) }
    }
    func fit(_ cell: ActivityListCell) -> CGSize {
      let attributes = UICollectionViewLayoutAttributes(forCellWith: IndexPath(item: 0, section: 0))
      attributes.size = CGSize(width: 360, height: 52)
      return cell.preferredLayoutAttributesFitting(attributes).size
    }
    for category in [UIContentSizeCategory.large, .accessibilityExtraExtraExtraLarge] {
      let factory = BalanceFactory(traitCollection: UITraitCollection(preferredContentSizeCategory: category))
      let cell = ActivityListCell(frame: CGRect(x: 0, y: 0, width: 360, height: 52))
      var configuration = UIListContentConfiguration.valueCell()
      configuration.text = "Demo User (You)"
      configuration.directionalLayoutMargins.top = 8
      configuration.directionalLayoutMargins.bottom = 8
      configuration.image = UIImage(systemName: "person.circle.fill")
      configuration.imageProperties.maximumSize = CGSize(width: 36, height: 36)
      cell.contentConfiguration = configuration
      let baseline = fit(cell)
      let pairs = [
        ActivityBalanceRecord(label: "You owe", value: "3.00 €"),
        ActivityBalanceRecord(label: "You lent", value: "90.00 €"),
      ]
      var previousHeight: CGFloat = .greatestFiniteMagnitude
      for balances in [pairs, Array(pairs.prefix(1)), [ActivityBalanceRecord(label: "Settled", value: "")]] {
        let balance = factory.balanceView(balances)
        cell.accessories = [
          .customView(configuration: .init(customView: balance, placement: .trailing(),
            reservedLayoutWidth: .custom(balance.bounds.width), maintainsFixedSize: true)),
          .outlineDisclosure(options: .init(style: .cell), actionHandler: {}),
        ]
        cell.setAccessoryMinimumHeight(nil)
        let nativeSize = fit(cell)
        let minimum = balance.bounds.height + configuration.directionalLayoutMargins.top
          + configuration.directionalLayoutMargins.bottom
        cell.setAccessoryMinimumHeight(minimum)
        let fitted = fit(cell)
        check(fitted.height >= ceil(minimum), "Balance clipped: \\(category.rawValue), \\(balances.count) badges, needs \\(minimum), got \\(fitted.height)")
        check(fitted.height >= nativeSize.height, "Native content was shortened")
        check(fitted.width == nativeSize.width, "Accessory sizing changed the cell width")
        check(fitted.height <= previousHeight, "Reconfiguration retained a taller balance height")
        previousHeight = fitted.height
      }
      cell.accessories = []
      cell.prepareForReuse()
      check(fit(cell).height == baseline.height, "Reuse retained the balance minimum")
      cell.setAccessoryMinimumHeight(baseline.height - 1)
      check(fit(cell).height == baseline.height, "A short accessory shrank the native content")
    }
    // Also let a real compositional list ask the cell for its size. Calling
    // the fitting override alone would miss a failure to propagate to rows.
    let layout = UICollectionViewCompositionalLayout.list(using: .init(appearance: .insetGrouped))
    let collection = UICollectionView(frame: CGRect(x: 0, y: 0, width: 360, height: 700), collectionViewLayout: layout)
    let dataSource = MemberDataSource()
    collection.register(ActivityListCell.self, forCellWithReuseIdentifier: "member")
    collection.dataSource = dataSource
    collection.reloadData()
    collection.layoutIfNeeded()
    collection.layoutIfNeeded()
    check(dataSource.minimumHeights.count == 3, "The native list did not create its member cells")
    for (indexPath, minimum) in dataSource.minimumHeights {
      let actual = collection.layoutAttributesForItem(at: indexPath)?.size.height ?? 0
      check(actual >= ceil(minimum), "Native list row \\(indexPath.item) clipped: needs \\(minimum), got \\(actual)")
    }
    let single = collection.layoutAttributesForItem(at: IndexPath(item: 0, section: 0))?.size.height ?? 0
    let double = collection.layoutAttributesForItem(at: IndexPath(item: 1, section: 0))?.size.height ?? 0
    check(double > single, "The list did not grow the two-balance row")
    if !failures.isEmpty {
      failures.forEach { print("FAIL: \\($0)") }
      exit(1)
    }
    print("UIKit member sizing passed: compositional list rows, two balances, one balance, settled, large text, width preservation and reuse")
  }
}
`);
  run("swiftc", ["-parse-as-library", "-swift-version", "6", "-target", "arm64-apple-ios16.4-macabi", "-sdk", sdk,
    "-F", join(sdk, "System/iOSSupport/System/Library/Frameworks"),
    "-L", join(sdk, "System/iOSSupport/usr/lib"), swift, "-o", executable]);
  run(executable, []);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
