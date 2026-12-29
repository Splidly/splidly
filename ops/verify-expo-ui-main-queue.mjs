import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// Exercise the installed Swift callbacks with React Native's real queue check.
// This macOS-only harness needs neither UIKit nor an iOS Simulator.
const require = createRequire(new URL("../apps/mobile/package.json", import.meta.url));
const ui = dirname(require.resolve("@expo/ui/package.json"));
const reactNative = dirname(require.resolve("react-native/package.json"));
function functionSource(source, signature) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, `Missing ${signature}`);
  const body = source.indexOf("{", start);
  let depth = 1;
  let end = body + 1;
  while (depth && end < source.length) {
    if (source[end] === "{") depth++;
    if (source[end] === "}") depth--;
    end++;
  }
  assert.equal(depth, 0);
  return source.slice(start, end);
}
const host = readFileSync(join(ui, "ios/HostView.swift"), "utf8");
const rnHost = readFileSync(join(ui, "ios/RNHostView.swift"), "utf8");
for (const source of [host, rnHost]) assert.match(source, /import React\n/);
const utils = readFileSync(join(reactNative, "React/Base/RCTUtils.mm"), "utf8");
const directory = mkdtempSync(join(tmpdir(), "splidly-expo-queue-"));
function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  assert.equal(result.status, 0, `${command} failed`);
}
try {
  const header = join(directory, "Queue.h");
  const implementation = join(directory, "Queue.m");
  const object = join(directory, "Queue.o");
  const swift = join(directory, "QueueTests.swift");
  const executable = join(directory, "queue-tests");
  writeFileSync(header, `#import <Foundation/Foundation.h>
BOOL RCTIsMainQueue(void);
void RCTExecuteOnMainQueue(dispatch_block_t block);
`);
  writeFileSync(implementation, `#import "Queue.h"
${functionSource(utils, "BOOL RCTIsMainQueue(void)")}
${functionSource(utils, "void RCTExecuteOnMainQueue(dispatch_block_t block)")}
`);
  writeFileSync(swift, `import Foundation
import CoreGraphics
import CoreFoundation

final class ShadowNodeProxy {
  var setStyleSize: ((NSNumber?, NSNumber?) -> Void)?
  var setViewSize: ((CGSize) -> Void)?
}
final class HostViewProps {
  var matchContentsHorizontal = false
  var matchContentsVertical = true
  let shadowNodeProxy = ShadowNodeProxy()
  var onLayoutContent: ([String: CGFloat]) -> Void = { _ in }
}
final class ReportedSize { var value: CGSize? }
struct HostCallback {
  let props: HostViewProps
  ${functionSource(host, "private func dispatchOnLayoutContent(_ size: CGSize)").replace("private func", "func")}
}
struct SizeCallback {
  let shadowNodeProxy: ShadowNodeProxy
  var reportWidth = false
  var reportHeight = true
  ${functionSource(rnHost, "private func handleSizeChange(_ size: CGSize)").replace("private func", "func")}
}
struct AnimatedCallback {
  let shadowNodeProxy: ShadowNodeProxy
  let lastReported = ReportedSize()
  ${functionSource(rnHost, "private func report(_ size: CGSize)").replace("private func", "func")}
}
let props = HostViewProps()
var events: [String] = []
props.shadowNodeProxy.setStyleSize = { width, height in
  precondition(RCTIsMainQueue())
  precondition(width == nil && height == 80)
  events.append("style")
}
props.onLayoutContent = { size in
  precondition(RCTIsMainQueue())
  precondition(size["width"] == 320 && size["height"] == 80)
  events.append("layout")
}
props.shadowNodeProxy.setViewSize = { size in
  precondition(RCTIsMainQueue())
  precondition(size.height == 80)
  events.append(size.width.isNaN ? "partial" : "animated")
}
let size = CGSize(width: 320, height: 80)
let host = HostCallback(props: props)
let partial = SizeCallback(shadowNodeProxy: props.shadowNodeProxy)
let animated = AnimatedCallback(shadowNodeProxy: props.shadowNodeProxy)
DispatchQueue.main.async {
  host.dispatchOnLayoutContent(size)
  precondition(events == ["style", "layout"], "Main-queue sizing must remain synchronous")
  events.removeAll()
  DispatchQueue(label: "test.uikit.datasource.diffing").sync {
    precondition(Thread.isMainThread, "Reproduce a private queue running on the main thread")
    precondition(!RCTIsMainQueue())
    host.dispatchOnLayoutContent(size)
    partial.handleSizeChange(size)
    animated.report(size)
    animated.report(size)
    precondition(events.isEmpty, "Size updates escaped from the diffing queue")
  }
  DispatchQueue.main.async {
    precondition(events == ["style", "layout", "partial", "animated"])
    props.matchContentsVertical = false
    host.dispatchOnLayoutContent(size)
    precondition(events.last == "layout" && events.count == 5)
    print("Expo UI: main-queue sizing, diffing-queue handoff, dimensions and animation deduplication passed")
    CFRunLoopStop(CFRunLoopGetMain())
  }
}
CFRunLoopRun()
`);
  run("clang", ["-fblocks", "-c", implementation, "-o", object]);
  run("swiftc", ["-swift-version", "5", "-import-objc-header", header, swift, object, "-o", executable]);
  run(executable, []);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
