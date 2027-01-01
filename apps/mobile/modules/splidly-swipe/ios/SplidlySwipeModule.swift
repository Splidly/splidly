import ExpoModulesCore
import UIKit

public final class SplidlySwipeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SplidlySwipe")
    View(ActivityListView.self)
    View(ActionHighlightView.self)
    View(GuidePageControlView.self) {
      Events("onPageChange")
      Prop("count") { (view: GuidePageControlView, count: Int) in
        view.control.numberOfPages = max(0, count)
        view.updatePage()
      }
      Prop("page") { (view: GuidePageControlView, page: Int) in
        view.selectedPage = page
        view.updatePage()
      }
      Prop("activeColor") { (view: GuidePageControlView, color: UIColor) in
        view.control.currentPageIndicatorTintColor = color
      }
      Prop("inactiveColor") { (view: GuidePageControlView, color: UIColor) in
        view.control.pageIndicatorTintColor = color
      }
      Prop("disabled") { (view: GuidePageControlView, disabled: Bool) in
        view.control.isEnabled = !disabled
      }
    }
  }
}
